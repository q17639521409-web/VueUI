<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="URL 批量可用性检测（异步任务）。支持手动录入或上传 xlsx（第 1 列 Name、第 2 列 Service URL，首行表头）。"
      class="mb12"
    />

    <el-tabs v-model="form.mode">
      <el-tab-pane label="手动录入" name="manual">
        <el-table :data="form.items" border size="small" class="item-table">
          <el-table-column label="#" type="index" width="55" align="center" />
          <el-table-column label="名称" min-width="200">
            <template #default="{ row, $index }">
              <el-input v-model="row.name" placeholder="如 SanTask Swagger" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="URL" min-width="360">
            <template #default="{ row, $index }">
              <el-input v-model="row.url" placeholder="http://..." size="small" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80" align="center">
            <template #default="{ $index }">
              <el-button
                link
                type="danger"
                :disabled="form.items.length <= 1"
                @click="removeItem($index)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-button size="small" :icon="Plus" class="mt8" @click="addItem">添加一行</el-button>
      </el-tab-pane>

      <el-tab-pane label="Excel 上传" name="excel">
        <el-upload
          v-model:file-list="fileList"
          :auto-upload="false"
          :limit="1"
          accept=".xlsx"
          drag
          :on-change="onFileChange"
          :on-remove="onFileRemove"
          :on-exceed="onFileExceed"
        >
          <div class="upload-text">将 xlsx 文件拖到此处，或点击选择</div>
          <template #tip>
            <div class="upload-tip">第 1 列 Name、第 2 列 Service URL，首行表头；仅支持 .xlsx</div>
          </template>
        </el-upload>
        <el-form label-width="120px" class="mt12">
          <el-form-item label="工作表名">
            <el-input v-model="form.sheetName" placeholder="留空使用第一个工作表" style="width: 260px" />
          </el-form-item>
        </el-form>
      </el-tab-pane>
    </el-tabs>

    <el-form label-width="150px" class="form mt8">
      <el-form-item label="超时（秒）">
        <el-input-number v-model="form.timeoutSeconds" :min="1" :max="300" />
      </el-form-item>
      <el-form-item label="最大并发">
        <el-input-number v-model="form.maxParallel" :min="1" :max="100" />
      </el-form-item>
      <el-form-item label="重试次数">
        <el-input-number v-model="form.retryCount" :min="0" :max="10" />
      </el-form-item>
      <el-form-item label="重试间隔（ms）">
        <el-input-number v-model="form.retryDelayMs" :min="0" :max="60000" :step="100" />
      </el-form-item>
      <el-form-item label="重定向视为成功">
        <el-switch v-model="form.treatRedirectAsOk" />
      </el-form-item>
      <el-form-item label="忽略证书错误">
        <el-switch v-model="form.ignoreCertificateErrors" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="job.submitting.value" @click="handleSubmit">
          开始检测
        </el-button>
      </el-form-item>
    </el-form>

    <JobProgress
      :status="job.status.value"
      :progress="job.progress.value"
      :error="job.error.value"
      :job-id="job.jobId.value"
    />

    <template v-if="result">
      <div class="result-title">检测结果</div>
      <el-row :gutter="12" class="stat-row">
        <el-col :span="8"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.total }}</div><div class="stat-label">总数</div></el-card></el-col>
        <el-col :span="8"><el-card shadow="never" class="stat-card"><div class="stat-num stat-ok">{{ result.ok }}</div><div class="stat-label">可用 OK</div></el-card></el-col>
        <el-col :span="8"><el-card shadow="never" class="stat-card"><div class="stat-num stat-fail">{{ result.fail }}</div><div class="stat-label">失败 FAIL</div></el-card></el-col>
      </el-row>

      <div class="file-row">
        <span>结果 xlsx：<b>{{ result.outputFile }}</b></span>
        <el-button
          type="primary"
          size="small"
          :disabled="!result.outputFile"
          @click="job.download(result.outputFile)"
        >
          下载结果 xlsx
        </el-button>
      </div>

      <el-table :data="result.items" border stripe size="small" class="mt12">
        <el-table-column prop="name" label="名称" width="180" show-overflow-tooltip />
        <el-table-column prop="url" label="URL" min-width="260" show-overflow-tooltip />
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'OK' ? 'success' : 'danger'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="HTTP 码" width="90" align="center" />
        <el-table-column prop="message" label="失败原因" min-width="200" show-overflow-tooltip />
        <el-table-column prop="checkedAt" label="检测时间" width="170" />
      </el-table>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { UploadFile, UploadFiles, UploadUserFile } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useJob } from '@/composables/useJob'
import type { UrlCheckRequest, UrlCheckSummary } from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const form = reactive({
  mode: 'manual' as 'manual' | 'excel',
  items: [{ name: '', url: '' }] as { name: string; url: string }[],
  sheetName: '',
  timeoutSeconds: 15,
  maxParallel: 10,
  retryCount: 1,
  retryDelayMs: 1000,
  treatRedirectAsOk: false,
  ignoreCertificateErrors: true,
})

const fileList = ref<UploadUserFile[]>([])
const excelFile = ref<File | null>(null)

function addItem() {
  form.items.push({ name: '', url: '' })
}
function removeItem(index: number) {
  form.items.splice(index, 1)
}

function onFileChange(file: UploadFile, _files: UploadFiles) {
  excelFile.value = (file.raw as File) ?? null
}
function onFileRemove() {
  excelFile.value = null
}
function onFileExceed() {
  ElMessage.warning('一次只能上传一个 xlsx 文件，请先移除已选文件')
}

const job = useJob<UrlCheckSummary>()
const result = computed(() =>
  job.status.value === 'Succeeded' ? (job.result.value as UrlCheckSummary | null) : null,
)

function commonOptions() {
  return {
    timeoutSeconds: form.timeoutSeconds,
    maxParallel: form.maxParallel,
    retryCount: form.retryCount,
    retryDelayMs: form.retryDelayMs,
    treatRedirectAsOk: form.treatRedirectAsOk,
    ignoreCertificateErrors: form.ignoreCertificateErrors,
  }
}

async function handleSubmit() {
  if (form.mode === 'manual') {
    const items = form.items
      .map((x) => ({ name: x.name.trim(), url: x.url.trim() }))
      .filter((x) => x.name || x.url)
    if (!items.length) {
      ElMessage.warning('请至少填写一条 URL')
      return
    }
    if (items.some((x) => !x.name || !x.url)) {
      ElMessage.warning('每一项都需要填写名称和 URL')
      return
    }
    const payload: UrlCheckRequest = { items, ...commonOptions() }
    await job.submit('/api/UrlCheck/Check', payload)
  } else {
    if (!excelFile.value) {
      ElMessage.warning('请先选择 xlsx 文件')
      return
    }
    const fd = new FormData()
    fd.append('file', excelFile.value)
    if (form.sheetName.trim()) fd.append('sheetName', form.sheetName.trim())
    fd.append('timeoutSeconds', String(form.timeoutSeconds))
    fd.append('maxParallel', String(form.maxParallel))
    fd.append('retryCount', String(form.retryCount))
    fd.append('retryDelayMs', String(form.retryDelayMs))
    fd.append('treatRedirectAsOk', String(form.treatRedirectAsOk))
    fd.append('ignoreCertificateErrors', String(form.ignoreCertificateErrors))
    await job.submit('/api/UrlCheck/CheckExcel', fd)
  }
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.mt8 {
  margin-top: 8px;
}
.mt12 {
  margin-top: 12px;
}
.item-table {
  max-width: 860px;
}
.form {
  max-width: 820px;
}
.upload-text {
  color: #606266;
  font-size: 14px;
  line-height: 36px;
}
.upload-tip {
  color: #909399;
  font-size: 12px;
  margin-top: 6px;
}
.result-title {
  margin: 18px 0 10px;
  font-weight: 600;
  color: #303133;
}
.stat-row {
  margin-bottom: 12px;
}
.stat-card {
  text-align: center;
}
.stat-num {
  font-size: 22px;
  font-weight: 600;
  color: #409eff;
  line-height: 32px;
}
.stat-ok {
  color: #67c23a;
}
.stat-fail {
  color: #f56c6c;
}
.stat-label {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}
.file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 6px;
  font-size: 13px;
}
</style>