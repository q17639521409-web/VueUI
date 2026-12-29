<template>
  <el-card shadow="never">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="HTML 实体循环解码至稳定（如 &amp;lt;string&amp;gt; → <string>），开启去除标签后按 HTML/XML 标签规则清除。"
      class="mb12"
    />

    <el-form label-width="110px" class="form">
      <el-form-item label="原始文本" required>
        <el-input
          v-model="form.text"
          type="textarea"
          :rows="7"
          placeholder="粘贴包含 HTML 实体的文本，如 &amp;lt;string&amp;gt;3&amp;lt;/string&amp;gt;"
        />
      </el-form-item>
      <el-form-item label="去除标签">
        <el-switch v-model="form.stripTags" />
        <span class="hint">解码后去除 HTML / XML 标签</span>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="handleDecode">解码</el-button>
      </el-form-item>
    </el-form>

    <template v-if="decoded !== null">
      <div class="result-header">
        <span class="result-title">解码结果</span>
        <el-button size="small" :icon="CopyDocument" @click="copyResult">复制</el-button>
      </div>
      <pre class="result-pre">{{ decoded }}</pre>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { CopyDocument } from '@element-plus/icons-vue'
import { htmlDecode } from '@/api/santask/textTool'

const form = reactive({
  text: '',
  stripTags: true,
})

const loading = ref(false)
const decoded = ref<string | null>(null)

async function handleDecode() {
  if (!form.text) {
    ElMessage.warning('请输入需要解码的文本')
    return
  }
  loading.value = true
  try {
    const res = await htmlDecode({ text: form.text, stripTags: form.stripTags })
    decoded.value = res.decoded
  } catch {
    // 错误提示已由拦截器处理
  } finally {
    loading.value = false
  }
}

async function copyResult() {
  if (decoded.value === null) return
  try {
    await navigator.clipboard.writeText(decoded.value)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.warning('复制失败，请手动选中复制')
  }
}
</script>

<style scoped>
.mb12 {
  margin-bottom: 12px;
}
.form {
  max-width: 860px;
}
.hint {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 8px;
  max-width: 860px;
}
.result-title {
  font-weight: 600;
  color: #303133;
}
.result-pre {
  margin: 0;
  padding: 10px 12px;
  max-width: 860px;
  max-height: 300px;
  overflow: auto;
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>