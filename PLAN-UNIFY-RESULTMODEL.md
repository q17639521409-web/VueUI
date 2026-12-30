# 修改计划：统一 ResultModel 响应外壳

> 状态：已实施完成（2026-12-30），ResultModel 作为统一标准生效。
> 范围：PermissionManager（后端）+ VueUI（前端）+ vueui-auth-integration 技能文档。
> 不动：CoreFrame 框架（不发 NuGet）、sanTask（已是 ResultModel）。

## 1. 背景与现状

| 项目 | 响应外壳 | 成功判定 | 位置 |
|---|---|---|---|
| CoreFrame 框架 | `ResultModel { resultCode, resultMsg, data, methodName }` | 字符串 `"100000"` | `CoreFrameWebAPI.Abstractions/Models/ResultModel.cs`（含泛型 `ResultModel<T>`、文档用 `ReturnResultModel<T>`） |
| sanTask | ResultModel（框架原生） | `"100000"`，失败 `"10001"` | 全部 Controller/AppService，**零改动** |
| PermissionManager | 自造 `ApiResult { code:int, message, data }` | 数字 `200` | `Application/Common/ApiResult.cs`，注释明确"不使用框架的 ResultModel" |
| VueUI 主请求层 | 跟随 ApiResult | `res.code === 200` | `src/utils/request.ts`、`src/api/types.ts` |
| VueUI santask 请求层 | 跟随 ResultModel | `resultCode === '100000'` | `src/api/santask/http.ts`（已是目标契约） |

问题本质：VueUI 早期 mock 先写死了 `{code,message,data}`，PermissionManager 为对齐前端临时契约放弃了框架标准。
方向应反过来：**框架 ResultModel 是标准，前端适配框架**。统一后 gcore 生成的新服务、未来 uni-app / 微前端子应用共用一套契约与拦截器。

## 2. 目标契约（统一后）

```json
{ "resultCode": "100000", "resultMsg": "执行成功", "data": {}, "methodName": null }
```

- `resultCode`（字符串）：`"100000"` 成功；`"10001"` 业务失败；`"401"` 登录失效（仅 mock/便捷场景，见下）。
- `resultMsg`：提示文案，前端失败时直接弹出。
- `data`：业务数据，结构一律不变（菜单树、分页 `{list,total}`、用户/角色 VO 等）。
- `methodName`：框架自带，前端忽略。
- **登录失效以 HTTP 401 状态码为准**，body 同为 ResultModel 外壳；前端同时兼容 HTTP 200 + `resultCode:"401"`（保留现有 mock 对象式写法，4 个 mock 业务文件零改动）。
- 无权限（原 code 403）：HTTP 200 + `"10001"` + `resultMsg:"没有操作权限"`。按钮已由 `v-hasPerm` 控制，此处仅兜底提示。
- 业务失败统一 HTTP 200 + `"10001"`（与 sanTask 现状一致；Forward 的 400/502/504 特例不受影响）。

## 3. 后端改动（PermissionManager）

引用分布（已 grep 核实，代码引用约 88 处，集中在 6 个文件）：

| 文件 | 引用数 | 改法 |
|---|---|---|
| `Application/Common/ApiResult.cs` | 5 | 删除，替换为薄工厂 `ResultHelper`（`Ok(data,msg)` / `Fail(msg)` 返回框架 `ResultModel`，Fail 置 `"10001"`） |
| `Application/SystemManage/MenuAppService.cs` | 30 | 签名 `Task<ApiResult>` → `Task<ResultModel>`；`ApiResult.Ok/Fail` → `ResultHelper.Ok/Fail` |
| `Application/SystemManage/RoleAppService.cs` | 26 | 同上 |
| `Application/SystemManage/UserAppService.cs` | 24 | 同上 |
| `WebApi/Controllers/AuthController.cs` | 6 | 同上；`ApiResult.Unauthorized()` → HTTP 401 + ResultModel（或 `ResultHelper` 对应方法） |
| `WebApi/Controllers/PermissionControllerBases.cs` | 2 | `DenyIfNoPermAsync` 返回类型改 `ResultModel`；Forbidden → `"10001"` + "没有操作权限" |

另需核对：`UserController / RoleController / MenuController` 若以 `var` 接收 `DenyIfNoPermAsync` 结果则无需改动。

手写 401 JSON 两处（HTTP 401 状态码保持不变，body 换外壳）：

| 文件 | 现状 | 改法 |
|---|---|---|
| `WebApi/Program.cs`（JwtBearer `OnChallenge`） | 手写 `{"code":401,...}` | 序列化 ResultModel（`resultCode:"401"`，`resultMsg:"登录已过期，请重新登录"`） |
| `WebApi/Security/TokenBlacklistMiddleware.cs` | 手写同上 | 同上 |

测试（精准测试，只跑相关子集）：
- 现有 tests 仅 `SqliteDatabaseTests`（建库/种子），无响应外壳断言。
- 新增最小用例 3 个：登录成功 `resultCode=="100000"` 且 data.token 非空；密码错误 `"10001"`；无 token 访问受保护接口 HTTP 401 + ResultModel 外壳。

## 4. 前端改动（VueUI）

| 文件 | 改法 |
|---|---|
| `src/api/types.ts` | `ApiResponse{code,message,data}` → `ResultModel{resultCode,resultMsg,data,methodName?}`；导出成功码常量 `'100000'` |
| `src/utils/request.ts` | 成功判定 `res.resultCode === '100000'`；`'401'` → handleUnauthorized；其余失败弹 `resultMsg`；HTTP 401 分支取 `error.response.data.resultMsg` |
| `src/mock/_utils.ts` | `ok()` → `{resultCode:'100000',resultMsg,data}`；`fail(msg,code)` → `{resultCode: code===401?'401':'10001', resultMsg:msg, data:null}` |
| `src/mock/auth.ts / menu.ts / role.ts / user.ts` | **零改动**（全部走 ok/fail 工具函数，已核实） |

可选二期（不在本次必做范围）：
- `src/api/santask/http.ts` 与主 `request.ts` 合并为共享拦截器工厂 `createService(baseURL)`，消除双份判定逻辑。

## 5. 文档同步

- 技能 `vueui-auth-integration`：`SKILL.md` 与 `references/api-contract.md` 中所有 `{code,message,data}` / `code=200/401/500` 契约描述改为 ResultModel 契约。
- sanTask `docs/API接口文档-前端对接.md` 已是 ResultModel，不动。
- PermissionManager `PLAN.md` / `PLAN-REFACTOR-JWT-BASE.md` 为历史计划文档，不改写历史，以本计划为准。

## 6. 实施顺序

1. 后端：ResultHelper + 全量替换 + 两处 401 body + 新增测试 → `dotnet build` + 相关测试子集。
2. 前端：types / request / mock 工具 → `vue-tsc --noEmit` + `vite build`。
3. 联调：起 PermissionManager(19103) + SanTask(19192) + VueUI(5173)，实测 login / userinfo / menus / 无 token 401 / 登出黑名单 / 用户 CRUD。
4. 回归：santask 页面（jobs 列表、文本解码）确认不受影响。
5. 文档同步 + git 提交（前后端各自仓库，简明中文提交信息）。

前后端**同批一次切换**，不做双壳兼容过渡：本地唯一消费方就是 VueUI，无外部客户端，切换风险低。

## 7. 验收标准（实施结果）

- [x] PermissionManager 所有接口返回 ResultModel 外壳；成功 `"100000"`、业务失败 `"10001"`（新增集成测试 3/3 通过 + 代理实测）。
- [x] 无 token / 过期 token / 登出后 token：HTTP 401 + ResultModel body（实测通过）。
- [x] VueUI mock 模式与真实后端模式接口均返回/消费 ResultModel（实测通过）；页面交互效果由用户在浏览器确认。
- [x] santask 模块功能回归通过（Jobs/List、TextTool/HtmlDecode 经代理实测）。
- [x] type-check / build / 相关测试子集全绿。
- [x] 技能文档契约与实现一致。

> 备注：二期「santask/http.ts 与主 request.ts 合并为共享拦截器工厂」未做，保持可选。

## 8. 风险与回滚

- 外壳切换需前后端同批生效（本地同步改即可）；若只改一端，登录即失败，现象明显、易发现。
- 401 语义从"业务码为主"变为"HTTP 状态码为主 + mock 兼容码"，已写入契约。
- 回滚：两仓库各自 `git revert` 对应提交即可，无数据库结构变更。

## 9. 工作量

后端约 0.5 天（机械替换为主），前端约 0.5 天，联调 + 文档 + 回归约 0.5 天，合计 **1～1.5 天**。