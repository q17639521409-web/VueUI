<template>
  <el-card shadow="never">
    <!-- 搜索栏 -->
    <el-form inline @submit.prevent="handleSearch">
      <el-form-item label="关键词">
        <el-input
          v-model="query.keyword"
          placeholder="角色名 / 编码"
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

    <div class="table-toolbar">
      <el-button
        type="primary"
        :icon="Plus"
        v-hasPerm="['system:role:add']"
        @click="openAdd"
      >
        新增
      </el-button>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="id" label="编号" width="70" align="center" />
      <el-table-column prop="name" label="角色名" width="150" />
      <el-table-column prop="code" label="编码" width="120" />
      <el-table-column prop="remark" label="备注" min-width="180" />
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            v-hasPerm="['system:role:edit']"
            @click="openEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            v-hasPerm="['system:role:delete']"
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
      width="520px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="dialog.form" :rules="rules" label-width="80px">
        <el-form-item label="角色名" prop="name">
          <el-input v-model="dialog.form.name" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="dialog.form.code" :disabled="!!dialog.form.id" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="dialog.form.remark" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="菜单权限">
          <el-tree
            ref="menuTreeRef"
            :data="menuTree"
            node-key="id"
            show-checkbox
            default-expand-all
            :default-checked-keys="dialog.form.menuIds || []"
            :props="{ label: 'title' }"
            class="menu-tree"
          />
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
import type { FormInstance, FormRules, ElTree } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { listRoles, addRole, updateRole, deleteRole } from '@/api/role'
import { listMenus } from '@/api/menu'
import type { RoleQuery, RoleVO, MenuVO, PageResult } from '@/api/types'
import Pagination from '@/components/Pagination/index.vue'

const query = reactive<RoleQuery>({ page: 1, size: 10, keyword: '' })
const list = ref<RoleVO[]>([])
const total = ref(0)
const loading = ref(false)
const menuTree = ref<MenuVO[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res: PageResult<RoleVO> = await listRoles(query)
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

onMounted(() => {
  fetchList()
  // 菜单树用于弹窗内勾选角色权限
  listMenus().then((res) => (menuTree.value = res))
})

// ---------- 新增 / 编辑 ----------
const formRef = ref<FormInstance>()
const menuTreeRef = ref<InstanceType<typeof ElTree>>()
const dialog = reactive({
  visible: false,
  title: '',
  loading: false,
  form: {} as Partial<RoleVO>,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入角色名', trigger: 'blur' }],
  code: [{ required: true, message: '请输入编码', trigger: 'blur' }],
}

function openAdd() {
  dialog.title = '新增角色'
  dialog.form = { menuIds: [] }
  dialog.visible = true
}

function openEdit(row: RoleVO) {
  dialog.title = '编辑角色'
  dialog.form = { ...row, menuIds: [...row.menuIds] }
  dialog.visible = true
}

async function handleSubmit() {
  await formRef.value?.validate()
  const tree = menuTreeRef.value
  const menuIds = [
    ...(tree?.getCheckedKeys() ?? []),
    ...(tree?.getHalfCheckedKeys() ?? []),
  ] as number[]
  dialog.loading = true
  try {
    const data = { ...dialog.form, menuIds }
    if (dialog.form.id) {
      await updateRole(data)
    } else {
      await addRole(data)
    }
    ElMessage.success('保存成功')
    dialog.visible = false
    fetchList()
  } finally {
    dialog.loading = false
  }
}

async function handleDelete(row: RoleVO) {
  await ElMessageBox.confirm(`确认删除角色「${row.name}」？`, '提示', {
    type: 'warning',
  })
  await deleteRole(row.id)
  ElMessage.success('删除成功')
  fetchList()
}
</script>

<style scoped>
.table-toolbar {
  margin-bottom: 12px;
}

.menu-tree {
  width: 100%;
  max-height: 260px;
  overflow: auto;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  padding: 6px;
}
</style>
