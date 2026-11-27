【切换成计划模式 - TRAE】https://share.traecontent.cn/share/Q5R5PNOY8_YOII?enter_from=pc

# VueUI 后台管理前端框架搭建计划

## Context

用户需要搭建一套后台管理前端框架，最终对接多个 .NET Core API 后端（Nginx 统一入口）。当前仓库 `c:\Achong\M\Project\GitHub\VueUI` 为空（仅 `.git` + `README.md`），从零搭建。

**已确认技术栈**：Vue 3 + Vite 5 + TypeScript + Vue Router 4 + Pinia（持久化）+ Element Plus（按需自动导入）+ Axios + Sass + vite-plugin-mock。

**核心功能**：JWT 身份认证、菜单管理、动态路由（后端下发菜单树）、布局（侧边栏+顶栏）、按钮级权限指令、RBAC 管理页面（用户/角色/菜单）、Mock 数据先跑通（URL 契约与真实后端一致，切真实后端零改动）。

**统一响应契约**：HTTP 200 → `{ code: 200, message, data: T }`；HTTP 401 → 登录失效。

## 目录结构

```
VueUI/
├── .env.development / .env.production   # VITE_APP_BASE_API=/api、VITE_APP_MOCK 开关
├── vite.config.ts                       # vue/auto-import/components/mock 插件、@ 别名、/api 代理
├── src/
│   ├── main.ts                          # 入口：pinia→router→directives→mount
│   ├── settings.ts                      # 站点配置常量
│   ├── api/                             # 请求层（URL 与真实后端一一对应，无 mock 判断）
│   │   ├── types.ts                     # ApiResponse/PageResult/UserVO/RoleVO/MenuVO 等
│   │   ├── auth.ts                       # login/getUserInfo/getUserMenus/logout
│   │   └── user.ts / role.ts / menu.ts   # RBAC CRUD 接口
│   ├── utils/
│   │   ├── request.ts                   # ★ axios 封装：token 附加、响应剥壳、401 跳转
│   │   ├── auth.ts                      # getToken/setToken/removeToken（localStorage）
│   │   └── perm.ts                      # checkPerm()（指令与 v-if 共用）
│   ├── store/modules/
│   │   ├── user.ts                      # ★ token/userInfo/perms；persist 仅 pick:['token']
│   │   ├── permission.ts                # ★ generateRoutesAction/resetRoutesAction
│   │   └── app.ts                       # 侧边栏折叠等布局状态
│   ├── router/
│   │   ├── routes.ts                    # 静态路由（/login、Layout 根含 dashboard）+ notFoundRoute（不注册）
│   │   ├── guard.ts                      # ★ beforeEach 守卫
│   │   └── permission.ts                # ★ transformMenuToRoutes + resolveComponent(import.meta.glob)
│   ├── layout/
│   │   ├── index.vue                    # 组装 Sidebar/Navbar/AppMain
│   │   └── components/                   # Sidebar(递归)/Breadcrumb/FullScreen/AppMain
│   ├── directives/perm/hasPerm.ts        # v-hasPerm：无权则 removeChild
│   ├── components/Pagination/index.vue  # 分页封装
│   ├── views/
│   │   ├── login/index.vue、dashboard/index.vue、error/404.vue
│   │   └── system/user|role|menu/index.vue   # RBAC 三页面（分页表格+弹窗表单）
│   └── mock/                            # 与 api/ 镜像；_utils.ts 含假 JWT 与 checkAuth
│       ├── auth.ts                      # admin/123456（全权限）、user/123456（只读）
│       └── user.ts / role.ts / menu.ts   # 内存数组 CRUD + MENU_TREE 菜单树常量
```

## 核心数据流（六幕）

1. **未登录访问**：guard.ts 检测无 token → `next('/login?redirect=...')`（白名单 `/login`）
2. **登录**：login 页 → userStore.loginAction → `POST /api/auth/login`（mock 返回假 JWT）→ token 入 localStorage（persist）
3. **动态路由**：守卫发现 token 存在但 `isRoutesAdded=false` → generateRoutesAction：getUserInfo + getUserMenus → 收集 button 节点 perms → transformMenuToRoutes（import.meta.glob 映射 component 字符串）→ `addRoute('Layout', r)` → 末尾挂 404 catchAll → `next({...to, replace:true})`
4. **刷新恢复**：仅 token 持久化，userInfo/菜单不持久化；F5 后守卫重走第 3 幕原地恢复（404 动态挂载避免刷新瞬间误匹配）
5. **退出**：logoutAction → 调 logout 接口（容错）→ resetToken + resetRoutesAction（逐个 removeRoute）→ 跳 /login
6. **401**：守卫内 getUserInfo 失败（路径 A）或响应拦截器捕获 HTTP 401（路径 B）→ resetToken + `window.location.href='/login'`（整页跳转，避免循环依赖）

## 关键实现要点

- **守卫**：见上伪代码骨架；生成分支 try/catch，失败强制回登录
- **组件映射**：`viewModules = import.meta.glob('@/views/**/*.vue')`；`component: 'system/user/index'` → key `/src/views/system/user/index.vue`；`'Layout'`/`'ParentView'` 特判；未命中 warn + 404 兜底
- **菜单契约**：`MenuVO { id, parentId, name(大驼峰唯一), path(完整路径), component, title, icon, sort, hidden, type: dir|menu|button, perms }`
- **request.ts 两个坑**：拦截器回调内调用 useUserStore（不能模块顶层）；401 用 window.location 跳转斩断循环依赖
- **Element Plus**：el-message 等 API 组件需在 auto-import 和 components 两处都配 ElementPlusResolver
- **persist v4**：配置字段是 `pick` 不是 `paths`
- **版本锁定**：Vite 5（vite-plugin-mock v3 兼容），不升 Vite 6/7

## 实施步骤

| Phase | 内容 |
|---|---|
| 0 | 工程初始化（npm create vue 骨架 + env/样式/目录空壳）+ 依赖安装 |
| 1 | 工具层：utils/request.ts、auth.ts、api/types.ts、mock/_utils.ts、mock/auth.ts(login) |
| 2 | 认证闭环：user store、登录页、dashboard 占位、静态路由 |
| 3 | Layout 布局 + app store（先静态菜单渲染） |
| 4 | 动态路由全链路：mock userinfo/menus、permission.ts、permission store、完整守卫、Sidebar 用 rawMenus |
| 5 | v-hasPerm 指令 + 验证按钮 |
| 6 | RBAC 三页面 + Pagination + 对应 mock CRUD |
| 7 | 打磨：NProgress、过渡动画、404 美化、README |

## 验证方式

`npm install` → `npm run dev` → 浏览器执行 10 个用例：

1. 未登录访问 `/system/user` → 弹回 `/login?redirect=...`
2. admin/123456 登录 → Network 见 `POST /api/auth/login` 200，localStorage 有 token，跳 dashboard
3. 侧边栏按 mock 菜单渲染，点用户管理出表格
4. F5 刷新 `/system/user` → 原地恢复不 404
5. 登录态访问 `/login` → 弹回 `/`
6. 退出登录 → token 清空，后退无法进入受保护页
7. 篡改 token 后刷新 → userinfo 401 → 提示"登录已过期"回登录页
8. user/123456 登录 → 菜单可见但增删改按钮被移除（DOM 验证）
9. 访问不存在路由 → 404 页
10. `npm run build` 零 TS 错误，动态路由组件生成独立 chunk

## 待确认项（默认值已按推荐执行，如需调整请在审批时说明）

- TypeScript：默认使用（改 JS 需重排若干文件）
- Mock：默认 vite-plugin-mock（`VITE_APP_MOCK=false` 一键切真实后端）
- TagsView 标签页：默认不启用（结构预留）
