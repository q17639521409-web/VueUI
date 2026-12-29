/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API 基础路径，如 /api */
  readonly VITE_APP_BASE_API: string
  /** 是否启用 Mock 数据 */
  readonly VITE_APP_MOCK: string
  /** 站点标题 */
  readonly VITE_APP_TITLE: string
  /** SanTask 工具服务基础路径 */
  readonly VITE_APP_SANTASK_BASE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
