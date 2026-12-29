<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="SQLite 导入 / 查询（同步接口）。dbFile 只能是服务工作区 sqlite/ 目录下的相对文件名（如 test.db，不存在会自动创建），不可填绝对路径或包含 .."
      class="mb12"
    />

    <el-form label-width="90px" class="db-form">
      <el-form-item label="dbFile" required>
        <el-input v-model="form.dbFile" placeholder="如 test.db" style="width: 300px" clearable />
      </el-form-item>
    </el-form>

    <el-tabs v-model="form.mode">
      <!-- 执行 SQL -->
      <el-tab-pane label="执行 SQL" name="sql">
        <el-input
          v-model="form.sql"
          type="textarea"
          :rows="9"
          placeholder="多条 SQL 用分号分隔，同一事务执行。例：&#10;CREATE TABLE user_operation_log (...);&#10;INSERT INTO user_operation_log VALUES (...);"
        />
        <div class="action-row">
          <el-button type="primary" :loading="loading" @click="handleExecuteSql">执行</el-button>
        </div>
      </el-tab-pane>

      <!-- 执行 SQL 文件 -->
      <el-tab-pane label="执行 .sql 文件" name="sqlFile">
        <el-upload
          v-model:file-list="sqlFileList"
          :auto-upload="false"
          :limit="1"
          accept=".sql"
          drag
          :on-change="onSqlFileChange"
          :on-remove="onSqlFileRemove"
          :on-exceed="onFileExceed"
        >
          <div class="upload-text">将 .sql 文件拖到此处，或点击选择</div>
        </el-upload>
        <div class="action-row">
          <el-button type="primary" :loading="loading" @click="handleExecuteSqlFile">
            执行文件
          </el-button>
        </div>
      </el-tab-pane>

      <!-- 批量插入 -->
      <el-tab-pane label="批量插入" name="insert">
        <el-form label-width="120px" class="form">
          <el-form-item label="表名" required>
            <el-input v-model="form.table" placeholder="如 user_operation_log" style="width: 320px" />
          </el-form-item>
          <el-form-item label="列名" required>
            <el-input v-model="form.columnsText" placeholder="逗号分隔，如 time,userid" style="width: 420px" />
          </el-form-item>
          <el-form-item label="行数据 JSON" required>
            <el-input
              v-model="form.rowsText"
              type="textarea"
              :rows="7"
              placeholder='二维数组，如：[["2026-12-22 10:00:00,000","1001"],["2026-12-22 10:00:01,000","1002"]]'
            />
          </el-form-item>
          <el-form-item label="每批行数">
            <el-input-number v-model="form.rowsPerStatement" :min="1" :max="5000" :step="100" />
          </el-form-item>
        </el-form>
        <div class="action-row">
          <el-button type="primary" :loading="loading" @click="handleInsert">批量插入</el-button>
        </div>
      </el-tab-pane>

      <!-- 标量查询 -->
      <el-tab-pane label="标量查询" name="scalar">
        <el-input
          v-model="form.scalarSql"
          type="textarea"
          :rows="4"
          placeholder="只返回单个值的 SQL，如 SELECT COUNT(*) FROM user_operation_log"
        />
        <div class="action-row">
          <el-button type="primary" :loading="loading" @click="handleScalar">查询</el-button>
        </div>
        <el-descriptions v-if="hasScalar" :column="1" border size="small" class="mt12">
          <el-descriptions-item label="value">
            <span class="scalar-value">{{ scalarText }}</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-tab-pane>
    </el-tabs>

    <el-alert
      v-if="affected"
      type="success"
      show-icon
      :closable="false"
      class="mt12"
      :title="`执行成功：影响 ${affected.affected} 行，数据库文件 ${affected.dbFile}`"
    />
  </el-card>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { UploadFile, UploadFiles, UploadUserFile } from 'element-plus'
import { executeSql, executeSqlFile, insert, scalar } from '@/api/santask/sqliteImport'
import type { SqliteAffected } from '@/api/santask/types'

const form = reactive({
  dbFile: 'test.db',
  mode: 'sql' as 'sql' | 'sqlFile' | 'insert' | 'scalar',
  sql: '',
  table: '',
  columnsText: '',
  rowsText: '',
  rowsPerStatement: 500,
  scalarSql: 'SELECT COUNT(*) FROM user_operation_log',
})

const loading = ref(false)
const affected = ref<SqliteAffected | null>(null)
const scalarValue = ref<string | number | boolean | null>(null)
const hasScalar = ref(false)

const scalarText = computed(() => {
  const v = scalarValue.value
  if (v === null || v === undefined) return 'null'
  return String(v)
})

onMounted(() => {
  const lastSql = sessionStorage.getItem('santask.lastSql')
  if (lastSql) {
    sessionStorage.removeItem('santask.lastSql')
    form.mode = 'sql'
    form.sql = lastSql
    ElMessage.info('已载入「日志提取 SQL」生成的语句，点击执行即可导入')
  }
})

function checkDbFile() {
  const name = form.dbFile.trim()
  if (!name) {
    ElMessage.warning('请填写 dbFile（如 test.db）')
    return ''
  }
  return name
}

async function run<T>(task: () => Promise<T>) {
  loading.value = true
  affected.value = null
  try {
    await task()
  } catch {
    // 错误提示已由拦截器处理
  } finally {
    loading.value = false
  }
}

async function handleExecuteSql() {
  const dbFile = checkDbFile()
  if (!dbFile) return
  if (!form.sql.trim()) {
    ElMessage.warning('请输入要执行的 SQL')
    return
  }
  await run(async () => {
    affected.value = await executeSql({ dbFile, sql: form.sql })
  })
}

// ---------- .sql 文件上传 ----------
const sqlFileList = ref<UploadUserFile[]>([])
const sqlFile = ref<File | null>(null)

function onSqlFileChange(file: UploadFile, _files: UploadFiles) {
  sqlFile.value = (file.raw as File) ?? null
}
function onSqlFileRemove() {
  sqlFile.value = null
}
function onFileExceed() {
  ElMessage.warning('一次只能上传一个 .sql 文件，请先移除已选文件')
}

async function handleExecuteSqlFile() {
  const dbFile = checkDbFile()
  if (!dbFile) return
  if (!sqlFile.value) {
    ElMessage.warning('请先选择 .sql 文件')
    return
  }
  const fd = new FormData()
  fd.append('file', sqlFile.value)
  fd.append('dbFile', dbFile)
  await run(async () => {
    affected.value = await executeSqlFile(fd)
  })
}

// ---------- 批量插入 ----------
async function handleInsert() {
  const dbFile = checkDbFile()
  if (!dbFile) return
  if (!form.table.trim()) {
    ElMessage.warning('请填写表名')
    return
  }
  const columns = form.columnsText
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!columns.length) {
    ElMessage.warning('请填写列名')
    return
  }
  let rows: (string | number | boolean | null)[][]
  try {
    rows = JSON.parse(form.rowsText)
  } catch {
    ElMessage.error('行数据不是合法 JSON，请检查格式（应为二维数组）')
    return
  }
  if (!Array.isArray(rows) || !rows.length || rows.some((r) => !Array.isArray(r))) {
    ElMessage.error('行数据必须是二维数组，如 [["a","1"],["b","2"]]')
    return
  }
  await run(async () => {
    affected.value = await insert({
      dbFile,
      table: form.table.trim(),
      columns,
      rows,
      rowsPerStatement: form.rowsPerStatement,
    })
  })
}

// ---------- 标量查询 ----------
async function handleScalar() {
  const dbFile = checkDbFile()
  if (!dbFile) return
  if (!form.scalarSql.trim()) {
    ElMessage.warning('请输入查询 SQL')
    return
  }
  hasScalar.value = false
  await run(async () => {
    const res = await scalar({ dbFile, sql: form.scalarSql })
    scalarValue.value = res.value
    hasScalar.value = true
  })
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.mt12 {
  margin-top: 12px;
}
.db-form {
  margin-bottom: 4px;
}
.form {
  max-width: 820px;
}
.upload-text {
  color: #606266;
  font-size: 14px;
  line-height: 36px;
}
.action-row {
  margin-top: 12px;
}
.scalar-value {
  font-family: Consolas, monospace;
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
}
</style>