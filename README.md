# VueUI 后台管理框架

Vue 3 + Vite + TypeScript + Element Plus 的后台管理前端框架，核心能力：

- **JWT 认证**：登录 → token 持久化（localStorage）→ 请求自动携带 → 401 统一跳转
- **动态路由 + 权限菜单**：后端下发菜单树 → `import.meta.glob` 组件映射 → `router.addRoute` 注册，刷新后自动恢复
- **按钮级权限**：`v-hasPerm` 指令，无权限的按钮直接从 DOM 移除
- **RBAC 管理页**：用户 / 角色 / 菜单三个 CRUD 页面
- **Mock 数据**：开发期内置假接口（URL 契约与真实后端一致），后端就绪后一键关闭

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 类型检查 + 生产构建
```

内置 Mock 账号：

| 账号 | 密码 | 权限 |
|---|---|---|
| admin | 123456 | 全部菜单 + 全部按钮 |
| user | 123456 | 仅「用户管理」菜单，无增删改按钮 |

## 切换到真实后端（.NET Core 微服务）

1. `.env.development` 设置 `VITE_APP_MOCK=false`
2. `vite.config.ts` 的 `server.proxy` 按服务路径分发：

```ts
proxy: {
  '/api/auth':   { target: 'http://localhost:5001', changeOrigin: true }, // 认证服务
  '/api/system': { target: 'http://localhost:5002', changeOrigin: true }, // 系统服务
  '/api/order':  { target: 'http://localhost:5003', changeOrigin: true }, // 订单服务
}
```

3. 后端按以下契约返回数据（`src/api/types.ts` 有完整 TS 类型）：

```
统一响应体：HTTP 200 → { code: 200, message: 'ok', data: T }
认证失效：  HTTP 401（或 HTTP 200 + code 401）

POST /api/auth/login      → { token }                      （JWT）
GET  /api/auth/userinfo   → { id, username, nickname, roles }
GET  /api/auth/menus      → MenuVO[] 菜单树（见 src/mock/menu.ts 的 MENU_TREE 样板）
```

菜单字段约定：`path` 为完整路径（如 `/system/user`）；`name` 大驼峰全局唯一；
`component` 为相对 `src/views` 的路径（如 `system/user/index`），目录填 `ParentView`；
按钮节点 `type: 'button'` 且携带 `perms` 权限标识（如 `system:user:add`）。

新增一个业务页面只需三步：`src/views/` 下建组件 → 后端菜单树加一条记录 → `src/api/` 加接口文件。

## 生产部署（Nginx 同域反代，无 CORS）

```nginx
server {
    listen 80;
    # 前端构建产物（History 路由回退）
    location / {
        root /var/www/vueui/dist;
        try_files $uri $uri/ /index.html;
    }
    # 按路径分发到各 .NET Core 微服务
    location /api/auth/   { proxy_pass http://127.0.0.1:5001; }
    location /api/system/ { proxy_pass http://127.0.0.1:5002; }
}
```

前端构建产物与后端部署方式完全解耦，切换/新增后端只改 Nginx 配置。

## 目录结构

```
src/
├── api/          # 接口定义（按服务分文件，URL 与真实后端一一对应）
├── utils/        # axios 封装、token、权限校验
├── store/        # Pinia：user（认证）、permission（动态路由）、app（布局）
├── router/       # 静态路由 + 守卫 + 菜单树转路由
├── layout/       # 侧边栏 / 顶栏 / 面包屑 / 主内容区
├── directives/   # v-hasPerm 按钮级权限指令
├── components/   # Pagination 分页等通用组件
├── views/        # 页面（login/dashboard/system/*）
└── mock/         # 开发期假接口（vite-plugin-mock，URL 与真实后端一致）
```

## 说明

- 前端权限控制（菜单/按钮显隐）只是体验层，真正的安全边界在后端接口鉴权。
- Element Plus 当前为全量引入，如需按需优化可引入 unplugin-auto-import + unplugin-vue-components。
- localStorage 存 token 存在 XSS 读取风险，生产如需加固可改为后端下发 httpOnly Cookie，仅 `src/utils/request.ts` 与 `src/utils/auth.ts` 两处小改。
