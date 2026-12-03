# 2027 赛历与跨年升级

## 数据来源与范围

直接读取 BWF 官方资源 CDN 上的《BWF World Tour Calendar 2027-2028》：
https://res.cloudinary.com/badminton/images/v1782784055/wordpress_assets_test/BWF-World-Tour-Calendar-2027-2028/BWF-World-Tour-Calendar-2027-2028.pdf

关联官方公告：
https://bwfworldtour.bwfbadminton.com/news-single/2026/06/30/bwf-world-tour-calendar-2027-2028-announced

读取日期：2026-12-03。提取 PDF 第 1–2 页，合并 Super 1000 重复的第二周行，共 36 项赛事、240 个比赛日。数据不是从 2026 年平移得到。

**这是该 PDF 版本的世界巡回赛及 Super 100 快照，不是完整 BWF 全级别赛历。** 苏迪曼杯、世锦赛、洲际锦标赛及其他级别赛事不在此 PDF 内，本次没有据第三方报道补入。实时赛历和官方公告页面访问受阻，未核实 PDF 发布之后的修订。特别是印尼 Super 100 第二站，本数据保留 PDF 的 2027-12-07 至 2027-12-12；部分第三方列表为 9 月，需再次访问 BWF 实时赛历核实，不能将本快照视为截至读取日的最终赛程。

- `_db/badminton/sources/bwf-world-tour-2027.json`：PDF 行的结构化转录，包含原文名称、城市、页码、ISO 日期以及来源说明；中文名称、城市为本项目展示翻译。
- `_db/badminton/2027.json`：兼容现有应用的赛程文件，每项赛事保留来源。
- `npm run data:2027`：从已核实的快照重新生成 JSON，**不是在线爬取命令**。
- `npm run validate:2027`：检查日期连续性、跨月结束日期、唯一标识、级别、重大赛事标记、三语键和配置一致性。

原 PDF 包含 2028 年，补丁只启用用户要求的 2027 年。

## 不推测比赛细节

所有新赛事都是日期级数据。每个比赛日的轮次标为 unknown，不推测半决赛/决赛，不固定为六天赛制。五站 Super 1000 保留各 11 天。7 项城市 TBC 不沿用上一年城市，也不填虚构的经纬度。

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

## 验证与交付

本次执行环境启动失败，无法本地运行 npm、Vitest 或 Next.js 构建。准备补丁时完成了结构化数据/翻译/日期检查和 JavaScript 语法解析；这些检查不能替代应用测试。

新增 calendar-validation.yml，在 PR 上依次运行：

1. npm ci
2. npm run validate:2027
3. npm test，含 API 滚动年份、固定年份、参数校验、全天事件、未知轮次过滤、UID 和时区回归测试
4. 静态 ICS 生成及跨年内容检查
5. npm run build

没有执行生产部署、Cloudflare 发布或 Firebase 队列写入。合并前检查 CI，并核实官方实时赛历的最新修订；补齐未覆盖的大赛后，再将覆盖范围提示相应更新。
