# dsh-plugin-dock · 右侧面板整理框（常用插件快捷入口）

**把常用插件快捷方式、开篇必读 5 个黄色小框和本对话任务栏整合到右侧会话面板「整理框」分区（位于「环境」下方、「上下文」上方，同宽对齐）：常用插件紧凑标签行，支持搜索添加、管理（改触发语/排序/移除）、右键菜单；点击快捷方式向当前对话发送可编辑的触发指令。**

## 功能

- **右侧面板分区**：注册在 `conversation.session.panel.section`（`id: 'plugin-dock'`，`order: 5`，`label: '整理框'`），渲染在右侧会话面板同一张卡片内、与「环境」「上下文」同宽上下对齐；不再占用底部 `composer.dock` 空间。
- **开篇必读整合**：检测到已安装 `dsh-opening-brief` 时，自动把它的 5 个黄色小框（开篇必读 / 本对话专属挂机提示卡 / 全局底座（所有对话） / 增补要求 / 绑定/解绑）嵌入整理框分区，开篇必读原先的独立行自动隐藏；整理框内重复的「开篇必读」快捷方式自动隐藏。点击黄色小框才展开对应内容（平时收起），改保存下一轮生效。
- **本对话任务栏整合**：检测到已安装 `dsh-taskbar-reminder` 时，自动把「本对话任务」嵌入整理框分区（未完成数、模式、标红/已完成、任务列表与新增框），底部任务栏自动隐藏。
- **常用插件**：紧凑换行标签行 + 常驻「管理」「搜索」按钮。
  - **搜索添加**：点「搜索」→ 输入名称/标题/描述 → 点击结果添加为快捷方式（Esc 关闭）。
  - **管理**：点「管理」展开管理面板 → ✎ 编辑触发语、↑↓ 调序、✕ 移出、已下载插件列表（拖入/右键添加移除/筛选/添加）。
  - **框内右键**：在整理框分区任意位置右键 → 「添加插件快捷方式（搜索）/ 展开管理整理框 / 关闭菜单」。
  - **已下载插件列表**：拖到整理框、右键添加/移除、或点行尾「添加」。
- **点击快捷方式**：向当前对话发送该插件的**触发指令**（可编辑），让 AI 立即使用该插件；默认触发语 = `请使用插件「标题」（bundle名）帮我处理常用操作。插件说明：…`。
- **AI 管理工具**：`plugin_dock`（action=list|add|remove|move|update）。
- **纯本地**：无网络、无账号、无密钥；配置在 `~/.dsh/plugin-dock/config.json`。

## 安装

```bash
dsh plugin --profile <你的profile> add @zhangyukum/dsh-plugin-dock
```
或 DSH 插件页搜索 `@zhangyukum/dsh-plugin-dock`（npm 上 `dsh-plugin-dock` 已被他人占用，故用作用域名）。

## 数据

- `~/.dsh/plugin-dock/config.json`：`{ version:1, items:[{ name, label, prompt, addedAt }] }`（可用插件配置 `dataDir` 覆盖）。
- `profileDir` 默认取 `DSH_PROFILE_DIR` 环境变量或 `~/.dsh/profiles/desktop`（可用插件配置 `profileDir` 覆盖）。

## 自测

```powershell
node --check index.js
node --check client.js
node smoke_test.mjs
```
