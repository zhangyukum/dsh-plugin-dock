## Add plugin: dsh-plugin-dock

**Repo:** https://github.com/zhangyukum/dsh-plugin-dock
**Release:** https://github.com/zhangyukum/dsh-plugin-dock/releases/tag/v1.0.1
**Category:** workflow

### 简介
**右侧面板整理框·常用插件快捷入口**：在右侧会话面板「环境」下方新增同宽对齐的「整理框」分区，把常用插件快捷方式、开篇必读 5 个黄色小框与本对话任务栏整合在一起；常用插件紧凑标签行 + 常驻「管理/搜索」按钮；点击快捷方式向当前对话发送可编辑触发语。

### v1.0.1 兼容性
- 客户端模块 id 改为作用域包名 `@zhangyukum/dsh-plugin-dock`；依赖声明 `inject` 增加 `webServer`，与面板路由所用宿主服务对齐（DSH 0.4.0-rc.1）。无行为/配置变更。

### 功能（v1.0.1）
- 右侧会话面板分区（`conversation.session.panel.section`，id `plugin-dock`，order 5，label `整理框`）：位于「环境」下方、「上下文」上方，同宽上下对齐；不再占用输入框下方 `composer.dock` 空间
- 开篇必读整合：检测到 `dsh-opening-brief` 时自动嵌入其 5 个黄色小框（开篇必读 / 本对话专属挂机提示卡 / 全局底座（所有对话） / 增补要求 / 绑定/解绑），点击才展开对应内容；开篇必读独立行与整理框内重复的「开篇必读」快捷方式自动隐藏
- 本对话任务整合：检测到 `dsh-taskbar-reminder` 时自动把任务列表（未完成/模式/标红/已完成/新增框）嵌入整理框分区，底部重复任务栏自动隐藏
- 常用插件紧凑换行标签行 + 常驻「管理」「搜索」按钮；搜索按名称/标题/描述找已安装插件点击添加；管理面板支持 ✎ 编辑触发语、↑↓ 调序、✕ 移出、已下载插件列表拖入/右键/点添加；框内任意位置右键还有菜单
- 点击快捷方式向当前对话发送该插件的可编辑触发语；`plugin_dock` 工具（list|add|remove|move|update）；宿主 API `/dsh-plugin-dock/api`；配置 `~/.dsh/plugin-dock/config.json`；纯本地无网络无账号无密钥

### 验证
- `node --check index.js`、`client.js` rc=0；`node smoke_test.mjs` 18 PASS / 0 FAIL
- DSH 0.4.0-rc.1（Windows）真实界面：右侧会话面板显示「环境 → 整理框 → 上下文」同宽对齐；点右侧黄色「开篇必读」展开只读面板正常；点「管理」展开已固定 4 项管理面板（✎↑↓✕）再点收起
- 隐私扫描仅公开作者署名；`npm pack` 12 文件 21,917B，SHA256 `2776EDE732D21433B8540F52FE0CE1E07657A2654D7FB0676AD666DA083C1D84`

### 兼容
DSH `>=0.4.0-rc.1 <0.5.0-0`，Node ≥18；MIT License。
