# 羽毛球赛程日历

[![Calendar validation](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml/badge.svg?event=pull_request)](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml)
[![Node.js 22.x](https://img.shields.io/badge/Node.js-22.x-43853d)](package.json)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

一个基于 Next.js 15 的羽毛球赛事日历生成器，支持 13 种语言、城市本地化、自定义筛选、日历导出和 PWA 功能。

[查看赛程](https://badminton-calendar.com/zh) · [English](README.md)

![Badminton Calendar](_public/badminton/android-chrome-192x192.png)

## 项目概述

本项目旨在为羽毛球爱好者提供一个便捷的赛程管理工具，用户可以：

- 按列表或全年日历浏览 2025–2027 年世界羽联（BWF）赛程
- 根据个人偏好生成自定义日历文件
- 支持多种导出格式（ICS、WebCal、Google 日历）
- 在移动设备上安装为 PWA 应用
- 自动时区检测和提醒设置

## 项目架构

赛程存储在仓库的 `_db/badminton/{year}.json`。`config.json` 列出可浏览年份及滚动订阅的赛季（目前为 2026 和 2027 年）。首页优先显示当前年份，缺少当年赛程时使用 `calendarOutputYear`。

| 入口 | 数据如何到达用户 |
| --- | --- |
| 首页、年份页、单站赛事页、Super 1000 专题页、指南页 | Next.js 服务端按 13 语种静态生成页面（单站页构建期预渲染当前输出赛季，历史赛季按需生成并永久缓存），浏览器处理筛选、日历视图切换与用户偏好。 |
| 日历订阅 `/api/badminton-calendar` | Vercel 按 URL 中的赛事、轮次、13 语种和提醒参数实时生成 ICS（含本地化赛事名与举办城市）。 |
| 社交分享卡 `/api/share/[locale]/[card]` 与 `/llms*.txt` | 构建期静态生成 `2400×1260` 高清多语种 OG 分享图与 AI 检索 Markdown 文档，由 CDN 直接分发。 |

GitHub 管理代码和赛程数据。GitHub Actions 在 PR 中校验数据、运行测试和生产构建。Vercel 部署 Next.js 网站和动态 ICS API。

## 特性

- 🗓️ **动态日历生成** - 根据用户偏好生成自定义 ICS 日历文件
- 🌍 **多语言支持** - 支持 13 种语言（英/简中/繁中/印尼/日/韩/马来/泰/印地/丹麦/德/西/法），涵盖赛事名、49 个举办城市、日期格式、ICS 日历与 OG 分享图本地化
- 🎯 **灵活筛选** - 按赛事类型（公开赛/锦标赛/总决赛/奥运会/亚运会）、级别（1000/750/500/300/100）、阶段（小组赛/半决赛/决赛）筛选比赛
- ⏰ **时区支持** - 自动检测用户时区，支持手动切换 24 小时制/12 小时制
- 🔔 **赛前提醒** - 有开赛时间的比赛可提前 30/60/90/120 分钟提醒。仅公布日期的比赛导出为全天事件
- 🌓 **深色模式** - 支持浅色/深色主题切换
- 📱 **PWA 支持** - 可安装为桌面/移动应用，支持离线访问
- 📊 **订阅更新** - 日历客户端刷新 WebCal 订阅时会获取仓库已发布的赛程变更
- 📱 **移动端优化** - 响应式设计，适配各种屏幕尺寸

## 技术栈

### 核心框架

- **框架**: Next.js 15 (App Router) - React 19
- **语言**: TypeScript (strict mode)
- **样式**: Tailwind CSS 4.x + PostCSS
- **包管理**: npm

### 前端技术

- **国际化**: next-intl（单一语言源 `src/config/locales.json`）
- **日期处理**: 原生 `Intl.DateTimeFormat` + dayjs（utc / timezone 插件）
- **状态管理**: React Context API (UserContext)
- **字体**: League Spartan (Google Fonts)
- **PWA**: @ducanh2912/next-pwa

### 后端与 API

- **路由**: Next.js App Router (Server Components)
- **日历生成**: ics (iCalendar format)
- **分析**: Plausible Analytics (next-plausible)
- **SEO / GEO**: Next.js Metadata API、多语种 `hreflang` sitemap、JSON-LD、`/llms.txt` 与 `2400×1260` 静态 OG 分享图

### 测试

- **测试框架**: Vitest + Testing Library
- **测试环境**: jsdom

## 安装

开发环境使用 Node.js 22.x 和 npm。

```bash
# 克隆仓库
git clone https://github.com/Chena2003/badminton-calendar.git
cd badminton-calendar

# 安装依赖
npm ci
```

Next.js 在开发和构建时从 `_db/badminton/config.json` 读取站点和年份，并复制公共资源。

## 开发

```bash
npm run dev        # 启动开发服务器
npm run build      # 构建生产版本
npm start          # 启动生产服务器
npm test           # 运行测试
npm run test:watch # 监听模式运行测试
```

访问 [http://localhost:3000](http://localhost:3000) 查看应用。

仅需本机访问时，运行 `npm run dev -- --hostname localhost`。绑定到 `127.0.0.1` 时，Next.js 会把中间件使用的主机名规范化为 `localhost`，可能导致多语言页面循环重写。

## 日历 API

生成自定义日历：

```
GET /api/badminton-calendar?o=1&lc=1000&c=1&f=1&sg=1&ss=1&sf=1&a=60&lang=zh
```

**查询参数**:

| 参数 | 说明 | 值 |
|------|------|-----|
| `o` | 包含公开赛 | `1` / `0` |
| `lc` | 最低级别 | `1000` / `750` / `500` / `300` / `100` / `all` |
| `c` | 包含锦标赛 | `1` / `0` |
| `f` | 包含总决赛 | `1` / `0` |
| `y` | 包含奥运会 | `1` / `0` |
| `g` | 包含亚运会 | `1` / `0` |
| `m` | 仅重点赛事 | `1` / `0` |
| `sg` | 包含小组赛 | `1` / `0` |
| `ss` | 包含半决赛 | `1` / `0` |
| `sf` | 包含决赛 | `1` / `0` |
| `su` | 包含轮次待公布的比赛日 | `1`（默认）/ `0` |
| `year` | 固定赛季，省略时使用滚动订阅 | `2025` / `2026` / `2027` |
| `a` | 有开赛时间的比赛提前提醒分钟数 | 0–10080 的整数，`0` 关闭提醒 |
| `lang` | 语言（13 种） | `en` / `zh` / `zh-HK` / `id` / `ja` / `ko` / `ms` / `th` / `hi` / `da` / `de` / `es` / `fr` |

## 添加赛事数据

2027 年赛程从 [BWF 赛历快照](_db/badminton/sources/bwf-calendar-2027.json) 生成。更新快照并补齐全部 13 个语言包（`locales/*/localization.json` 中的 `All.races` 与 `All.locations`）后，运行以下命令。数据格式和来源见 [2027 赛季说明](docs/2027-upgrade.md)。

```bash
npm run data:2027
npm run validate:2027
npm test
```

已发布赛事的 slug 和比赛日键应保持稳定，日历客户端使用 `{year}-{slug}-{dayKey}` 识别事件。

## 主题定制

主题通过 CSS 变量定义在 `src/app/[locale]/globals.css`：

```css
:root {
  --bg-color: #f5f5f5;
  --text-color: #1a1a1a;
  --card-bg: #ffffff;
  /* ... */
}

.dark {
  --bg-color: #000000;
  --text-color: #ffffff;
  --card-bg: #151515;
  /* ... */
}
```

## 贡献

欢迎贡献！请随时提交 Pull Request。

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 开启 Pull Request

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 致谢

- 赛事数据来源：[世界羽联 (BWF)](https://bwfbadminton.com/)
- 作者：[Chena](https://github.com/Chena2003)
