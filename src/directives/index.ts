import type { App, Directive } from 'vue'
import { hasPerm } from './perm/hasPerm'

/** 注册全局自定义指令 */
export function setupDirectives(app: App) {
  app.directive('hasPerm', hasPerm)
}

export type { Directive }
