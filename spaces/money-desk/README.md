# 记账工作台 / Money Desk

手动记录收入与支出，筛选月度明细，查看分类占比和每日收支。

Manually track income and expenses, browse monthly records and see category and daily reports.

## 功能 / Features

- 收入 / 支出新增、编辑、删除，整数分保存金额，统一使用人民币 CNY；切换语言不换币种。
- 月份选择、关键词搜索、收入 / 支出与分类筛选。
- 本月收入、支出、结余，分类占比与每日收支图。无银行连接、自动识别或投资建议。

Manual income/expense CRUD in CNY, month/category/type/search filters, monthly totals,
category breakdown and daily charts. No bank connections or external financial services.

每个界面右上角的 `EN` / `中文` 按钮切换整套界面语言，选择随数据保存。
用户自己输入的名称、备注和文字保持原样，不做自动翻译。

Use the top-right language button to switch between Simplified Chinese and English.
Navigation, forms, feedback, summaries, dates and number formatting switch together.
Your own text is preserved as entered. The language preference survives reload.

## 本地开发 / Development

```sh
npm ci
npm run dev -- --port 4180
npm test
npm run build
```

Vite builds a complete static `dist/` using relative asset URLs. React, icons,
fonts and app-owned media are bundled. No external business API or account is needed.
CI uses the same locked install and build as local development.

## 保存 / Persistence

On Host, use the injected `window.goBotSpace` data API, in the `money-desk` JSON namespace.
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
