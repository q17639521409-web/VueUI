<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="HTTP 转发（同步接口）。上游任意状态码都算转发完成（HTTP 200）；URL 非法返回 400、目标连接失败 502、目标超时 504。"
      class="mb12"
    />

    <div class="url-row">
      <el-select v-model="form.method" style="width: 120px">
        <el-option v-for="m in methods" :key="m" :label="m" :value="m" />
      </el-select>
      <el-input
        v-model="form.url"
        placeholder="http:// 或 https:// 开头的绝对地址"
        clearable
        class="url-input"
      />
      <el-button type="primary" :loading="loading" @click="handleSend">发送</el-button>
    </div>

    <div class="section-title">请求头 Headers</div>
    <el-table :data="form.headers" border size="small" class="header-table">
      <el-table-column label="Key" min-width="200">
        <template #default="{ row }">
          <el-input v-model="row.key" placeholder="如 X-Custom" size="small" />
        </template>
      </el-table-column>
      <el-table-column label="Value" min-width="320">
        <template #default="{ row }">
          <el-input v-model="row.value" placeholder="值" size="small" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="80" align="center">
        <template #default="{ $index }">
          <el-button
            link
            type="danger"
            :disabled="form.headers.length <= 1"
            @click="form.headers.splice($index, 1)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-button size="small" class="mt8" @click="form.headers.push({ key: '', value: '' })">
      + 添加请求头
    </el-button>

    <el-form label-width="110px" class="form mt12">
      <el-form-item label="Content-Type">
        <el-input v-model="form.contentType" placeholder="默认 application/json" style="width: 320px" />
      </el-form-item>
      <el-form-item label="请求体 Body">
        <el-input
          v-model="form.body"
          type="textarea"
          :rows="8"
          :disabled="bodyDisabled"
          :placeholder="bodyDisabled ? 'GET / HEAD 不发送请求体' : '原始字符串，如 {&quot;hello&quot;:&quot;world&quot;}'"
        />
      </el-form-item>
    </el-form>

    <el-alert
      v-if="errMsg"
      type="error"
      show-icon
      :closable="false"
      :title="errMsg"
      class="mb12"
    />

    <template v-if="resp">
      <div class="result-title">
        <span>响应结果</span>
        <el-tag :type="statusTagType(resp.statusCode)">上游 HTTP {{ resp.statusCode }}</el-tag>
      </div>

      <div class="section-title">响应头 Response Headers</div>
      <el-table :data="respHeaderRows" border size="small" class="header-table">
        <el-table-column prop="key" label="Key" width="240" />
        <el-table-column prop="value" label="Value" min-width="360" show-overflow-tooltip />
      </el-table>

      <div class="section-title">响应体 Content</div>
      <pre class="content-pre">{{ resp.content || '（空）' }}</pre>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { send } from '@/api/santask/forward'
import type { ForwardRequest, ForwardResponse } from '@/api/santask/types'

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']

const form = reactive({
  method: 'GET',
  url: '',
  headers: [{ key: '', value: '' }] as { key: string; value: string }[],
  contentType: 'application/json',
  body: '',
})

const loading = ref(false)
const resp = ref<ForwardResponse | null>(null)
const errMsg = ref('')

const bodyDisabled = computed(() => form.method === 'GET' || form.method === 'HEAD')

const respHeaderRows = computed(() =>
  Object.entries(resp.value?.responseHeaders || {}).map(([key, value]) => ({ key, value })),
)

function statusTagType(code: number): 'success' | 'warning' | 'danger' {
  if (code < 400) return 'success'
  if (code < 500) return 'warning'
  return 'danger'
}

async function handleSend() {
  if (!form.url.trim()) {
    ElMessage.warning('请填写目标 URL')
    return
  }
  const headers: Record<string, string> = {}
  form.headers.forEach((h) => {
    const k = h.key.trim()
    if (k) headers[k] = h.value
  })

  const payload: ForwardRequest = {
    url: form.url.trim(),
    method: form.method,
    headers: Object.keys(headers).length ? headers : undefined,
    contentType: form.contentType.trim() || undefined,
    body: bodyDisabled.value ? undefined : form.body,
  }

  loading.value = true
  resp.value = null
  errMsg.value = ''
  try {
    resp.value = await send(payload)
  } catch (e) {
    // 400 / 502 / 504 等错误：拦截器已弹提示，这里把原因留在页面
    errMsg.value = (e as Error).message
  } finally {
    loading.value = false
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
.url-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.url-input {
  flex: 1;
}
.header-table {
  max-width: 900px;
}
.form {
  max-width: 900px;
}
.section-title {
  margin: 14px 0 8px;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}
.result-title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 0 8px;
  font-weight: 600;
  color: #303133;
  font-size: 15px;
}
.content-pre {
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