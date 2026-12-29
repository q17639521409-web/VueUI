<template>
  <div v-if="status" class="job-progress">
    <div class="job-header">
      <span class="label">任务状态：</span>
      <el-tag :type="tagType">{{ statusText }}</el-tag>
      <span v-if="jobId" class="job-id">jobId：{{ jobId }}</span>
    </div>
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="mt12"
    />
    <div class="log-title">进度日志（最近 50 条）</div>
    <pre class="log-pre">{{ progressText }}</pre>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
  progress?: string[]
  error?: string
  jobId?: string
}>()

const tagType = computed(() => {
  if (props.status === 'Succeeded') return 'success'
  if (props.status === 'Failed') return 'danger'
  return 'warning'
})

const statusText = computed(() => {
  if (props.status === 'Succeeded') return '已完成'
  if (props.status === 'Failed') return '失败'
  if (props.status === 'Running') return '运行中…'
  return props.status
})

const progressText = computed(() => {
  if (props.progress && props.progress.length) return props.progress.join('\n')
  return props.status === 'Running' ? '等待服务端输出进度…' : '暂无日志'
})
</script>

<style scoped>
.job-progress {
  margin-top: 16px;
}
.job-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.label {
  color: #606266;
  font-size: 14px;
}
.job-id {
  margin-left: 12px;
  color: #909399;
  font-size: 12px;
  font-family: Consolas, monospace;
}
.mt12 {
  margin-top: 12px;
}
.log-title {
  margin: 12px 0 6px;
  color: #606266;
  font-size: 13px;
}
.log-pre {
  margin: 0;
  padding: 10px 12px;
  max-height: 240px;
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