<template>
  <el-card shadow="never">
    <!-- 搜索栏 -->
    <el-form inline @submit.prevent="handleSearch">
      <el-form-item label="关键词">
        <el-input
          v-model="query.keyword"
          placeholder="账号 / 昵称"
          clearable
          style="width: 220px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 工具栏 -->
    <div class="table-toolbar">
      <el-button
        type="primary"
        :icon="Plus"
        v-hasPerm="['system:user:add']"
        @click="openAdd"
      >
        新增
      </el-button>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="id" label="编号" width="70" align="center" />
      <el-table-column prop="username" label="账号" width="120" />
      <el-table-column prop="nickname" label="昵称" width="120" />
      <el-table-column prop="phone" label="手机号" width="140" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-switch
            :model-value="row.status === 1"
            @change="handleStatusChange(row)"
          />
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="170" />
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            v-hasPerm="['system:user:edit']"
            @click="openEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            v-hasPerm="['system:user:delete']"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <Pagination
      v-model:page="query.page"
      v-model:size="query.size"
      :total="total"
      @pagination="fetchList"
    />

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="480px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="dialog.form" :rules="rules" label-width="80px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="dialog.form.username" :disabled="!!dialog.form.id" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="dialog.form.nickname" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="dialog.form.phone" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="dialog.form.email" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="dialog.form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="dialog.loading" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { listUsers, addUser, updateUser, deleteUser } from '@/api/user'
import type { UserQuery, UserVO, PageResult } from '@/api/types'
import Pagination from '@/components/Pagination/index.vue'

const query = reactive<UserQuery>({ page: 1, size: 10, keyword: '' })
const list = ref<UserVO[]>([])
const total = ref(0)
const loading = ref(false)

async function fetchList() {
  loading.value = true
  try {
    const res: PageResult<UserVO> = await listUsers(query)
    list.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.page = 1
  fetchList()
}

function handleReset() {
  query.keyword = ''
  query.page = 1
  fetchList()
}

onMounted(fetchList)

// ---------- 新增 / 编辑 ----------
const formRef = ref<FormInstance>()
const dialog = reactive({
  visible: false,
  title: '',
  loading: false,
  form: {} as Partial<UserVO>,
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
}

function openAdd() {
  dialog.title = '新增用户'
  dialog.form = { status: 1, roleIds: [] }
  dialog.visible = true
}

function openEdit(row: UserVO) {
  dialog.title = '编辑用户'
  dialog.form = { ...row }
  dialog.visible = true
}

async function handleSubmit() {
  await formRef.value?.validate()
  dialog.loading = true
  try {
    if (dialog.form.id) {
      await updateUser(dialog.form)
    } else {
      await addUser(dialog.form)
    }
    ElMessage.success('保存成功')
    dialog.visible = false
    fetchList()
  } finally {
    dialog.loading = false
  }
}

async function handleStatusChange(row: UserVO) {
  const status: 0 | 1 = row.status === 1 ? 0 : 1
  await updateUser({ id: row.id, status })
  row.status = status
  ElMessage.success('状态已更新')
}

async function handleDelete(row: UserVO) {
  await ElMessageBox.confirm(`确认删除用户「${row.nickname}」？`, '提示', {
    type: 'warning',
  })
  await deleteUser(row.id)
  ElMessage.success('删除成功')
  fetchList()
}
</script>

<style scoped>
.table-toolbar {
  margin-bottom: 12px;
}
</style>
