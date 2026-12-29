<template>
  <el-card shadow="never">
    <el-alert
      type="warning"
      :closable="false"
      show-icon
      title="Oracle 无主键表唯一索引探测（异步任务）。连接串仅随本次请求传输、不会落盘，日志中密码自动脱敏；请谨慎设置 SQL 间隔以免影响生产库。"
      class="mb12"
    />

    <el-form label-width="160px" class="form">
      <el-form-item label="连接串" required>
        <el-input
          v-model="form.connectionString"
          type="password"
          show-password
          autocomplete="new-password"
          placeholder="Data Source=(DESCRIPTION=...);User Id=user;Password=pwd;"
          style="width: 620px"
        />
      </el-form-item>
      <el-form-item label="表名列表" required>
        <el-input
          v-model="form.tablesText"
          type="textarea"
          :rows="3"
          placeholder="每行一个表名，如：&#10;EES_TMS_INFO_HIST&#10;EES_RMS_RECIPE_HIST"
          style="width: 620px"
        />
      </el-form-item>
      <el-form-item label="Schema">
        <el-input v-model="form.schema" placeholder="可选，留空使用连接串默认 schema" style="width: 320px" />
      </el-form-item>
      <el-form-item label="关键字列">
        <el-input v-model="form.keywords" placeholder="逗号分隔" style="width: 520px" />
      </el-form-item>
      <el-form-item label="最大组合列数">
        <el-input-number v-model="form.maxColumns" :min="1" :max="6" />
      </el-form-item>
      <el-form-item label="每表最大尝试次数">
        <el-input-number v-model="form.maxAttemptsPerTable" :min="1" :max="100" />
      </el-form-item>
      <el-form-item label="并发线程数">
        <el-input-number v-model="form.threadCount" :min="1" :max="16" />
      </el-form-item>
      <el-form-item label="SQL 间隔（ms）">
        <el-input-number v-model="form.sleepMsBetweenSql" :min="0" :max="60000" :step="100" />
      </el-form-item>
      <el-form-item label="采样行数">
        <el-input-number v-model="form.sampleSize" :min="0" :max="100000000" :step="1000" />
        <span class="hint">0 = 全表验证</span>
      </el-form-item>
      <el-form-item label="详细进度日志">
        <el-switch v-model="form.enableConsoleLog" />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" :loading="job.submitting.value" @click="handleSubmit">
          开始探测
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
      <div class="result-title">
        探测结果（共 {{ result.tableCount }} 张表）
        <el-button
          v-if="result.resultFile"
          type="primary"
          size="small"
          class="ml12"
          @click="job.download(result.resultFile)"
        >
          下载结果 txt
        </el-button>
      </div>
      <el-table :data="result.tables" border stripe size="small">
        <el-table-column prop="table" label="表名" width="220" show-overflow-tooltip />
        <el-table-column label="结果" width="180">
          <template #default="{ row }">
            <el-tag :type="resultTag(row.result).type">{{ resultTag(row.result).text }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="history" label="尝试历史" min-width="260" show-overflow-tooltip />
        <el-table-column prop="error" label="错误" min-width="200" show-overflow-tooltip />
      </el-table>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useJob } from '@/composables/useJob'
import type { OracleProbeJobResult, OracleProbeRequest } from '@/api/santask/types'
import JobProgress from '../components/JobProgress.vue'

const form = reactive({
  connectionString: '',
  tablesText: '',
  schema: '',
  keywords: 'TIME_STAMP,TIME,LOT_ID,LOTID,MAG_ID,MAGID',
  maxColumns: 3,
  maxAttemptsPerTable: 12,
  threadCount: 1,
  sleepMsBetweenSql: 0,
  sampleSize: 0,
  enableConsoleLog: true,
})

const job = useJob<OracleProbeJobResult>()
const result = computed(() =>
  job.status.value === 'Succeeded' ? (job.result.value as OracleProbeJobResult | null) : null,
)

/** 结果语义：'#字段组合'=命中唯一 / '#0'=空表 / null=无唯一组合 / '#null'=验证SQL失败 */
function resultTag(r: string | null): { text: string; type: 'success' | 'info' | 'warning' | 'danger' } {
  if (r === null || r === undefined) return { text: '无唯一组合', type: 'warning' }
  if (r === '#null') return { text: '验证 SQL 失败', type: 'danger' }
  if (r === '#0') return { text: '空表', type: 'info' }
  return { text: `命中唯一 ${r}`, type: 'success' }
}

function splitList(text: string) {
  return text
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

async function handleSubmit() {
  if (!form.connectionString.trim()) {
    ElMessage.warning('请填写 Oracle 连接串')
    return
  }
  const tables = splitList(form.tablesText)
  if (!tables.length) {
    ElMessage.warning('请填写至少一个表名')
    return
  }
  const payload: OracleProbeRequest = {
    connectionString: form.connectionString.trim(),
    tables,
    schema: form.schema || undefined,
    keywords: splitList(form.keywords).length ? splitList(form.keywords) : undefined,
    maxColumns: form.maxColumns,
    maxAttemptsPerTable: form.maxAttemptsPerTable,
    threadCount: form.threadCount,
    sleepMsBetweenSql: form.sleepMsBetweenSql,
    sampleSize: form.sampleSize,
    enableConsoleLog: form.enableConsoleLog,
  }
  await job.submit('/api/OracleProbe/Run', payload)
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.ml12 {
  margin-left: 12px;
}
.form {
  max-width: 860px;
}
.hint {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.result-title {
  display: flex;
  align-items: center;
  margin: 18px 0 10px;
  font-weight: 600;
  color: #303133;
}
</style>