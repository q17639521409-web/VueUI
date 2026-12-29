<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="从 SMB 共享拉取指定日期日志到服务端工作区（异步任务）。远端路径规则：{remoteRoot}\\{host}\\Logs\\{date}\\{subFolder}"
      class="mb12"
    />

    <el-form label-width="150px" class="form">
      <el-form-item label="拉取模式">
        <el-radio-group v-model="form.mode">
          <el-radio-button value="single">单组拉取</el-radio-button>
          <el-radio-button value="batch">批量拉取</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <template v-if="form.mode === 'single'">
        <el-form-item label="主机名" required>
          <el-input v-model="form.host" placeholder="如 csj-mp-ees183" clearable style="width: 320px" />
        </el-form-item>
        <el-form-item label="日志日期" required>
          <el-date-picker
            v-model="form.date"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            style="width: 200px"
          />
        </el-form-item>
      </template>

      <template v-else>
        <el-form-item label="主机列表" required>
          <el-input
            v-model="form.hostsText"
            type="textarea"
            :rows="3"
            placeholder="每行一个主机名，如：&#10;csj-mp-ees183&#10;csj-mp-ees999"
            style="width: 420px"
          />
        </el-form-item>
        <el-form-item label="日期范围" required>
          <el-date-picker
            v-model="form.startDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="开始日期"
            style="width: 170px"
          />
          <span class="range-sep">至</span>
          <el-date-picker
            v-model="form.endDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="结束日期"
            style="width: 170px"
          />
        </el-form-item>
      </template>

      <el-collapse v-model="form.advancedOpen" class="advanced">
        <el-collapse-item title="高级选项" name="adv">
          <el-form-item label="子目录 subFolder">
            <el-input v-model="form.subFolder" placeholder="默认 SEE" style="width: 240px" />
          </el-form-item>
          <el-form-item label="远端根 remoteRoot">
            <el-input
              v-model="form.remoteRoot"
              placeholder="留空使用服务端默认配置，如 \\server\share"
              style="width: 480px"
            />
          </el-form-item>
          <el-form-item label="文件后缀">
            <el-input v-model="form.pullExtensions" placeholder="逗号分隔，默认 .zip,.txt" style="width: 320px" />
          </el-form-item>
          <el-form-item label="递归子目录">
            <el-switch v-model="form.recursive" />
          </el-form-item>
          <el-form-item label="增量拉取">
            <el-switch v-model="form.incremental" />
            <span class="hint">同名同大小跳过</span>
          </el-form-item>
          <el-form-item label="最大并发度">
            <el-input-number v-model="form.maxDegreeOfParallelism" :min="1" :max="64" />
          </el-form-item>
          <el-form-item label="详细进度日志">
            <el-switch v-model="form.enableConsoleLog" />
            <span class="hint">开启后输出逐文件明细，进度条数更多</span>
          </el-form-item>
        </el-collapse-item>
      </el-collapse>

      <el-form-item>
        <el-button type="primary" :loading="job.submitting.value" @click="handleSubmit">
          开始拉取
        </el-button>
      </el-form-item>
    </el-form>

    <JobProgress
      :status="job.status.value"
      :progress="job.progress.value"
      :error="job.error.value"
      :job-id="job.jobId.value"
    />

    <!-- 单组结果 -->
    <template v-if="singleResult">
      <div class="result-title">拉取结果</div>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="远端目录">{{ singleResult.remoteFolder || '-' }}</el-descriptions-item>
        <el-descriptions-item label="本地目录">{{ singleResult.localFolder || '-' }}</el-descriptions-item>
        <el-descriptions-item label="文件总数">{{ singleResult.totalFiles }}</el-descriptions-item>
        <el-descriptions-item label="已复制">{{ singleResult.copiedFiles }}</el-descriptions-item>
        <el-descriptions-item label="已跳过">{{ singleResult.skippedFiles }}</el-descriptions-item>
        <el-descriptions-item label="失败">{{ singleResult.failedFiles }}</el-descriptions-item>
        <el-descriptions-item label="复制字节数">{{ formatBytes(singleResult.copiedBytes) }}</el-descriptions-item>
        <el-descriptions-item label="耗时">{{ singleResult.elapsed }}</el-descriptions-item>
      </el-descriptions>
    </template>

    <!-- 批量结果 -->
    <template v-if="batchResult">
      <div class="result-title">批量拉取汇总</div>
      <el-row :gutter="12" class="stat-row">
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ batchResult.totalFiles }}</div><div class="stat-label">文件总数</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ batchResult.copiedFiles }}</div><div class="stat-label">已复制</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ batchResult.skippedFiles }}</div><div class="stat-label">已跳过</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ batchResult.failedFiles }}</div><div class="stat-label">失败</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num stat-small">{{ formatBytes(batchResult.copiedBytes) }}</div><div class="stat-label">复制字节数</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num stat-small">{{ batchResult.elapsed }}</div><div class="stat-label">耗时</div></el-card></el-col>
      </el-row>

      <el-alert
        v-if="batchResult.missingFolders?.length"
        type="warning"
        show-icon
        :closable="false"
        class="mb12"
      >
        <template #title>以下远端目录不存在，已跳过（{{ batchResult.missingFolders.length }}）</template>
        <div v-for="f in batchResult.missingFolders" :key="f" class="missing-folder">{{ f }}</div>
      </el-alert>

      <el-table :data="batchResult.pulls" border stripe size="small">
        <el-table-column prop="remoteFolder" label="远端目录" min-width="240" show-overflow-tooltip />
        <el-table-column prop="localFolder" label="本地目录" min-width="220" show-overflow-tooltip />
        <el-table-column prop="totalFiles" label="总数" width="70" align="center" />
        <el-table-column prop="copiedFiles" label="复制" width="70" align="center" />
        <el-table-column prop="skippedFiles" label="跳过" width="70" align="center" />
        <el-table-column prop="failedFiles" label="失败" width="70" align="center" />
        <el-table-column label="字节数" width="100" align="right">
          <template #default="{ row }">{{ formatBytes(row.copiedBytes) }}</template>
        </el-table-column>
        <el-table-column prop="elapsed" label="耗时" width="110" />
      </el-table>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useJob } from '@/composables/useJob'
import type {
  BatchPullResult,
  LogPullBatchRequest,
  LogPullRequest,
  PullResult,
} from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const form = reactive({
  mode: 'single' as 'single' | 'batch',
  host: '',
  date: '',
  hostsText: '',
  startDate: '',
  endDate: '',
  advancedOpen: [] as string[],
  subFolder: 'SEE',
  remoteRoot: '',
  pullExtensions: '.zip,.txt',
  recursive: true,
  incremental: true,
  maxDegreeOfParallelism: 16,
  enableConsoleLog: true,
})

const job = useJob<PullResult | BatchPullResult>()

const singleResult = computed(() => {
  if (job.status.value !== 'Succeeded' || !job.result.value) return null
  return job.result.value as PullResult
})
const batchResult = computed(() => {
  if (job.status.value !== 'Succeeded' || !job.result.value) return null
  const r = job.result.value as BatchPullResult
  return Array.isArray(r.pulls) ? r : null
})

function splitList(text: string) {
  return text
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function formatBytes(n: number) {
  if (!n) return '0 B'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}

async function handleSubmit() {
  const common = {
    subFolder: form.subFolder || undefined,
    remoteRoot: form.remoteRoot || undefined,
    pullExtensions: splitList(form.pullExtensions).length ? splitList(form.pullExtensions) : undefined,
    recursive: form.recursive,
    incremental: form.incremental,
    maxDegreeOfParallelism: form.maxDegreeOfParallelism,
    enableConsoleLog: form.enableConsoleLog,
  }

  if (form.mode === 'single') {
    if (!form.host.trim() || !form.date) {
      ElMessage.warning('请填写主机名和日志日期')
      return
    }
    const payload: LogPullRequest = { host: form.host.trim(), date: form.date, ...common }
    await job.submit('/api/LogPull/Pull', payload)
  } else {
    const hosts = splitList(form.hostsText)
    if (!hosts.length || !form.startDate || !form.endDate) {
      ElMessage.warning('请填写主机列表与日期范围')
      return
    }
    if (form.startDate > form.endDate) {
      ElMessage.warning('开始日期不能大于结束日期')
      return
    }
    const payload: LogPullBatchRequest = {
      hosts,
      startDate: form.startDate,
      endDate: form.endDate,
      ...common,
    }
    await job.submit('/api/LogPull/BatchPull', payload)
  }
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.form {
  max-width: 820px;
}
.range-sep {
  margin: 0 8px;
  color: #909399;
}
.hint {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.advanced {
  margin: 4px 0 16px;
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
.stat-small {
  font-size: 15px;
}
.stat-label {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}
.missing-folder {
  font-family: Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
}
</style>