<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="从日志中提取含 Success: 的记录，生成 user_operation_log 表的 CREATE TABLE + INSERT SQL（同步接口）。"
      class="mb12"
    />

    <el-tabs v-model="form.mode">
      <el-tab-pane label="粘贴日志文本" name="text">
        <el-form label-width="110px" class="form">
          <el-form-item label="日志文本" required>
            <el-input
              v-model="form.logText"
              type="textarea"
              :rows="10"
              placeholder="粘贴日志内容，例：2026-07-24 00:17:04,486 INFO Success: 1000299532"
            />
          </el-form-item>
          <el-form-item label="输出文件名">
            <el-input v-model="form.fileName" placeholder="默认 log，用于落盘文件命名" style="width: 280px" />
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <el-tab-pane label="上传日志文件" name="file">
        <el-upload
          v-model:file-list="fileList"
          :auto-upload="false"
          :limit="1"
          accept=".txt,.log"
          drag
          :on-change="onFileChange"
          :on-remove="onFileRemove"
          :on-exceed="onFileExceed"
        >
          <div class="upload-text">将日志文件拖到此处，或点击选择（.txt / .log）</div>
        </el-upload>
      </el-tab-pane>
    </el-tabs>

    <div class="action-row">
      <el-button type="primary" :loading="loading" @click="handleSubmit">
        提取并生成 SQL
      </el-button>
    </div>

    <template v-if="result">
      <el-descriptions :column="3" border size="small" class="mt12">
        <el-descriptions-item label="提取记录数">{{ result.recordCount }}</el-descriptions-item>
        <el-descriptions-item label="跳过行数">{{ result.skipped }}</el-descriptions-item>
        <el-descriptions-item label="落盘文件">
          <span class="mono">{{ result.sqlFile }}</span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="sql-header">
        <span class="sql-title">SQL 预览</span>
        <div>
          <el-button size="small" :icon="CopyDocument" @click="copySql">复制 SQL</el-button>
          <el-button type="primary" size="small" @click="goSqlite">导入 SQLite</el-button>
        </div>
      </div>
      <pre class="sql-pre">{{ result.sql }}</pre>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { UploadFile, UploadFiles, UploadUserFile } from 'element-plus'
import { CopyDocument } from '@element-plus/icons-vue'
import { split, splitFile } from '@/api/santask/logSplit'
import type { LogSplitResult } from '@/api/santask/types'

const router = useRouter()

const form = reactive({
  mode: 'text' as 'text' | 'file',
  logText: '',
  fileName: '',
})
const fileList = ref<UploadUserFile[]>([])
const logFile = ref<File | null>(null)
const loading = ref(false)
const result = ref<LogSplitResult | null>(null)

function onFileChange(file: UploadFile, _files: UploadFiles) {
  logFile.value = (file.raw as File) ?? null
}
function onFileRemove() {
  logFile.value = null
}
function onFileExceed() {
  ElMessage.warning('一次只能上传一个文件，请先移除已选文件')
}

async function handleSubmit() {
  if (form.mode === 'text' && !form.logText.trim()) {
    ElMessage.warning('请粘贴日志文本')
    return
  }
  if (form.mode === 'file' && !logFile.value) {
    ElMessage.warning('请先选择日志文件')
    return
  }

  loading.value = true
  result.value = null
  try {
    if (form.mode === 'text') {
      result.value = await split({
        logText: form.logText,
        fileName: form.fileName.trim() || undefined,
      })
    } else {
      const fd = new FormData()
      fd.append('file', logFile.value as File)
      result.value = await splitFile(fd)
    }
  } catch {
    // 错误提示已由拦截器处理（提取不到有效数据时 resultCode=10001）
  } finally {
    loading.value = false
  }
}

async function copySql() {
  if (!result.value?.sql) return
  try {
    await navigator.clipboard.writeText(result.value.sql)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.warning('复制失败，请手动选中复制')
  }
}

function goSqlite() {
  if (!result.value?.sql) return
  sessionStorage.setItem('santask.lastSql', result.value.sql)
  router.push('/santask/sqlite-import')
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.mt12 {
  margin-top: 12px;
}
.form {
  max-width: 860px;
}
.upload-text {
  color: #606266;
  font-size: 14px;
  line-height: 36px;
}
.action-row {
  margin-top: 12px;
}
.sql-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 8px;
}
.sql-title {
  font-weight: 600;
  color: #303133;
}
.mono {
  font-family: Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}
.sql-pre {
  margin: 0;
  padding: 10px 12px;
  max-height: 360px;
  overflow: auto;
  background: #1e1e1e;
  color: #d4d4d4;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>