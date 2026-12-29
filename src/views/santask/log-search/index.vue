<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="在服务端本地工作区搜索日志并导出 CSV（异步任务）。来源可直接复用某次拉取任务的本地目录，推荐配合「日志拉取」使用。"
      class="mb12"
    />

    <el-form label-width="150px" class="form">
      <el-form-item label="搜索来源">
        <el-radio-group v-model="form.source">
          <el-radio-button value="job">选择拉取任务</el-radio-button>
          <el-radio-button value="paths">手动输入路径</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <template v-if="form.source === 'job'">
        <el-form-item label="拉取任务" required>
          <el-select
            v-model="form.pullJobId"
            filterable
            placeholder="选择已成功的拉取任务（LogPull.*）"
            style="width: 520px"
            :loading="pullJobsLoading"
            no-data-text="暂无已成功的拉取任务"
          >
            <el-option
              v-for="j in pullJobs"
              :key="j.id"
              :value="j.id"
              :label="`${j.type} · ${j.id}（${j.createdAt}）`"
            />
          </el-select>
          <el-button class="ml8" :icon="Refresh" :loading="pullJobsLoading" @click="loadPullJobs">
            刷新
          </el-button>
        </el-form-item>
      </template>

      <template v-else>
        <el-form-item label="搜索路径" required>
          <el-input
            v-model="form.pathsText"
            type="textarea"
            :rows="3"
            placeholder="每行一个目录或文件路径；相对路径基于服务工作区根目录，如 share_cache/csj-mp-ees183/2026-11-30/SEE"
            style="width: 520px"
          />
        </el-form-item>
      </template>

      <el-form-item label="搜索内容" required>
        <el-input
          v-model="form.searchText"
          placeholder="普通文本或正则，如 TCP error code 10061:"
          clearable
          style="width: 520px"
        />
      </el-form-item>

      <el-form-item label="匹配选项">
        <el-checkbox v-model="form.ignoreCase">忽略大小写</el-checkbox>
        <el-checkbox v-model="form.useRegex">正则表达式</el-checkbox>
      </el-form-item>

      <el-collapse v-model="form.advancedOpen" class="advanced">
        <el-collapse-item title="高级选项" name="adv">
          <el-form-item label="扫描 zip 内文件">
            <el-switch v-model="form.scanZipFiles" />
          </el-form-item>
          <el-form-item label="包含无后缀文件">
            <el-switch v-model="form.includeNoExtension" />
          </el-form-item>
          <el-form-item label="包含纯数字后缀">
            <el-switch v-model="form.includeNumericExtensions" />
          </el-form-item>
          <el-form-item label="未知后缀按文本扫描">
            <el-switch v-model="form.scanAllUnknownAsText" />
          </el-form-item>
          <el-form-item label="文本后缀白名单">
            <el-input v-model="form.fileExtensions" placeholder="逗号分隔" style="width: 420px" />
          </el-form-item>
          <el-form-item label="压缩包后缀">
            <el-input v-model="form.zipExtensions" placeholder="逗号分隔" style="width: 320px" />
          </el-form-item>
          <el-form-item label="详细进度日志">
            <el-switch v-model="form.enableConsoleLog" />
          </el-form-item>
        </el-collapse-item>
      </el-collapse>

      <el-form-item>
        <el-button type="primary" :loading="job.submitting.value" @click="handleSubmit">
          开始搜索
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
      <div class="result-title">搜索结果</div>
      <el-row :gutter="12" class="stat-row">
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.totalMatchCount }}</div><div class="stat-label">匹配总数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.totalFileScanned }}</div><div class="stat-label">扫描文件数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.totalZipScanned }}</div><div class="stat-label">扫描 zip 数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.elapsedSeconds }}s</div><div class="stat-label">耗时</div></el-card></el-col>
      </el-row>

      <div class="csv-row">
        <span>结果 CSV：<b>{{ result.csvFile }}</b></span>
        <el-button type="primary" size="small" :disabled="!result.csvFile" @click="job.download(result.csvFile)">
          下载 CSV
        </el-button>
      </div>

      <div class="sub-title">按文件夹统计</div>
      <el-table :data="result.folderStats" border stripe size="small">
        <el-table-column prop="folderPath" label="文件夹" min-width="320" show-overflow-tooltip />
        <el-table-column prop="fileCount" label="文件数" width="100" align="center" />
        <el-table-column prop="matchCount" label="匹配数" width="100" align="center" />
      </el-table>

      <template v-if="result.searchPaths?.length">
        <div class="sub-title">实际搜索路径</div>
        <div v-for="p in result.searchPaths" :key="p" class="path-item">{{ p }}</div>
      </template>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { useJob } from '@/composables/useJob'
import { listJobs } from '@/api/santask/jobs'
import type { JobSummary, LogSearchJobResult, LogSearchRequest } from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const form = reactive({
  source: 'job' as 'job' | 'paths',
  pullJobId: '',
  pathsText: '',
  searchText: '',
  ignoreCase: true,
  useRegex: false,
  advancedOpen: [] as string[],
  scanZipFiles: true,
  includeNoExtension: true,
  includeNumericExtensions: true,
  scanAllUnknownAsText: true,
  fileExtensions: '.txt,.xml,.log,.config,.json,.csv',
  zipExtensions: '.zip',
  enableConsoleLog: true,
})

const job = useJob<LogSearchJobResult>()
const result = computed(() =>
  job.status.value === 'Succeeded' ? (job.result.value as LogSearchJobResult | null) : null,
)

const pullJobs = ref<JobSummary[]>([])
const pullJobsLoading = ref(false)

async function loadPullJobs() {
  pullJobsLoading.value = true
  try {
    const all = await listJobs()
    pullJobs.value = all.filter(
      (j) => j.type.startsWith('LogPull') && j.status === 'Succeeded',
    )
  } catch {
    // 错误提示已由拦截器处理
  } finally {
    pullJobsLoading.value = false
  }
}

onMounted(loadPullJobs)

function splitList(text: string) {
  return text
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

async function handleSubmit() {
  if (!form.searchText) {
    ElMessage.warning('请填写搜索内容')
    return
  }
  if (form.source === 'job' && !form.pullJobId) {
    ElMessage.warning('请选择拉取任务')
    return
  }
  const searchPaths = splitList(form.pathsText)
  if (form.source === 'paths' && !searchPaths.length) {
    ElMessage.warning('请填写至少一个搜索路径')
    return
  }

  const payload: LogSearchRequest = {
    searchText: form.searchText,
    ignoreCase: form.ignoreCase,
    useRegex: form.useRegex,
    scanZipFiles: form.scanZipFiles,
    includeNoExtension: form.includeNoExtension,
    includeNumericExtensions: form.includeNumericExtensions,
    scanAllUnknownAsText: form.scanAllUnknownAsText,
    fileExtensions: splitList(form.fileExtensions),
    zipExtensions: splitList(form.zipExtensions),
    enableConsoleLog: form.enableConsoleLog,
    ...(form.source === 'job' ? { pullJobId: form.pullJobId } : { searchPaths }),
  }
  await job.submit('/api/LogSearch/Search', payload)
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.ml8 {
  margin-left: 8px;
}
.form {
  max-width: 860px;
}
.advanced {
  margin: 4px 0 16px;
}
.result-title {
  margin: 18px 0 10px;
  font-weight: 600;
  color: #303133;
}
.sub-title {
  margin: 16px 0 8px;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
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
.stat-label {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}
.csv-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 6px;
  font-size: 13px;
  margin-bottom: 12px;
}
.path-item {
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #606266;
  line-height: 1.8;
  word-break: break-all;
}
</style>