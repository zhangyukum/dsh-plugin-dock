// dsh-plugin-dock — 底部整理框 · 常用插件快捷入口（Client 端）
window.__ModuleLoader__.load({
  id: '@zhangyukum/dsh-plugin-dock',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    function apiUrl() {
      try {
        const u = new URL('dsh-plugin-dock/api', document.baseURI)
        return u.pathname + u.search
      } catch { return '/dsh-plugin-dock/api' }
    }
    async function apiGet() {
      const r = await fetch(apiUrl(), { cache: 'no-store', credentials: 'same-origin' })
      const j = await r.json().catch(() => ({}))
      if (!r.ok && !j.error) throw new Error('HTTP ' + r.status)
      return j
    }
    async function apiPost(body) {
      const r = await fetch(apiUrl(), { method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok && !j.error) throw new Error('HTTP ' + r.status)
      return j
    }
    async function promptSession(ctx, sessionId, text) {
      const sessions = ctx && ctx.get ? ctx.get('sessions') : null
      if (!sessions || typeof sessions.retain !== 'function') return { ok: false, error: 'sessions 服务不可用' }
      let ref = null
      try {
        ref = sessions.retain(sessionId, { source: 'controllerOperation' })
        const binding = await ref.ready
        const res = await binding.session.prompt([{ type: 'text', text }], 'queue')
        return res && res.ok ? { ok: true } : { ok: false, error: (res && res.error && res.error.message) || '宿主未确认' }
      } catch (e) { return { ok: false, error: String(e && e.message || e) } }
      finally { try { if (ref) ref.release() } catch {} }
    }

    const CSS = `
div:has(> div > div > .pd-root){flex-wrap:wrap !important;}
.pd-root{width:100%;flex:0 0 100%;min-width:0;box-sizing:border-box;padding:4px 10px 5px;font-size:12px;line-height:1.45;color:#374151;position:relative;z-index:25;background:#eef0f3;}
.pd-root.pd-dragover .pd-bar{border-color:#f59e0b;background:#fffbeb;}
.pd-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 12px;border:1px solid #dadde2;border-radius:10px;background:#eef0f3;}
.pd-title{font-weight:600;color:#111827;white-space:nowrap;}
.pd-chip{border:1px solid #e5e7eb;background:#ffffff;color:#374151;border-radius:8px;padding:2px 10px;font-size:12px;cursor:pointer;white-space:nowrap;}
.pd-chip:hover{border-color:#f59e0b;color:#b45309;background:#fffbeb;}
.pd-arrow{border:1px solid #f59e0b;background:#fffbeb;color:#b45309;border-radius:8px;padding:1px 9px;font-size:11px;cursor:pointer;margin-left:auto;}
.pd-iconbtn{border:1px solid #e5e7eb;background:#ffffff;color:#374151;border-radius:8px;padding:1px 9px;font-size:12px;cursor:pointer;}
.pd-iconbtn:hover{border-color:#f59e0b;color:#b45309;background:#fffbeb;}
.pd-empty{font-size:11px;color:#6b7280;}
.pd-msg{font-size:11px;color:#b45309;margin-left:6px;}
.pd-menu{position:absolute;left:14px;top:44px;z-index:60;display:flex;flex-direction:column;min-width:180px;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;padding:5px;box-shadow:0 8px 24px rgba(15,23,42,.12);}
.pd-menuitem{border:none;background:transparent;color:#111827;text-align:left;font-size:12px;padding:5px 9px;border-radius:7px;cursor:pointer;}
.pd-menuitem:hover{background:#fef3c7;color:#92400e;}
.pd-search{margin-top:6px;border:1px solid #e5e7eb;border-radius:10px;padding:6px 10px;background:#ffffff;color:#111827;}
.pd-search-row{display:flex;align-items:center;gap:6px;}
.pd-input{flex:1;min-width:80px;background:#ffffff;color:#111827;border:1px solid #d1d5db;border-radius:7px;padding:3px 8px;font-size:12px;box-sizing:border-box;}
.pd-results{display:flex;flex-direction:column;gap:2px;margin-top:5px;max-height:180px;overflow:auto;}
.pd-result{border:none;background:transparent;color:#111827;text-align:left;font-size:12px;padding:4px 5px;border-radius:6px;cursor:pointer;}
.pd-result:hover{background:#fef3c7;}
.pd-panel{margin-top:6px;border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px 10px;background:#ffffff;color:#111827;max-height:50vh;overflow:auto;box-shadow:0 1px 3px rgba(15,23,42,.06);}
.pd-sec-title{font-size:11px;color:#111827;margin:4px 0;font-weight:600;}
.pd-item{border-bottom:1px solid #f1f5f9;padding:3px 0;}
.pd-itemrow{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.pd-itemname{border:none;background:transparent;color:#111827;font-size:12px;cursor:pointer;padding:1px 2px;border-radius:5px;text-align:left;}
.pd-itemname:hover{color:#b45309;text-decoration:underline;}
.pd-editrow{display:flex;align-items:center;gap:5px;}
.pd-dim{font-size:10px;color:#6b7280;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:42%;}
.pd-spacer{flex:1;}
.pd-btn{border:1px solid #d1d5db;background:#ffffff;color:#374151;border-radius:6px;padding:0 7px;font-size:11px;cursor:pointer;line-height:1.6;}
.pd-btn:hover{border-color:#f59e0b;color:#b45309;}
.pd-btn.primary{border-color:#f59e0b;color:#b45309;background:#fffbeb;}
.pd-list{display:flex;flex-direction:column;gap:1px;margin-top:4px;max-height:200px;overflow:auto;border-top:1px solid #f1f5f9;padding-top:4px;}
.pd-inst{display:flex;align-items:center;gap:5px;padding:2px 4px;border-radius:6px;cursor:grab;}
.pd-inst:hover{background:#f9fafb;}
.pd-inst.added{opacity:.75;}
.pd-inst-title{font-size:12px;color:#111827;}
.pd-tag{font-size:10px;color:#16a34a;}
.pd-side{width:100%;flex:none;padding:0;background:transparent;}
.pd-side .pd-bar{flex-direction:column;align-items:stretch;gap:8px;padding:0;border:none;background:transparent;box-shadow:none;border-radius:0;}
.pd-side .pd-title{font-size:12px;font-weight:600;color:#111827;}
.pd-side .pd-title{display:none;}
.pd-side-label{font-size:11px;font-weight:600;color:#6b7280;border-top:1px solid #eef0f3;padding-top:8px;margin-top:4px;}
.pd-side-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
.pd-side-chips .pd-chip{padding:2px 9px;font-size:11px;}
.pd-side .pd-arrow{margin-left:0;align-self:flex-start;}
.pd-side .pd-search{width:100%;box-sizing:border-box;}
.pd-side .pd-panel{width:100%;box-sizing:border-box;}
.pd-side .pd-side-tb{margin-top:8px;padding-top:8px;border-top:1px solid #e5e7eb;}
`

    function PluginDock(props) {
      const ctx = props._ctx
      const sessionId = props.sessionId
      const mode = props.mode || 'dock'
      const [data, setData] = useState({ items: [], installed: [] })
      const [open, setOpen] = useState(false)
      const [searchOpen, setSearchOpen] = useState(false)
      const [q, setQ] = useState('')
      const [panelQ, setPanelQ] = useState('')
      const [menu, setMenu] = useState(false)
      const [msg, setMsg] = useState('')
      const [busy, setBusy] = useState(false)
      const [editName, setEditName] = useState('')
      const [editPrompt, setEditPrompt] = useState('')
      const [dragOver, setDragOver] = useState(false)
      const [obReady, setObReady] = useState(() => (typeof window !== 'undefined' && !!(window.__dshOpeningBrief && window.__dshOpeningBrief.Component)))
      const [tbReady, setTbReady] = useState(() => (typeof window !== 'undefined' && !!(window.__dshTaskbarReminder && window.__dshTaskbarReminder.Component)))
      const alive = useRef(true)
      const msgTimer = useRef(null)
      const flash = useCallback((s) => {
        setMsg(s)
        clearTimeout(msgTimer.current)
        msgTimer.current = setTimeout(() => { if (alive.current) setMsg('') }, 4500)
      }, [])
      const load = useCallback(async () => {
        try { const r = await apiGet(); if (alive.current && r && r.ok) setData({ items: r.items || [], installed: r.installed || [] }); else if (alive.current) flash((r && r.error) || '读取失败') }
        catch (e) { if (alive.current) flash('整理框连接失败: ' + (e.message || e)) }
      }, [flash])
      useEffect(() => {
        alive.current = true
        load()
        const tm = setInterval(() => { if (alive.current) load() }, 4000)
        return () => { alive.current = false; clearInterval(tm); clearTimeout(msgTimer.current) }
      }, [load])
      useEffect(() => {
        const onOb = () => setObReady(typeof window !== 'undefined' && !!(window.__dshOpeningBrief && window.__dshOpeningBrief.Component))
        window.addEventListener('dsh-opening-brief-ready', onOb)
        return () => window.removeEventListener('dsh-opening-brief-ready', onOb)
      }, [])
      useEffect(() => {
        const onTb = () => setTbReady(typeof window !== 'undefined' && !!(window.__dshTaskbarReminder && window.__dshTaskbarReminder.Component))
        window.addEventListener('dsh-taskbar-reminder-ready', onTb)
        return () => window.removeEventListener('dsh-taskbar-reminder-ready', onTb)
      }, [])
      const post = useCallback(async (body, okMsg) => {
        setBusy(true)
        try {
          const r = await apiPost(body)
          if (!alive.current) return
          if (!r || !r.ok) { flash((r && r.error) || '操作失败'); return }
          if (r.state) setData({ items: r.state.items || [], installed: r.state.installed || [] })
          if (okMsg) flash(okMsg)
        } catch (e) { if (alive.current) flash('操作失败: ' + (e.message || e)) }
        finally { if (alive.current) setBusy(false) }
      }, [flash])
      const addName = useCallback((name) => post({ action: 'add', name }, `已添加到整理框：${name}`), [post])

      const trigger = async (it) => {
        if (!sessionId) { flash('缺少当前对话，无法发送'); return }
        const text = String(it.prompt || '').trim() || `请使用插件「${it.title || it.name}」`
        const r = await promptSession(ctx, sessionId, text)
        flash(r.ok ? `已发送触发指令：${it.label}` : '发送失败：' + r.error)
      }

      const items = data.items || []
      const installed = data.installed || []
      const obActive = !!(obReady && typeof window !== 'undefined' && window.__dshOpeningBrief)
      const tbActive = !!(tbReady && typeof window !== 'undefined' && window.__dshTaskbarReminder)
      const TbComp = tbActive ? window.__dshTaskbarReminder.Component : null
      const barItems = obActive ? items.filter((x) => x.name !== 'dsh-opening-brief') : items
      const head3 = barItems.slice(0, 3)
      const extra = barItems.length - 3
      const ql = q.trim().toLowerCase()
      const searchResults = ql ? installed.filter((p) => !items.some((x) => x.name === p.name) && ((p.title + ' ' + p.name + ' ' + p.description).toLowerCase().includes(ql))).slice(0, 8) : []
      const pq = panelQ.trim().toLowerCase()
      const filteredInstalled = pq ? installed.filter((p) => (p.title + ' ' + p.name + ' ' + p.description).toLowerCase().includes(pq)) : installed

      const chipList = mode === 'side' ? barItems : head3
      const chipEls = chipList.length
        ? chipList.map((it) => h('button', { key: it.name, className: 'pd-chip', title: (it.title || it.name) + '（' + it.name + '）\n点击发送触发指令：' + String(it.prompt || '').slice(0, 80), disabled: busy, onClick: () => trigger(it) }, it.label || it.name))
        : [h('span', { key: 'empty', className: 'pd-empty' }, '暂无常用插件，点「管理」添加')]
      const arrowEl = extra > 0
        ? h('button', { className: 'pd-arrow', title: '展开全部固定插件', onClick: () => { const n = !open; setOpen(n); if (n) load() } }, open ? '▴ 收起' : `▾ +${extra}`)
        : (open ? h('button', { className: 'pd-arrow', title: '收起', onClick: () => setOpen(false) }, '▴ 收起') : null)
      const searchBtn = h('button', { className: 'pd-iconbtn', title: '搜索已安装插件并点击添加', onClick: () => { const n = !searchOpen; setSearchOpen(n); if (n) load() } }, '搜索')
      const manageBtn = h('button', { className: 'pd-btn', title: '展开/收起管理整理框（编辑触发语、排序、移除）', onClick: () => { const n = !open; setOpen(n); if (n) load() } }, open ? '收起管理' : '管理')
      const bar = h('div', { className: 'pd-bar', onContextMenu: (e) => { e.preventDefault(); setMenu(true) }, title: '常用插件快捷入口（右键添加 / 搜索 / 管理）' },
        h('span', { className: 'pd-title' }, '整理框'),
        mode === 'side' && obActive ? h('div', { className: 'pd-side-label' }, '开篇必读') : null,
        obActive ? h(window.__dshOpeningBrief.Component, { key: 'ob-embed', sessionId: sessionId, embedded: true }) : null,
        mode === 'side' ? h('div', { className: 'pd-side-label' }, '常用插件') : null,
        mode === 'side' ? h('div', { className: 'pd-side-chips' }, ...chipEls, manageBtn, searchBtn) : [...chipEls, arrowEl, searchBtn],
        msg ? h('span', { className: 'pd-msg' }, msg) : null
      )

      const searchRow = searchOpen ? h('div', { className: 'pd-search' },
        h('div', { className: 'pd-search-row' },
          h('span', null, '搜索'),
          h('input', {
            className: 'pd-input', autoFocus: true, value: q, placeholder: '搜索已安装插件（名称/标题/描述），点击结果添加为快捷方式（Esc 关闭）',
            onChange: (e) => setQ(e.target.value),
            onKeyDown: (e) => { if (e.key === 'Escape') setSearchOpen(false) },
          }),
          h('button', { className: 'pd-btn', onClick: () => { setQ(''); setSearchOpen(false) } }, '关闭')
        ),
        ql ? h('div', { className: 'pd-results' },
          searchResults.length ? searchResults.map((p) => h('button', { key: p.name, className: 'pd-result', title: p.description, onClick: () => addName(p.name) }, `➕ ${p.title}  `, h('span', { className: 'pd-dim' }, p.name)))
            : h('div', { className: 'pd-dim' }, '没有匹配的未添加插件')
        ) : null
      ) : null

      const panel = open ? h('div', { className: 'pd-panel' },
        h('div', { className: 'pd-sec-title' }, `已固定（${items.length}）— 点击名称=发送触发指令；✎ 改触发语；↑↓ 调序；✕ 移除`),
        items.length ? items.map((it, idx) => h('div', { key: it.name, className: 'pd-item' },
          editName === it.name
            ? h('div', { className: 'pd-editrow' },
                h('input', { className: 'pd-input', value: editPrompt, onChange: (e) => setEditPrompt(e.target.value), placeholder: '点击快捷方式时发给当前对话的指令' }),
                h('button', { className: 'pd-btn primary', onClick: () => { post({ action: 'update', name: it.name, prompt: editPrompt }, '已更新触发语：' + it.label); setEditName('') } }, '保存'),
                h('button', { className: 'pd-btn', onClick: () => setEditName('') }, '取消')
              )
            : h('div', { className: 'pd-itemrow' },
                h('button', { className: 'pd-itemname', title: it.prompt, onClick: () => trigger(it) }, `${idx + 1}. ${it.label}`),
                h('span', { className: 'pd-dim' }, it.name),
                h('span', { className: 'pd-spacer' }),
                h('button', { className: 'pd-btn', title: '编辑触发语', onClick: () => { setEditName(it.name); setEditPrompt(it.prompt || '') } }, '✎'),
                h('button', { className: 'pd-btn', title: '上移', onClick: () => post({ action: 'move', name: it.name, dir: 'up' }) }, '↑'),
                h('button', { className: 'pd-btn', title: '下移', onClick: () => post({ action: 'move', name: it.name, dir: 'down' }) }, '↓'),
                h('button', { className: 'pd-btn', title: '移出整理框', onClick: () => post({ action: 'remove', name: it.name }, '已移出：' + it.label) }, '✕')
              )
        )) : h('div', { className: 'pd-dim' }, '还没有固定插件：用🔍、下方已下载插件列表（拖入 / 右键添加）或框内右键菜单添加。'),
        h('div', { className: 'pd-sec-title' }, `已下载插件列表（${installed.length}）— 拖到框内 / 右键添加或移除 / 点“添加”`),
        h('input', { className: 'pd-input', value: panelQ, placeholder: '筛选已下载插件…', onChange: (e) => setPanelQ(e.target.value) }),
        h('div', { className: 'pd-list' },
          filteredInstalled.length ? filteredInstalled.map((p) => {
            const added = items.some((x) => x.name === p.name)
            return h('div', {
              key: p.name, className: 'pd-inst' + (added ? ' added' : ''), draggable: true,
              title: '拖到整理框 / 右键添加或移除',
              onDragStart: (e) => { try { e.dataTransfer.setData('text/plain', p.name); e.dataTransfer.effectAllowed = 'copy' } catch {} },
              onContextMenu: (e) => { e.preventDefault(); e.stopPropagation(); if (added) post({ action: 'remove', name: p.name }, '已移出：' + p.title); else addName(p.name) },
            },
              h('span', { className: 'pd-inst-title' }, p.title),
              h('span', { className: 'pd-dim' }, p.name),
              h('span', { className: 'pd-spacer' }),
              added ? h('span', { className: 'pd-tag' }, '已添加') : h('button', { className: 'pd-btn', onClick: (e) => { e.stopPropagation(); addName(p.name) } }, '添加')
            )
          }) : h('div', { className: 'pd-dim' }, '没有匹配的插件')
        )
      ) : null

      const menuEl = menu ? h('div', { className: 'pd-menu' },
        h('button', { className: 'pd-menuitem', onClick: () => { setMenu(false); setSearchOpen(true) } }, '添加插件快捷方式（搜索）'),
        h('button', { className: 'pd-menuitem', onClick: () => { setMenu(false); setOpen(true); load() } }, '展开管理整理框'),
        h('button', { className: 'pd-menuitem', onClick: () => setMenu(false) }, '关闭菜单')
      ) : null

      if (mode === 'hidden') return null
      return h('div', {
        className: 'pd-root' + (mode === 'side' ? ' pd-side' : '') + (dragOver ? ' pd-dragover' : ''),
        onContextMenu: (e) => { e.preventDefault(); setMenu(true) },
        onDragOver: (e) => { e.preventDefault(); if (!dragOver) setDragOver(true) },
        onDragLeave: () => setDragOver(false),
        onDrop: (e) => {
          e.preventDefault(); setDragOver(false)
          let name = ''
          try { name = e.dataTransfer.getData('text/plain') || '' } catch {}
          if (name && /^[A-Za-z0-9._@/-]+$/.test(name)) addName(name)
        },
      }, h('style', null, CSS), bar, searchRow, panel, menuEl,
        mode === 'side' && TbComp ? h('div', { className: 'pd-side-tb' }, h(TbComp, { key: 'tb-embed', sessionId: sessionId, embedded: true })) : null)
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        try { window.__dshPluginDock = { version: '1.0.1' }; window.__dshPluginDockSide = true; window.dispatchEvent(new Event('dsh-plugin-dock-ready')) } catch (e) {}
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: 'plugin-dock', order: 19, label: '整理框',
        }, (props) => h(PluginDock, Object.assign({}, props, { _ctx: ctx, mode: (typeof window !== 'undefined' && window.__dshPluginDockSide) ? 'hidden' : 'dock' }))))
        ctx.slots.inject('conversation.session.panel.section', () => ctx.slots.register({
          name: 'conversation.session.panel.section', id: 'plugin-dock', order: 5, label: '整理框',
        }, (props) => h(PluginDock, Object.assign({}, props, { _ctx: ctx, mode: 'side' }))))
      },
    }
  },
})
