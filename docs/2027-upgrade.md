# 2027 赛历与跨年升级

## 数据来源与范围

2026-12-05 读取 [BWF 2027 官方赛历](https://corporate.bwfbadminton.com/events/calendar/2027/remaining)。共收录 48 项赛事、312 个比赛日，涵盖 37 项世界巡回赛及 Super 100、苏迪曼杯、世锦赛和 9 项洲际锦标赛。国际挑战赛、青年组、老将组及残疾人赛事不在覆盖范围内。

按官方赛历更新了澳门公开赛、印尼 Super 100 两站和赛义德·莫迪国际赛的日期，并加入印度 Super 100 第二站。官网个别赛事的报名截止时间与赛期分别显示，日历使用赛事详情标题下的比赛日期。

- `_db/badminton/sources/bwf-calendar-2027.json`：官方赛历快照，包含赛事编号、原文名称、城市、ISO 日期和本地化名称。
- `_db/badminton/2027.json`：兼容现有应用的赛程文件，每项赛事保留来源。
- `npm run data:2027`：从已核实的快照重新生成 JSON，**不是在线爬取命令**。
- `npm run validate:2027`：检查日期连续性、跨月结束日期、唯一标识、级别、重大赛事标记、三语键和配置一致性。

## 不推测比赛细节

所有新赛事都是日期级数据。每个比赛日的轮次标为 unknown，五站 Super 1000 各 11 天，苏迪曼杯及世锦赛各 12 天。官方标记为 TBC 的城市显示为待定。

- 2027 ICS 使用 VALUE=DATE 全天事件，DTEND 为次日（不含）。
- 页面显示日期，不将日期当 UTC 时间进行跨时区换算。
- 未公布开赛时间的赛事不生成开赛前分钟提醒，也不排入定时消息队列。
- 表单默认包含“轮次尚未公布的比赛日”，可以关闭；界面展示数据覆盖范围。
- 中国公开赛城市按来源为成都；美国公开赛为洛杉矶。德国、丹麦、海洛等赛事级别使用该版本的 2027 数据。

## 跨年行为

`_db/badminton/config.json` 是年份配置的唯一来源：

- calendarOutputYear: 2027：首页、SEO、年份选择器的默认年份。
- availableYears: [2025, 2026, 2027]：可访问的年度页。
- subscriptionYears: [2026, 2027]：滚动订阅同时保留这两个赛季。

Next.js 配置把该默认年份注入现有页面；部署环境遗留的 NEXT_PUBLIC_CURRENT_YEAR=2026 不会继续把页面锁在 2026。仍需重新构建并部署应用，修改仓库文件本身不会更新生产站点。

动态订阅示例：

- `/api/badminton-calendar?o=1&lc=all&f=1&c=1&sg=1&ss=1&sf=1`：原 URL 继续可用，返回两年。
- 同一 URL 加 year=2027：仅导出 2027 年。
- 加 su=0：排除轮次未公布的日期。
- lang=zh、lang=zh-HK、lang=en：三种语言。

年度参数必须是四位数字且已列入 availableYears，非法参数返回 400。API 继续使用 year-slug-dayKey，旧年度事件 UID 不变；静态订阅也保留原年度/行索引 UID 规则。2025/2026 原始赛程不修改。

静态生成器修复了当前配置不含 sessionMap / sessions 引发的异常，读取每场赛事自己的 sessionTypes，生成两个赛季。原静态轮次订阅也包含轮次未公布的日期。通知生成器先完整读取数据，再处理队列，涵盖所有订阅年份，但跳过缺少真实时间的 2027 数据。

检测数据变化的工作流匹配所有年份 JSON 和配置。未来年份仍需录入并核实数据，然后修改这三个配置值；不会自动猜测尚未发布的赛程。

## 构建与验证

PR 验证工作流依次检查以下项目：

1. npm ci
2. npm run validate:2027
3. npm test，含 API 滚动年份、固定年份、参数校验、全天事件、未知轮次过滤、UID 和时区回归测试
4. 静态 ICS 生成及跨年内容检查
5. npm run build

Cloudflare Workers Builds 设置的 `WORKERS_CI=1` 会让 `npm run build` 调用 OpenNext，生成 `.open-next/worker.js` 和 `.open-next/assets`。本地可运行 `npm run build:worker` 验证相同产物，再运行 `npx wrangler dev` 在 Workers 运行时检查页面和 ICS API。
