# Changelog

## 1.0.1 — 2027-01-02

- 兼容性：客户端模块 id 改为作用域包名 `@zhangyukum/dsh-plugin-dock`；插件依赖声明 `inject` 增加 `webServer`，与面板路由使用的宿主服务对齐（DSH 0.4.0-rc.1）。无行为/配置变更。

## 1.0.0 — 2026-12-29

- First release.
- Bottom organizer bar (`conversation.input.dock`): shows up to 3 pinned plugin shortcuts; when more than 3, a right-side `▾ +N` arrow expands the full panel.
- Add shortcuts in three ways: (1) right-click inside the bar → menu → add via search; (2) the 🔍 magnifier search box inside the bar; (3) the installed-plugins list inside the expanded panel — drag into the bar, right-click to add/remove, or click 添加.
- Click a shortcut to send that plugin's editable trigger prompt to the current conversation (via `sessions.retain(...).session.prompt`), so the AI immediately uses that plugin.
- Edit trigger prompt, move up/down, remove from the expanded panel.
- Host API `/dsh-plugin-dock/api` (GET state / POST add·remove·move·update) + tool `plugin_dock`; data stored at `~/.dsh/plugin-dock/config.json`.
- Local only: no network, no account, no credentials.
