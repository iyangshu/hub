# Hub · 内容创作与运营中心

公司内部网站，用于视频内容创作与视频号运营团队的内部培训与标准查阅。

- 登录：管理员统一创建账号，手机号 + 密码登录；首次登录强制修改密码，不开放注册。
- 课程中心：视频、PDF 书籍、HTML 交互课件（zip 包，根目录 `index.html`），分类筛选与搜索。
- 标准中心：视频发布审核标准、运营规范等，按版本管理并自动归档旧版本，仅展示现行版本给成员。
- 管理后台：课程/课时、标准/版本、分类、账号管理。
- 首期不包含学习进度、已读确认与考试统计。

技术栈：Laravel Go（`go.laravel.com` 0.3.0，Go 1.27+）、Inertia + React + TypeScript + Tailwind、PostgreSQL、阿里云 OSS（S3 兼容）。

> Laravel Go 目前仍是 0.x beta，`go.mod` 已锁定版本。升级前请单独发 PR 并跑完整测试；业务代码集中在 `handlers/`、`models/`、`actions/`、`htmlpackages/` 等自有包中，减少框架升级影响面。

## 目录概览

| 路径 | 说明 |
| --- | --- |
| `routes/web.go` | 全部页面与资源路由 |
| `handlers/` | 按资源拆分的 HTTP 处理器（含 `admin*` 管理端） |
| `models/` | 模型、自定义用户查询（排除停用账号） |
| `actions/` | 上传、发布课程、发布标准版本等领域操作 |
| `htmlpackages/` | HTML 课件 zip 安全解压、存储、短时令牌与类型白名单 |
| `policies/`、`admin/`、`accounts/` | 管理员权限与首次登录强制改密中间件 |
| `sanitize/` | 标准富文本白名单清洗（bluemonday） |
| `resources/js/` | Inertia + React 页面、布局与组件 |
| `tests/feature/` | HTTP 功能测试（登录、权限、课程、课件包、标准版本、账号等） |
| `sitehosts/` | 限制课件资源域名只服务 `/html-assets/` 的中间件 |
| `Dockerfile`、`.dockerignore`、`scripts/docker-entrypoint.sh` | Kamal 2 部署镜像与容器入口 |

## 本地开发

依赖：Go 1.27+、Node.js 24、PostgreSQL、Laravel CLI（`curl -fsSL https://laravel.com/install.sh | sh`）。

```sh
# 1. 启动 PostgreSQL（示例，确保库与账号存在）
createdb hub

# 2. 配置环境变量
cp .env.example .env
laravel key:generate          # 或 `./app key:generate`

# 3. 迁移并初始化管理员与默认分类
laravel migrate
laravel db:seed               # 读取 ADMIN_PHONE / ADMIN_PASSWORD / ADMIN_NAME

# 4. 启动开发环境（Go 热重载 + 队列 + Vite）
laravel dev
# 或者只启动后端：
go run .
```

默认本地管理员由 `.env` 中的 `ADMIN_*` 决定（示例为 `13800000000` / `hub-admin-123`）。本地默认 `FILESYSTEM_DISK=local`，上传文件保存在 `storage/app/private`，无需 OSS 即可完整体验。

常用检查：

```sh
go test ./...
go vet ./...
npm run check          # 前端 lint / format / 类型检查
npm run build          # 构建前端资源
```

## 生产部署（Kamal 2 → dongcha）

部署配置统一维护在 `/home/allen/dongcha-kamal/hub/`，完整步骤见 `/home/allen/dongcha-kamal/hub/README.md`。

- 目标服务器：`39.107.228.212`（dongcha），`docker` 用户，SSH 端口 `10022`
- 域名：`https://hub.dongcha.online`；HTML 课件独立无 Cookie 源 `https://assets.hub.dongcha.online`
- 镜像：`registry.dongcha.online/dongcha/hub`（自建 zot），由 Kamal 本地构建并推送
- 数据库：复用 dongcha 上现有 `dongcha-postgres`（独立库 / 用户 `hub`）
- 文件存储：阿里云 OSS 私有 Bucket（S3 兼容）
- 反向代理：kamal-proxy 自动 HTTPS，健康检查 `/up`

本仓库相关文件：

- `Dockerfile` / `.dockerignore`：多阶段构建（Node 构建前端 → Go 编译 → Debian slim 运行时，非 root 运行）
- `scripts/docker-entrypoint.sh`：等待数据库就绪 → `migrate --force` → 幂等 `db:seed --force` → 启动服务
- `bootstrap/app.go`：信任 kamal-proxy 转发头（真实客户端 IP、HTTPS URL）
- `sitehosts/`：`assets.hub.dongcha.online` 只允许访问 `/html-assets/`，其余返回 404

部署命令（前置 DNS / OSS / 数据库步骤见 `dongcha-kamal/hub/README.md`）：

```bash
cd /home/allen/dongcha-kamal/hub
VERSION=$(date +%Y%m%d%H%M%S) kamal deploy
```

本地构建镜像验证：

```bash
docker build -t hub:local .
```

### 阿里云 OSS 配置要点

- Bucket 保持私有；RAM 子账号仅授予该 Bucket 的 `PutObject`、`GetObject`、`DeleteObject`、`ListObjects` 权限
- CORS：来源 `https://hub.dongcha.online`，方法 `GET`、`HEAD`，允许 Headers `Range`，暴露 `Accept-Ranges`、`Content-Range`、`Content-Length`、`ETag`、`Last-Modified`
- Endpoint 使用 OSS 的 S3 兼容地址 `https://s3.oss-{region}.aliyuncs.com`，`AWS_DEFAULT_REGION` 使用地域 ID（如 `cn-hangzhou`）

### 安全与备份

- 云安全组尽量只放行公司出口 IP / VPN 访问 443；SSH 仅对运维 IP 开放
- `APP_ENV=production`、`APP_DEBUG=false`；`APP_KEY`、OSS AccessKey、`DATABASE_URL` 仅通过 `.kamal/secrets` 注入
- 登录失败限流、首次登录强制改密、停用账号立即失效
- 备份：宿主机 cron 定期执行 `docker exec dongcha-postgres pg_dump -U hub -d hub -Fc`，并为 OSS Bucket 开启版本控制 / 生命周期

## 内容说明

- **视频**：支持 MP4 / WebM / MOV，站内 HTML5 播放器播放；上传时可填写时长（秒）用于目录展示。
- **PDF**：站内使用本地打包的 pdf.js 阅读器（不依赖外网 CDN），支持翻页与缩放。
- **HTML 课件**：上传 zip，**根目录必须包含 `index.html`**；仅允许网页资源文件（html/css/js/图片/字体/音视频等），拒绝路径穿越、符号链接、加密 zip、可执行文件；解压到独立目录，中文文件名自动兼容 GBK 编码。学习页通过 iframe 沙箱 + 独立资源域名 + 短时令牌加载，学员需登录且课程已发布才能获取令牌；管理员可在草稿状态预览课件。
- **整课模式**：管理后台“上传完整课程”可一次上传一套完整 HTML 课件（仅支持 zip）作为一门课程，不划分课时；保存为草稿，可在编辑页预览、替换课件并发布。原有分课时课程保持不变。
- **标准**：新建标准后添加版本草稿（在线正文或 PDF），发布后成为现行版本，原现行版本自动归档；已发布/归档版本不可修改，修订请新建版本。在线正文保存时会过滤 `<script>`、事件属性等不安全 HTML。

## 后续可扩展（M2+）

- 学习进度与标准已读确认、公告、标签与全局搜索
- 企业微信扫码登录 / 短信验证码
- 视频大文件浏览器直传 OSS、HLS 转码与自适应播放
- 学习统计报表、操作审计日志、孤儿文件清理任务
