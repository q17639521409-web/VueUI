<template>
  <el-card shadow="never">
    <div class="table-toolbar">
      <el-button
        type="primary"
        :icon="Plus"
        v-hasPerm="['system:menu:add']"
        @click="openAdd"
      >
        新增
      </el-button>
      <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
    </div>

    <!-- 树形菜单表 -->
    <el-table
      v-loading="loading"
      :data="menuList"
      row-key="id"
      border
      default-expand-all
      :tree-props="{ children: 'children' }"
    >
      <el-table-column prop="title" label="标题" min-width="160" />
      <el-table-column label="图标" width="70" align="center">
        <template #default="{ row }">
          <el-icon v-if="row.icon"><component :is="row.icon" /></el-icon>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="90" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.type === 'dir'" type="info">目录</el-tag>
          <el-tag v-else-if="row.type === 'menu'" type="success">菜单</el-tag>
          <el-tag v-else type="warning">按钮</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路由路径" min-width="130" />
      <el-table-column prop="component" label="组件" min-width="150" />
      <el-table-column prop="perms" label="权限标识" min-width="150" />
      <el-table-column prop="sort" label="排序" width="70" align="center" />
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            v-hasPerm="['system:menu:edit']"
            @click="openEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            v-hasPerm="['system:menu:delete']"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="560px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="dialog.form" :rules="rules" label-width="90px">
        <el-form-item label="上级菜单">
          <el-tree-select
            v-model="dialog.form.parentId"
            :data="parentOptions"
            node-key="id"
            check-strictly
            :render-after-expand="false"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-radio-group v-model="dialog.form.type">
            <el-radio value="dir">目录</el-radio>
            <el-radio value="menu">菜单</el-radio>
            <el-radio value="button">按钮</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="dialog.form.title" placeholder="菜单显示名称" />
        </el-form-item>
        <el-form-item label="路由名称" prop="name">
          <el-input v-model="dialog.form.name" placeholder="大驼峰，全局唯一，如 SystemUser" />
        </el-form-item>
        <el-form-item v-if="dialog.form.type !== 'button'" label="路由路径">
          <el-input v-model="dialog.form.path" placeholder="完整路径，如 /system/user" />
        </el-form-item>
        <el-form-item v-if="dialog.form.type === 'menu'" label="组件路径">
          <el-input
            v-model="dialog.form.component"
            placeholder="相对 views 路径，如 system/user/index；目录填 ParentView"
          />
        </el-form-item>
        <el-form-item v-if="dialog.form.type === 'button'" label="权限标识">
          <el-input v-model="dialog.form.perms" placeholder="如 system:user:add" />
        </el-form-item>
        <el-form-item v-if="dialog.form.type !== 'button'" label="图标">
          <el-input v-model="dialog.form.icon" placeholder="Element Plus 图标名，如 Setting" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="dialog.form.sort" :min="1" />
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
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { listMenus, addMenu, updateMenu, deleteMenu } from '@/api/menu'
import type { MenuVO } from '@/api/types'

const menuList = ref<MenuVO[]>([])
const loading = ref(false)

async function fetchList() {
  loading.value = true
  try {
    menuList.value = await listMenus()
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)

// 上级菜单下拉数据（含根节点）
const parentOptions = computed(() => [
  { id: 0, title: '根目录', children: menuList.value },
])

// ---------- 新增 / 编辑 ----------
const formRef = ref<FormInstance>()
const dialog = reactive({
  visible: false,
  title: '',
  loading: false,
  form: {} as Partial<MenuVO>,
})

const rules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  name: [{ required: true, message: '请输入路由名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
}

function openAdd() {
  dialog.title = '新增菜单'
  dialog.form = { parentId: 0, type: 'menu', sort: 1, hidden: false }
  dialog.visible = true
}

function openEdit(row: MenuVO) {
  dialog.title = '编辑菜单'
  dialog.form = { ...row, children: undefined }
  dialog.visible = true
}

async function handleSubmit() {
  await formRef.value?.validate()
  dialog.loading = true
  try {
    if (dialog.form.id) {
      await updateMenu(dialog.form)
    } else {
      await addMenu(dialog.form)
    }
    ElMessage.success('保存成功')
    dialog.visible = false
    fetchList()
  } finally {
    dialog.loading = false
  }
}

async function handleDelete(row: MenuVO) {
  const hasChildren = (row.children?.length ?? 0) > 0
  await ElMessageBox.confirm(
    `确认删除菜单「${row.title}」？${hasChildren ? '其子菜单将一并删除！' : ''}`,
    '提示',
    { type: 'warning' },
  )
  await deleteMenu(row.id)
  ElMessage.success('删除成功')
  fetchList()
}
</script>

<style scoped>
.table-toolbar {
  margin-bottom: 12px;
}
</style>
