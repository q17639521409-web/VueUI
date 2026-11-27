<template>
  <div class="pagination-wrap">
    <el-pagination
      v-model:current-page="page"
      v-model:page-size="size"
      :total="total"
      :page-sizes="[10, 20, 50]"
      background
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="emit('pagination')"
      @current-change="emit('pagination')"
    />
  </div>
</template>

<script setup lang="ts">
const page = defineModel<number>('page', { default: 1 })
const size = defineModel<number>('size', { default: 10 })

defineProps<{ total: number }>()

const emit = defineEmits<{ pagination: [] }>()
</script>

<style scoped>
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  padding: 16px 0 4px;
}
</style>
