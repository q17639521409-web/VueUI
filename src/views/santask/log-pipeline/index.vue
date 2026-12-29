<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="一键流水线：拉取 SMB 日志 → 搜索并导出 CSV →（可选）Python 分析报告（异步任务）。搜索统一针对本次拉取成功的目录。"
      class="mb12"
    />

    <el-form label-width="150px" class="form">
      <el-divider content-position="left">① 拉取参数</el-divider>
      <el-form-item label="主机列表" required>
        <el-input
          v-model="form.hostsText"
          type="textarea"
          :rows="3"
          placeholder="每行一个主机名，如 csj-mp-ees183"
          style="width: 460px"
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
      <el-form-item label="子目录 subFolder">
        <el-input v-model="form.subFolder" placeholder="默认 SEE" style="width: 240px" />
      </el-form-item>
      <el-form-item label="远端根 remoteRoot">
        <el-input
          v-model="form.remoteRoot"
          placeholder="留空使用服务端默认配置"
          style="width: 460px"
        />
      </el-form-item>
      <el-form-item label="拉取选项">
        <el-checkbox v-model="form.incremental">增量拉取</el-checkbox>
        <el-checkbox v-model="form.enableConsoleLog">详细进度日志</el-checkbox>
        <span class="hint">最大并发</span>
        <el-input-number v-model="form.maxDegreeOfParallelism" :min="1" :max="64" size="small" class="ml8" />
      </el-form-item>

      <el-divider content-position="left">② 搜索参数</el-divider>
      <el-form-item label="搜索内容" required>
        <el-input
          v-model="form.searchText"
          placeholder="普通文本或正则"
          clearable
          style="width: 460px"
        />
      </el-form-item>
      <el-form-item label="匹配选项">
        <el-checkbox v-model="form.ignoreCase">忽略大小写</el-checkbox>
        <el-checkbox v-model="form.useRegex">正则表达式</el-checkbox>
        <el-checkbox v-model="form.scanZipFiles">扫描 zip 内文件</el-checkbox>
      </el-form-item>

      <el-divider content-position="left">③ 分析报告</el-divider>
      <el-form-item label="生成分析报告">
        <el-switch v-model="form.analyze" />
        <span class="hint">服务端未配置 Python 脚本时会自动跳过，不影响任务成功</span>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" :loading="job.submitting.value" @click="handleSubmit">
          执行流水线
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
      <div class="result-title">流水线结果</div>

      <div class="sub-title">① 拉取阶段</div>
      <el-row :gutter="12" class="stat-row">
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.pull.totalFiles }}</div><div class="stat-label">文件总数</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.pull.copiedFiles }}</div><div class="stat-label">已复制</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.pull.skippedFiles }}</div><div class="stat-label">已跳过</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.pull.failedFiles }}</div><div class="stat-label">失败</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.pull.missingFolders?.length ?? 0 }}</div><div class="stat-label">缺失目录</div></el-card></el-col>
        <el-col :span="4"><el-card shadow="never" class="stat-card"><div class="stat-num stat-small">{{ result.pull.elapsed }}</div><div class="stat-label">耗时</div></el-card></el-col>
      </el-row>

      <div class="sub-title">② 搜索阶段</div>
      <el-row :gutter="12" class="stat-row">
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.search.totalMatchCount }}</div><div class="stat-label">匹配总数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.search.totalFileScanned }}</div><div class="stat-label">扫描文件数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.search.totalZipScanned }}</div><div class="stat-label">扫描 zip 数</div></el-card></el-col>
        <el-col :span="6"><el-card shadow="never" class="stat-card"><div class="stat-num">{{ result.search.elapsedSeconds }}s</div><div class="stat-label">耗时</div></el-card></el-col>
      </el-row>

      <div class="sub-title">③ 产物下载</div>
      <div class="file-list">
        <div class="file-row">
          <span>结果 CSV：<b>{{ result.csvFile }}</b></span>
          <el-button type="primary" size="small" @click="job.download(result.csvFile)">下载 CSV</el-button>
        </div>
        <div class="file-row">
          <span>分析报告：<b>{{ result.analysisFile || '（无）' }}</b></span>
          <el-button
            type="primary"
            size="small"
            :disabled="!result.analysisFile"
            @click="result.analysisFile && job.download(result.analysisFile)"
          >
            下载报告
          </el-button>
        </div>
      </div>

      <div class="sub-title">④ 分析阶段</div>
      <el-alert
        v-if="result.analysisSkipped"
        type="info"
        show-icon
        :closable="false"
        title="已跳过分析（analyze=false 或服务端未配置 Python 分析脚本）"
      />
      <template v-else>
        <el-alert
          v-if="result.analysisError"
          type="warning"
          show-icon
          :closable="false"
          :title="`分析执行异常（任务本身仍成功）：${result.analysisError}`"
          class="mb12"
        />
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="退出码">{{ result.analysisExitCode ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="分析报告">{{ result.analysisFile || '-' }}</el-descriptions-item>
        </el-descriptions>
        <pre v-if="result.analysisOutput" class="output-pre">{{ result.analysisOutput }}</pre>
      </template>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useJob } from '@/composables/useJob'
import type { LogPipelineJobResult, LogPipelineRequest } from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const form = reactive({
  hostsText: '',
  startDate: '',
  endDate: '',
  subFolder: 'SEE',
  remoteRoot: '',
  incremental: true,
  maxDegreeOfParallelism: 16,
  enableConsoleLog: true,
  searchText: '',
  ignoreCase: true,
  useRegex: false,
  scanZipFiles: true,
  analyze: true,
})

const job = useJob<LogPipelineJobResult>()
const result = computed(() =>
  job.status.value === 'Succeeded' ? (job.result.value as LogPipelineJobResult | null) : null,
)

function splitHosts(text: string) {
  return text
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

async function handleSubmit() {
  const hosts = splitHosts(form.hostsText)
  if (!hosts.length || !form.startDate || !form.endDate) {
    ElMessage.warning('请填写主机列表和日期范围')
    return
  }
  if (form.startDate > form.endDate) {
    ElMessage.warning('开始日期不能大于结束日期')
    return
  }
  if (!form.searchText) {
    ElMessage.warning('请填写搜索内容')
    return
  }

  const payload: LogPipelineRequest = {
    pull: {
      hosts,
      startDate: form.startDate,
      endDate: form.endDate,
      subFolder: form.subFolder || undefined,
      remoteRoot: form.remoteRoot || undefined,
      incremental: form.incremental,
      maxDegreeOfParallelism: form.maxDegreeOfParallelism,
      enableConsoleLog: form.enableConsoleLog,
    },
    search: {
      searchText: form.searchText,
      ignoreCase: form.ignoreCase,
      useRegex: form.useRegex,
      scanZipFiles: form.scanZipFiles,
      enableConsoleLog: form.enableConsoleLog,
    },
    analyze: form.analyze,
  }
  await job.submit('/api/LogPipeline/Run', payload)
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
.result-title {
  margin: 18px 0 10px;
  font-weight: 600;
  font-size: 15px;
  color: #303133;
}
.sub-title {
  margin: 16px 0 8px;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}
.stat-row {
  margin-bottom: 8px;
}
.stat-card {
  text-align: center;
}
.stat-num {
  font-size: 21px;
  font-weight: 600;
  color: #409eff;
  line-height: 30px;
}
.stat-small {
  font-size: 14px;
}
.stat-label {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}
.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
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
.output-pre {
  margin: 10px 0 0;
  padding: 10px 12px;
  max-height: 260px;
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