# 羽毛球赛程日历

[![Calendar validation](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml/badge.svg?event=pull_request)](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml)
[![Node.js 22.x](https://img.shields.io/badge/Node.js-22.x-43853d)](package.json)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

一个基于 Next.js 15 的羽毛球赛事日历生成器，支持多语言、自定义筛选、日历导出和 PWA 功能。

[查看赛程](https://badmintoncalendar.vercel.app/zh) · [English](README.md)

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
| 首页、年份页、时区页 | Next.js 服务端读取赛季数据，共用赛程表。浏览器处理赛事展开、显示格式和用户偏好。 |
| 新订阅 `/api/badminton-calendar` | Vercel 按 URL 中的赛事、轮次、语言和提醒参数生成 ICS。 |
| 旧订阅 `/download/*.ics`、`/download/zh/*.ics` | Vercel 将旧地址内部改写到动态日历 API，按原规则返回事件 UID、提醒和缓存校验信息。 |
| 旧 `files-badminton` Worker 域名 | 转发到 Vercel 的对应订阅地址，并传递条件请求，日历客户端可继续用原地址刷新。 |

GitHub Actions 校验数据、测试和生产构建。Vercel 部署网站和日历 API。项目在 Cloudflare 上只保留旧域名的订阅转发 Worker。

## 特性

- 🗓️ **动态日历生成** - 根据用户偏好生成自定义 ICS 日历文件
- 🌍 **多语言支持** - 支持简体中文、繁体中文（香港）、英语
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

- **国际化**: next-intl
- **日期处理**: dayjs + utc + timezone 插件
- **状态管理**: React Context API (UserContext)
- **字体**: League Spartan (Google Fonts)
- **PWA**: @ducanh2912/next-pwa

### 后端与 API

- **路由**: Next.js App Router (Server Components)
- **日历生成**: ics (iCalendar format)
- **分析**: Plausible Analytics (next-plausible)
- **SEO**: Next.js Metadata API、sitemap 和 robots.txt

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
| `lang` | 语言 | `zh` / `zh-HK` / `en` |

## 添加赛事数据

2027 年赛程从 [BWF 赛历快照](_db/badminton/sources/bwf-calendar-2027.json) 生成。更新快照和三种语言的翻译后，运行以下命令。数据格式和来源见 [2027 赛季说明](docs/2027-upgrade.md)。

```bash
npm run data:2027
npm run validate:2027
npm test
```

编辑其他赛季的 `_db/badminton/YYYY.json` 时保留已有赛事的顺序，旧版 ICS 订阅使用数组位置标识事件。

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
