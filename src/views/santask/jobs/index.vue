<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-button :icon="Refresh" :loading="loading" @click="fetchList">刷新列表</el-button>
      <span class="tip">最近 200 个任务，按创建时间倒序。任务记录保存在服务端内存，服务重启后清空。</span>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="id" label="任务 ID" min-width="190" show-overflow-tooltip />
      <el-table-column prop="type" label="类型" width="170" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180" />
      <el-table-column prop="finishedAt" label="结束时间" width="180" />
      <el-table-column prop="fileCount" label="产物数" width="90" align="center" />
      <el-table-column prop="error" label="错误" min-width="180" show-overflow-tooltip />
      <el-table-column label="操作" width="110" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row)">查看详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-drawer v-model="drawer.visible" title="任务详情" size="600px" destroy-on-close>
      <div v-if="drawer.loading" class="drawer-loading">加载中…</div>
      <template v-else-if="drawer.snap">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="任务 ID">{{ drawer.snap.id }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ drawer.snap.type }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ drawer.snap.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ drawer.snap.finishedAt || '-' }}</el-descriptions-item>
        </el-descriptions>

        <JobProgress
          class="detail-progress"
          :status="drawer.snap.status"
          :progress="drawer.snap.progress"
          :error="drawer.snap.error || ''"
          :job-id="drawer.snap.id"
        />

        <div class="section-title">
          <span>产物文件（{{ drawer.snap.files.length }}）</span>
          <el-button
            v-if="drawer.snap.status === 'Running'"
            size="small"
            :icon="Refresh"
            @click="refreshDetail"
          >
            刷新详情
          </el-button>
        </div>
        <div v-if="drawer.snap.files.length" class="files">
          <div v-for="name in drawer.snap.files" :key="name" class="file-row">
            <span class="file-name">{{ name }}</span>
            <el-button link type="primary" @click="download(name)">下载</el-button>
          </div>
        </div>
        <el-empty v-else description="该任务没有产物文件" :image-size="60" />

        <div class="section-title">结果数据（result）</div>
        <pre class="json-pre">{{ resultText }}</pre>
      </template>
    </el-drawer>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { downloadJobFile, getJobStatus, listJobs } from '@/api/santask/jobs'
import type { JobSnapshot, JobStatus, JobSummary } from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const list = ref<JobSummary[]>([])
const loading = ref(false)

function statusTagType(s: JobStatus) {
  if (s === 'Succeeded') return 'success'
  if (s === 'Failed') return 'danger'
  return 'warning'
}
function statusText(s: JobStatus) {
  if (s === 'Succeeded') return '成功'
  if (s === 'Failed') return '失败'
  return '运行中'
}

async function fetchList() {
  loading.value = true
  try {
    list.value = await listJobs()
  } catch {
    // 错误提示已由拦截器处理
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)

const drawer = reactive({
  visible: false,
  loading: false,
  snap: null as JobSnapshot | null,
})

async function loadSnapshot(id: string) {
  drawer.loading = true
  try {
    drawer.snap = await getJobStatus(id)
  } catch {
    drawer.snap = null
  } finally {
    drawer.loading = false
  }
}

function openDetail(row: JobSummary) {
  drawer.snap = null
  drawer.visible = true
  loadSnapshot(row.id)
}

function refreshDetail() {
  if (drawer.snap) loadSnapshot(drawer.snap.id)
}

function download(name: string) {
  if (drawer.snap) downloadJobFile(drawer.snap.id, name)
}

const resultText = computed(() => {
  if (!drawer.snap?.result) return '暂无结果'
  return JSON.stringify(drawer.snap.result, null, 2)
})
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.tip {
  color: #909399;
  font-size: 12px;
}
.drawer-loading {
  color: #909399;
  padding: 24px 0;
  text-align: center;
}
.detail-progress {
  margin-top: 16px;
}
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 18px 0 8px;
  font-weight: 600;
  color: #303133;
}
.files {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 4px 12px;
}
.file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid #f2f6fc;
}
.file-row:last-child {
  border-bottom: none;
}
.file-name {
  font-family: Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}
.json-pre {
  margin: 0;
  padding: 10px 12px;
  max-height: 360px;
  overflow: auto;
  background: #f5f7fa;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>