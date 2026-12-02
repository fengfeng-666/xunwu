<!-- 介绍寻物项目，说明仓库结构、三种运行方式和文档入口。 -->
# 寻物 · AI 购物助手

用户说出想买什么，助手通过点选确认条件，跨淘宝、京东、拼多多给出最多三件合格商品。

目前是用样本数据跑通的联调骨架，尚未接入模型和真实平台。需求、技术方案、整改项和档期见[需求与开发文档](REQUIREMENTS-AND-PLAN.md)。

## 仓库结构

| 路径 | 内容 |
| --- | --- |
| `web/` | Vue 3 前端 |
| `api/` | Spring Boot 业务服务 |
| `inference/` | FastAPI 推理服务 |
| `contracts/` | Web 与推理接口的 OpenAPI 契约 |
| `index.html`、`app.js`、`styles.css`、`assets/` | 静态原型，也是线上备案演示站的内容。`styles.css` 和 `assets/` 同时被 `web/` 引用 |
| `deploy/` | 备案演示站的镜像构建和服务器更新脚本 |

## 运行

文档里的命令是 bash 写法，Windows 下请在 WSL 或 Git Bash 中执行。

| 方式 | 命令 | 地址 |
| --- | --- | --- |
| 整套联调环境 | `docker compose up --build --wait` | `http://127.0.0.1:5173` |
| 日常本机开发 | 见[日常本机开发](DEVELOPMENT.md#日常本机开发) | `http://127.0.0.1:5174` |
| 静态原型 | `python3 -m http.server 8765 --bind 127.0.0.1` | `http://127.0.0.1:8765` |

验证步骤和备案演示站的发布流程见[开发与交接指南](DEVELOPMENT.md)。

所有商品、报价、销量、评价和链接都是演示数据。耳机商品图来自 Sony、Edifier 和 soundcore 的品牌素材。
