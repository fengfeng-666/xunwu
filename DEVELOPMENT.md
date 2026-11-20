<!-- 提供本地启动、联调验证、文件用途索引和开发交接记录。 -->
# 开发与交接指南

## 本地上手

先看[一期需求](ai-shopping-assistant-prd.md)、[技术选型](TECHNICAL-SELECTION.md)和[开发档期](PHASE-1-SCHEDULE.md)。

### 日常本机开发

需要 Docker Desktop、Node 22、Java 17、Maven 和 `uv`。以下命令均从仓库根目录运行。只有 MySQL 使用容器，开发用数据卷独立于整套联调环境。

先启动 MySQL，等健康检查通过后再启动应用服务。

```bash
docker compose -p xunwu-dev -f compose.yaml -f compose.dev.yaml up -d --wait mysql
```

分别在三个终端运行推理、Java 和前端服务。

```bash
uv run --python 3.12 --with-requirements inference/requirements.txt uvicorn app:app \
  --app-dir inference --reload --reload-dir inference --host 127.0.0.1 --port 8001
```

```bash
SERVER_ADDRESS=127.0.0.1 SERVER_PORT=8080 \
SPRING_DATASOURCE_URL='jdbc:mysql://127.0.0.1:3307/xunwu?allowPublicKeyRetrieval=true&sslMode=DISABLED&connectionTimeZone=UTC' \
SPRING_DATASOURCE_USERNAME=xunwu SPRING_DATASOURCE_PASSWORD="${MYSQL_PASSWORD:-xunwu-local}" \
INFERENCE_BASE_URL=http://127.0.0.1:8001 \
mvn -f api/pom.xml spring-boot:run
```

```bash
npm --prefix web ci
API_PROXY_TARGET=http://127.0.0.1:8080 \
  npm --prefix web run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

访问 `http://127.0.0.1:5174`。Vue 保存后热更新，Python 源码变化后自动重载，Java 改动后重启 Maven 命令。若通过 `.env` 修改了 `MYSQL_PASSWORD`，在启动 Java 的终端导出同一密码。按 `Ctrl+C` 停止各应用进程，再运行 `docker compose -p xunwu-dev -f compose.yaml -f compose.dev.yaml down` 停止 MySQL 并保留开发数据卷。

### 第一档期联调环境

1. 启动 Docker 和 Docker Compose。在仓库根目录运行 `docker compose up --build --wait`。首次构建要下载镜像和依赖。容器使用 Java 17、Spring Boot 4.1.3、Node 22、Vue 3、Python 3.12、FastAPI 和 MySQL 8.4。可用 `docker compose ps` 检查四个服务是否健康。
2. 打开 `http://127.0.0.1:5173`。输入「我想买电脑」，点选「笔记本」和「5,000 元以内」，查看 Note 14 的样本。新建对话后输入「索尼 WH-CH720N 曜石黑」，确认一张商品卡包含京东、淘宝的同款报价。打开报价可查看配送费用、平台原始指标和适用条件，地区资格受限及失效报价的复制按钮应停用。
3. 用 `docker compose down` 停止服务并保留 MySQL 数据卷。需要排查启动时，运行 `docker compose logs mysql api inference web`。若本机 `5173` 已被占用，先释放端口再启动。

只有 Web 绑定到宿主机 `127.0.0.1:5173`。Web 将 `/api/conversations` 及轮次请求代理到 Java，Java 在 Compose 网络内调用 Python 与 MySQL。MySQL 健康检查通过后，Java 自动执行 Flyway 迁移，再由 Hibernate 验证表结构。MySQL 使用 `mysql-data` 数据卷保存会话当前条件、追问与历史轮次。浏览器内的聊天记录随页面刷新重置，可通过保存的会话 ID 继续调用轮次 API。

| 配置项 | 本地用途 |
| --- | --- |
| `MYSQL_PASSWORD`、`MYSQL_ROOT_PASSWORD` | 默认值分别为 `xunwu-local`、`xunwu-root-local`，仅用于本地。MySQL 在首次初始化数据卷时创建用户和密码。旧卷更换密码需在 MySQL 内同步修改。 |
| `INFERENCE_TIMEOUT_MS` | Java 单次推理连接和响应时限，默认 `1000` 毫秒。推理失败时继续使用已确认条件，缺条件时提供点选追问。 |
| `SAMPLE_FAILED_PLATFORMS` | 模拟检索失败的平台，默认空。支持 `taobao,jd,pdd` 逗号分隔，如 `SAMPLE_FAILED_PLATFORMS=pdd docker compose up -d --wait`。复测后运行 `docker compose up -d --wait` 恢复默认。 |
| `API_PROXY_TARGET`、`INFERENCE_BASE_URL` | Compose 已配置 `http://api:8080` 和 `http://inference:8000`。前端本机单独运行时，Vite 代理默认指向 `http://localhost:8080`。 |

接口字段、状态和样例见 [Web OpenAPI](contracts/web.openapi.yaml) 和 [推理 OpenAPI](contracts/inference.openapi.yaml)。FastAPI 使用确定性的样本规则抽取字段并返回证据引用。Java 校验候选条件和引用，无法验证时用样本事实回退。样本购买链接指向 `example.com`。真实平台权限与字段证据见[平台验证矩阵](PLATFORM-VALIDATION.md)。

### 联调验证

- Web 构建运行 `npm --prefix web ci` 和 `npm --prefix web run build`。启动 Compose 后，在 `web` 目录运行 `npx playwright install chromium` 和 `npm run test:e2e`。本机已有 Chrome 时可设置 `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`，直接使用已安装浏览器。
- 用 `mvn -B -f api/pom.xml package` 校验 Java 编译与打包。用 `uvx --from openapi-spec-validator openapi-spec-validator contracts/web.openapi.yaml contracts/inference.openapi.yaml` 检查接口契约。
- 可通过 `curl -fsS -X POST http://127.0.0.1:5173/api/conversations` 创建会话，然后向 `/api/conversations/<id>/turns` 发送 `Content-Type: application/json` 的 `{"text":"我想买电脑"}`。收到追问后执行 `docker compose restart api mysql` 和 `docker compose up --wait`，再发送 `{"optionId":"format:laptop"}`，确认读取到当前追问和先前条件。
- 用 `docker compose pause inference` 模拟超时。新会话发文本后，确认能手动点选品类、规格和预算，结果仍显示样本事实。结束后用 `docker compose unpause inference` 恢复服务。

新人走查计划安排在 2026 年 11 月 25 日，由产品与测试协调一位首次接触仓库的同事。按本页从干净检出启动并完成电脑点选链路，记录用时、卡点、修订项和复测结果。参与人待确认。

### 静态原型

静态 Web 原型使用演示商品、报价和链接，收藏保存在当前浏览器。

1. 在仓库根目录运行 `python3 -m http.server 8765 --bind 127.0.0.1`。
2. 在浏览器打开 `http://127.0.0.1:8765`。输入「我想买电脑」，确认可以点选品类和预算。再试「50 元以内的零食」，查看商品卡和报价。
3. 收藏一个演示商品，打开侧栏的「我的收藏」，确认可以重新打开商品报价。

### Docker 发布

备案演示站发布根目录下的静态原型。镜像中包含 Nginx、页面和素材。构建机需要 Bash 和支持多架构推送的 Docker Buildx。服务器需要 Linux（`amd64` 或 `arm64`）、Docker Compose、Bash 和 `flock`。两个脚本默认使用 `ghcr.io/fengfeng-666/xunwu-demo`。使用其他仓库时，在两端设置同一个 `REGISTRY_IMAGE`。

首次配置时，在构建机运行 `docker login ghcr.io -u fengfeng-666`，使用有 `write:packages` 权限的 GitHub 经典令牌。使用私有镜像时，在服务器上以运行更新脚本的账号登录 GHCR，使用有权读取该镜像且带 `read:packages` 的经典令牌。把 `deploy/update-server.sh` 复制到服务器的部署账号家目录。复制下面的命令时，将 `user@server` 替换为实际 SSH 地址。

```bash
scp deploy/update-server.sh user@server:~/update-xunwu.sh
```

每次发版先在本机仓库根目录运行 `bash deploy/release.sh`，构建 `amd64` 和 `arm64` 镜像并推送 `release` 和本次版本标签。构建成功后登录云服务器，运行 `bash ~/update-xunwu.sh`。服务器按摘要启动当前 `release` 版本。需要更新到指定版本时，将完整的镜像标签或摘要作为更新脚本的第一个参数。

新容器通过首页健康检查后返回成功。启动失败时恢复上次使用的镜像和端口，脚本以非零状态退出。首次部署失败时移除失败容器。容器只监听服务器 `127.0.0.1:8088`，可用 `DEPLOY_PORT` 改端口。同一服务器的更新由文件锁串行执行，发布时会短暂重建容器。

没有镜像仓库推送权限时，可用 SSH 传镜像归档。首次仍需安装服务器更新脚本，并在本机 `known_hosts` 中记录已核验的服务器主机密钥。在构建机设置 `DEPLOY_SSH` 为实际登录地址或 SSH 别名，运行构建脚本。它按目标服务器架构打包并上传归档，服务器核验 SHA-256 后替换待发布文件。登录服务器后运行更新脚本导入并启动。

```bash
# 本机
DEPLOY_SSH=user@server bash deploy/release.sh

# 云服务器
bash ~/update-xunwu.sh archive
```

在服务器的 HTTPS 反向代理里，将备案域名的 `/` 转发到 `http://127.0.0.1:8088`。如果修改了监听端口，同步更新代理上游。先用 `curl -fsS http://127.0.0.1:8088/` 在服务器确认首页可读，再从外网打开域名，试一次电脑点选和索尼同款报价。

淘宝联盟开始计时后，将原始 `root.txt` 传到服务器。登录服务器后运行以下命令。后续发布会保留验证文件。

```bash
bash ~/update-xunwu.sh verify ~/root.txt
curl -fsS https://demo.example.com/root.txt | cmp - ~/root.txt
```

用实际备案域名替换 `demo.example.com`。确认 `curl` 返回成功且内容一致后，在淘宝联盟表单提交校验。

## 文件用途索引

下列文件的用途集中记录在这里，以保留严格 JSON 格式、npm 生成内容、图片二进制数据和 Flyway 校验值。

| 文件 | 用途 |
| --- | --- |
| [`api/src/main/resources/db/migration/V1__conversation.sql`](api/src/main/resources/db/migration/V1__conversation.sql) | 由 Flyway 初始化会话表、对话轮次表及外键。迁移已执行，文件内容参与校验。 |
| [`api/src/main/resources/sample-catalog.json`](api/src/main/resources/sample-catalog.json) | 提供 Java 联调用的商品变体、平台报价、交易条件和推荐证据。 |
| [`web/package-lock.json`](web/package-lock.json) | 记录 npm 解析出的完整依赖版本和完整性校验值，供 `npm ci` 复现安装。 |
| [`assets/edifier.png`](assets/edifier.png) | 展示漫步者 W820NB Plus 耳机样本。 |
| [`assets/sony.png`](assets/sony.png) | 展示索尼 WH-CH720N 曜石黑耳机样本。 |
| [`assets/soundcore.png`](assets/soundcore.png) | 展示声阔 Soundcore Space One 耳机样本。 |

## 每次变更如何记录

- 功能、修复和联调任务在对应 PR 描述中使用下方模板。直接在工作区交付的任务，可在本页「开发记录」追加一条。
- 记录测试命令或手动步骤和实测结果。标出待验证项和已知限制。接口、配置或数据库有变化时，同步更新相关说明，写清调用方式、迁移步骤或启动顺序。
- 涉及平台数据口径、排序规则、服务边界等关键决策时，把决定、理由和影响补到对应设计文档，记录中引用具体章节。联调记录使用脱敏样本和日志。
- 首周安排一次上手走查，可请实习生按文档启动原型或样本环境，复现一条购物链路。模块开发者协助定位问题，并把遗漏步骤补回文档。

### 记录模板

```markdown
### YYYY-MM-DD · 任务标题

- **需求与原因** 简述要解决的问题。
- **改动与关键决定** 写清做了什么以及为什么这样做。
- **验证步骤与实测结果** 列出命令或手动步骤，并注明结果。
- **待验证项或已知限制** 记录仍需跟进的事项。
- **相关文档或任务** 链接到对应章节或任务。
```

## 开发记录

### 2026-11-19 · 阿里云 ECS 首次部署

- **需求与原因** 将淘宝备案演示站部署到已有的杭州 ECS，保留本机发包和服务器更新两步流程。
- **改动与关键决定** 增加 SSH 归档发布模式。在服务器安装 `~/update-xunwu.sh`，寻物容器监听 `127.0.0.1:8088`。
- **验证步骤与实测结果** 用 `DEPLOY_SSH` 指定 ECS 后运行 `bash deploy/release.sh`，在 ECS 运行 `bash ~/update-xunwu.sh archive`。首次启动和重复运行均通过健康检查。通过 SSH 端口转发用手机尺寸浏览器走通电脑点选和淘宝样本报价，原有站点返回 HTTP 200。
- **待验证项** 绑定备案域名后复测 HTTPS。淘宝联盟生成原始验证文件后上传并校验 `/root.txt`，当前该路径返回 HTTP 404。
- **相关文档** [Docker 发布](#docker-发布)。

### 2026-11-19 · 拆分构建与服务器更新

- **需求与原因** 本机运行脚本构建推送，登录云服务器后手动运行更新脚本。
- **改动与关键决定** 默认使用 `ghcr.io/fengfeng-666/xunwu-demo:release`。本机推送双架构镜像，服务器脚本可单独复制，拉取标签后按摘要部署。`root.txt` 由服务器脚本接收。
- **验证步骤与实测结果** 在临时 Registry 中运行 `bash deploy/release.sh`，确认 `release` 同时包含 `amd64` 和 `arm64`。删除本地测试镜像后，在仓库之外运行复制出的服务器脚本，验证首次拉取、按摘要启动和验证文件上传。拉取不存在的标签时，原服务继续运行。新镜像未通过健康检查时，回滚恢复原镜像、端口和验证文件。
- **待验证项** 正式 GHCR 推送返回匿名认证 `403`。本机完成 GHCR 登录后复测，随后在云服务器验证私有镜像拉取与 HTTPS 域名访问。
- **相关文档** [Docker 发布](#docker-发布)。

### 2026-11-19 · 备案演示站 Docker 发布

- **需求与原因** 把寻物的静态原型发布到公开域名，用于淘宝联盟网站校验。
- **改动与关键决定** 使用独立的 Nginx 镜像。发布脚本按服务器架构构建，推送后通过 SSH 按摘要更新。`root.txt` 存放在服务器的只读挂载目录中，可单独上传并跨发布保留。
- **验证步骤与实测结果** `bash -n`、`node --check app.js`、`amd64` 与 `arm64` 镜像构建和手机尺寸的浏览器走查均通过。在本地临时 Registry 与 Linux SSH 环境走通推送、拉取、健康检查和重复发布。上传 `root.txt` 后对比原始字节，验证重复发布保留该文件。发布故意无法通过健康检查的镜像后，确认脚本恢复上一镜像及端口，`root.txt` 内容一致。
- **待验证项** 在目标服务器确认仓库访问、HTTPS 反向代理和淘宝联盟的域名校验。
- **相关文档** [Docker 发布](#docker-发布)。

### 2026-11-19 · 本机开发启动

- 补充 `npm run dev`、`uv run` 和 `mvn spring-boot:run` 的本机启动步骤。开发用 MySQL 通过 `compose.dev.yaml` 绑定本机 `3307`，使用 `xunwu-dev` 项目的独立数据卷。
- 按文档启动后，FastAPI 和 Java 健康检查通过，Flyway 在开发空库成功应用 `V1`。Vite 在 `5174` 提供开发客户端。通过前端代理完成「我想买电脑 → 笔记本 → 5,000 元以内」，返回 Note 14 样本。

### 2026-11-19 · 文件用途标注

- 为源码、配置和文档补充中文页首说明，方便打开文件时识别用途。严格 JSON、生成的锁文件、PNG 和已应用迁移按本页的文件用途索引查阅或使用格式支持的说明字段。
- 逐一核对 51 个文件和索引内 6 个文件的校验值。Web 构建、Java 打包、两份 OpenAPI 校验及 `docker compose up --build --wait` 均通过，5 条 Playwright 测试全部通过。

### 2026-11-19 · 第一档期样本联调

- **需求与原因** 建立前端、业务端和推理端可以并行使用的联调基线，并准备首轮平台接入的核验样本。
- **改动与关键决定** 通过 Docker Compose 启动 Vue、Spring Boot、FastAPI 和 MySQL。Flyway 管理表结构，Java 在事务内保存当前对话状态和轮次。样本按可用报价的总价排序。FastAPI 通过固定规则提取条件和引用证据，Java 负责校验和降级。
- **验证步骤与实测结果** 从只含交付文件的干净目录启动，四个服务均健康，空库成功应用 Flyway `V1`。同时重启 API 和 MySQL 后，原会话继续接受当前追问的选项。Java 打包、Web 构建、两份 OpenAPI 检查和 11 个契约样例均通过，Playwright 的 5 条测试全部通过。
- **降级实测** 暂停 Python 后，需求提取和理由调用均在约 1 秒触发超时，手动点选可走完购物链路并返回样本事实。使用桩服务验证畸形响应、相互矛盾的候选条件和无依据理由均触发回退。单平台和全平台失败分别返回剩余样本和检索失败提示。
- **待验证项** 三个平台的授权申请和真实字段调用需要业务开发使用项目账号完成，新人走查参与人待确认。真实商品报价、正式排序、账号收藏和链接刷新按后续档期推进。
- **相关文档** [Web OpenAPI](contracts/web.openapi.yaml)、[推理 OpenAPI](contracts/inference.openapi.yaml)、[平台验证矩阵](PLATFORM-VALIDATION.md)。

### 2026-11-19 · 原型上手基线

- 为一期开发补充预览步骤、开发记录模板和阶段交接要求。
- `node --check app.js` 通过。本地静态服务请求首页、脚本、样式和标志资源均返回 HTTP 200。
- 浏览器点选、收藏和重新查看报价可按本页步骤继续手动走查。
