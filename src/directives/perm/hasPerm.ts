import type { Directive } from 'vue'
import { checkPerm } from '@/utils/perm'

/**
 * 按钮级权限指令：
 * v-hasPerm="'system:user:add'"        —— 拥有该权限才渲染
 * v-hasPerm="['system:user:add', 'system:user:edit']" —— 数组为「或」关系
 * 无权限时直接从 DOM 移除（仅体验层控制，真正的安全边界在后端接口鉴权）
 */
export const hasPerm: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    if (!binding.value) return
    if (!checkPerm(binding.value)) {
      el.parentNode?.removeChild(el)
    }
  },
}
