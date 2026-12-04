# 习惯打卡 / Habit Tracker

为习惯安排重复日期，完成每日打卡，在日历中补签，查看连续天数和完成率。

Build a simple routine with recurring habits, daily check-ins, calendar backfill and completion statistics.

## 功能 / Features

- 选择模板或新建习惯，自定义名称、图标、时间、开始日期及重复星期。
- 每日打卡、撤销、过去日期补签；未来日期不可提前完成。
- 月历、近 7 天完成率、当前连续完成天数；休息日不打断连续计数。
- 时间仅排序，不发送系统通知。编辑重复日会按当前安排重新计算统计。

Create/edit/delete habits, customize weekdays and optional times, check in, undo and
backfill, browse a calendar and track scheduled completion rates and streaks.
No notifications, device permissions or Agent scheduling.

每个界面右上角的 `EN` / `中文` 按钮切换整套界面语言，选择随数据保存。
用户自己输入的名称、备注和文字保持原样，不做自动翻译。

Use the top-right language button to switch between Simplified Chinese and English.
Navigation, forms, feedback, summaries, dates and number formatting switch together.
Your own text is preserved as entered. The language preference survives reload.

## 本地开发 / Development

```sh
npm ci
npm run dev -- --port 4181
npm test
npm run build
```

Vite builds a complete static `dist/` using relative asset URLs. React, icons,
fonts and app-owned media are bundled. No external business API or account is needed.
CI uses the same locked install and build as local development.

## 保存 / Persistence

On Host, use the injected `window.goBotSpace` data API, in the `habit-tracker` JSON namespace.
Other top-level JSON fields are preserved. Writes are debounced and serialized;
changes made during a write are saved in the next pass. Save failures keep the
working state and show Retry. An initial read failure never writes defaults over
existing data. Do not close an application while it still says Saving.

Standalone browser preview uses a private localStorage key. Browser storage is
never accessed in the Host sandbox. Installed instances receive fresh, independent
private data; screenshot fixtures and personal content are not bundled.

The application does not invoke Agents, conversations, plugins or other Spaces.
Space JSON storage and the existing upload API are its only Host integration.

See [DESIGN.md](DESIGN.md) and [SOURCE.md](SOURCE.md).
