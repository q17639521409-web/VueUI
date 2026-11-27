import { useUserStore } from '@/store/modules/user'

/**
 * 校验当前用户是否拥有指定权限标识（供 v-hasPerm 指令与 v-if 共用）
 * @param perms 权限标识，字符串或数组（数组为「或」关系）
 */
export function checkPerm(perms: string | string[]): boolean {
  if (!perms) return true
  const userStore = useUserStore()
  // 超级权限通配
  if (userStore.perms.includes('*:*:*')) return true
  const list = Array.isArray(perms) ? perms : [perms]
  return list.some((p) => userStore.perms.includes(p))
}
