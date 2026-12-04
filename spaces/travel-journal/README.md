# 旅行手帐 / Travel Journal

把多个旅程、每日行程、照片手帐与行李清单收进自己的旅行笔记。

Keep trips, day-by-day plans, photo memories and a packing checklist in your own travel notebook.

## 功能 / Features

- 新建、搜索、筛选、编辑、删除多个旅程，左右滑动浏览卡片；预置封面随应用打包，可换自己的照片。
- 纯图标底部导航仅保留旅程、手帐。手帐支持直接阅读、写入、编辑、删除、全文搜索和按旅程筛选。
- 新建手帐时选择所属旅程；旅程内复用同一份记录，行李清单留在具体旅程中。
- 每日安排的新增、编辑、删除、上下排序，记录时间、地点和备注。
- 文字与多照片手帐、编辑与删除；日期修改移除范围外内容前会确认。
- 行李清单新增、勾选与移除。每个旅程最多 366 天。
- 无机酒预订、地图服务、位置权限或外部账号。

Swipeable trips and two icon-only destinations: Trips and Journal. Read, write,
edit, delete, search and filter memories directly in Journal. New memories belong
to a selected trip; the trip view uses the same records. Per-day plans and packing
checklists remain inside each trip. Bundled cover presets work offline. Runtime uploads stay private.
No booking providers, mapping services, location permissions or external accounts.

每个界面右上角的 `EN` / `中文` 按钮切换整套界面语言，选择随数据保存。
用户自己输入的名称、备注和文字保持原样，不做自动翻译。

Use the top-right language button to switch between Simplified Chinese and English.
Navigation, forms, feedback, summaries, dates and number formatting switch together.
Your own text is preserved as entered. The language preference survives reload.

## 本地开发 / Development

```sh
npm ci
npm run dev -- --port 4182
npm test
npm run build
```

Vite builds a complete static `dist/` using relative asset URLs. React, icons,
fonts and app-owned media are bundled. No external business API or account is needed.
CI uses the same locked install and build as local development.

## 保存 / Persistence

On Host, use the injected `window.goBotSpace` data API, in the `travel-journal` JSON namespace.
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
