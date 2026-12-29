// dsh-plugin-dock —— 底部整理框 · 常用插件快捷入口（DeepSeek Harness 插件）
// 底部一条默认收起的整理框：最多缩略显示 3 个常用插件快捷方式，超出点最右侧向下箭头展开；
// 添加方式：①框内右键菜单 ②框内🔍放大器搜索点击 ③已下载插件列表拖入/右键添加；点击快捷方式向当前对话发送该插件的触发指令（可编辑）。
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

export const name = 'dsh-plugin-dock'
export const inject = ['tools']

function nowIso() { return new Date().toISOString() }
function shortLabel(title, fallback) {
  const raw = String(title || '').trim()
  const seg = raw.split(/[·｜|—]/)[0].trim() || raw
  if (!seg) return String(fallback || '插件')
  const ascii = /^[\x20-\x7e]+$/.test(seg)
  const max = ascii ? 22 : 10
  return seg.length > max ? seg.slice(0, max - 1) + '…' : seg
}

export function apply(ctx, config = {}) {
  const dataDir = (config && config.dataDir) ? String(config.dataDir) : join(homedir(), '.dsh', 'plugin-dock')
  try { mkdirSync(dataDir, { recursive: true }) } catch {}
  const cfgPath = join(dataDir, 'config.json')
  const logFile = join(dataDir, '_plugin_heartbeat.log')
  const beat = (m) => { try { appendFileSync(logFile, `${nowIso()} ${m}\n`, 'utf8') } catch {} }

  function resolveProfileDir() {
    if (config && config.profileDir) return String(config.profileDir)
    if (process.env.DSH_PROFILE_DIR) return process.env.DSH_PROFILE_DIR
    const root = join(homedir(), '.dsh', 'profiles')
    try {
      const dirs = readdirSync(root).filter((n) => { try { return existsSync(join(root, n, 'package.json')) } catch { return false } })
      if (dirs.includes('desktop')) return join(root, 'desktop')
      if (dirs.length) return join(root, dirs[0])
    } catch {}
    return join(homedir(), '.dsh', 'profiles', 'desktop')
  }
  const profileDir = resolveProfileDir()
  beat(`APPLY dataDir=${dataDir} profileDir=${profileDir}`)

  function readJson(p) { try { return JSON.parse(readFileSync(p, 'utf8')) } catch { return null } }

  function readCfg() {
    const j = readJson(cfgPath) || {}
    const items = Array.isArray(j.items) ? j.items.filter((x) => x && typeof x.name === 'string' && x.name) : []
    return { version: 1, items }
  }
  function writeCfg(c) {
    try { writeFileSync(cfgPath, JSON.stringify({ version: 1, items: c.items || [] }, null, 2) + '\n', 'utf8') } catch (e) { beat('FAIL writeCfg ' + String(e && e.message || e)) }
  }
  if (!existsSync(cfgPath)) writeCfg(readCfg())

  // 读取 profile 已安装插件：dsh.profile.bundles → profile/node_modules/<name>/package.json + locale 标题
  function listInstalled() {
    const prof = readJson(join(profileDir, 'package.json')) || {}
    const bundles = (prof.dsh && prof.dsh.profile && Array.isArray(prof.dsh.profile.bundles)) ? prof.dsh.profile.bundles : []
    const deps = (prof.dependencies && typeof prof.dependencies === 'object') ? Object.keys(prof.dependencies) : []
    const names = [...new Set([...bundles.filter((x) => typeof x === 'string' && x), ...deps])]
    const seen = new Set(); const out = []
    for (const pname of names) {
      if (seen.has(pname)) continue
      const dir = join(profileDir, 'node_modules', pname)
      const pkg = readJson(join(dir, 'package.json'))
      if (!pkg) continue
      seen.add(pname)
      let title = ''
      for (const lc of ['zh', 'zh-CN', 'en']) {
        const loc = readJson(join(dir, 'locale', lc + '.json'))
        if (loc && loc.meta && loc.meta.title) { title = String(loc.meta.title); break }
      }
      const desc = String(pkg.description || '').replace(/\s+/g, ' ').trim()
      out.push({ name: pname, title: title || pname, version: String(pkg.version || ''), description: desc.slice(0, 140) })
    }
    out.sort((a, b) => a.name.localeCompare(b.name))
    return out
  }

  function defaultPrompt(inst) {
    const desc = inst.description ? inst.description.slice(0, 80) : ''
    return `请使用插件「${inst.title}」（${inst.name}）帮我处理常用操作。${desc ? '插件说明：' + desc : ''}`
  }
  function enrich(items, installed) {
    const map = new Map(installed.map((p) => [p.name, p]))
    return items.map((it) => {
      const i = map.get(it.name)
      return { name: it.name, label: it.label || shortLabel(i ? i.title : it.name, it.name), prompt: it.prompt || '', title: i ? i.title : it.name, description: i ? i.description : '', installed: !!i, addedAt: it.addedAt || '' }
    })
  }
  function getState() {
    const installed = listInstalled()
    const cfg = readCfg()
    return { ok: true, items: enrich(cfg.items, installed), installed, dataDir, profileDir }
  }

  function addItem(body) {
    const pname = String((body && body.name) || body || '').trim()
    if (!pname) return { ok: false, error: '缺少插件名 name' }
    const installed = listInstalled()
    const inst = installed.find((p) => p.name === pname)
    if (!inst) return { ok: false, error: '未找到已安装插件：' + pname }
    const cfg = readCfg()
    if (cfg.items.some((x) => x.name === pname)) return { ok: true, existed: true, state: getState() }
    const it = {
      name: pname,
      label: (body && body.label && String(body.label).trim()) || shortLabel(inst.title, pname),
      prompt: (body && body.prompt && String(body.prompt).trim()) || defaultPrompt(inst),
      addedAt: nowIso(),
    }
    cfg.items.push(it)
    writeCfg(cfg)
    beat('ADD ' + pname)
    return { ok: true, item: it, state: getState() }
  }
  function removeItem(body) {
    const pname = String((body && body.name) || body || '').trim()
    const cfg = readCfg()
    const n = cfg.items.length
    cfg.items = cfg.items.filter((x) => x.name !== pname)
    if (cfg.items.length === n) return { ok: false, error: '整理框中没有：' + pname, state: getState() }
    writeCfg(cfg)
    beat('REMOVE ' + pname)
    return { ok: true, state: getState() }
  }
  function moveItem(body) {
    const pname = String((body && body.name) || '').trim()
    const dir = String((body && body.dir) || 'down').toLowerCase() === 'up' ? -1 : 1
    const cfg = readCfg()
    const i = cfg.items.findIndex((x) => x.name === pname)
    if (i < 0) return { ok: false, error: '整理框中没有：' + pname }
    const j = i + dir
    if (j < 0 || j >= cfg.items.length) return { ok: true, state: getState() }
    const t = cfg.items[i]; cfg.items[i] = cfg.items[j]; cfg.items[j] = t
    writeCfg(cfg)
    beat('MOVE ' + pname + ' ' + dir)
    return { ok: true, state: getState() }
  }
  function updateItem(body) {
    const pname = String((body && body.name) || '').trim()
    const cfg = readCfg()
    const it = cfg.items.find((x) => x.name === pname)
    if (!it) return { ok: false, error: '整理框中没有：' + pname }
    if (body.label != null) it.label = String(body.label).trim() || it.label
    if (body.prompt != null) it.prompt = String(body.prompt).trim() || it.prompt
    writeCfg(cfg)
    beat('UPDATE ' + pname)
    return { ok: true, state: getState() }
  }

  // ---------- AI 工具（供对话内管理整理框） ----------
  try {
    if (ctx && ctx.tools && typeof ctx.tools.register === 'function') {
      ctx.tools.register({
        name: 'plugin_dock',
        description: '管理「底部整理框」里的常用插件快捷方式：action=list 查看整理框与已安装插件；action=add（name=插件 bundle 名，可选 label/prompt）添加；action=remove（name）移除；action=move（name + dir=up|down）调整顺序；action=update（name + prompt/label）改触发语。',
        parameters: {
          type: 'object',
          properties: {
            action: { type: 'string', description: 'list | add | remove | move | update' },
            name: { type: 'string', description: '插件 bundle 名（如 dsh-opening-brief）' },
            label: { type: 'string', description: '可选：框内显示短标签' },
            prompt: { type: 'string', description: '可选：点击快捷方式时发送的触发指令' },
            dir: { type: 'string', description: 'move 用：up | down' },
          },
          required: ['action'],
          additionalProperties: false,
        },
        output: { schema: { type: 'object', properties: { result: { type: 'string' } }, required: ['result'], additionalProperties: false }, render: (_a, v) => [{ type: 'text', text: v.result }] },
        async execute(args = {}) {
          const a = String(args.action || '').toLowerCase()
          try {
            if (a === 'list') {
              const st = getState()
              const items = st.items.map((it, i) => `${i + 1}. ${it.label}（${it.name}）｜触发语：${String(it.prompt || '').slice(0, 80)}`).join('\n') || '（整理框为空）'
              const avail = st.installed.filter((p) => !st.items.some((x) => x.name === p.name)).map((p) => p.name + ' · ' + p.title).join('\n')
              return { result: `【底部整理框】已固定 ${st.items.length} 个快捷方式：\n${items}\n\n可添加的已安装插件（${st.installed.length} 个）：\n${avail.slice(0, 2000)}` }
            }
            if (a === 'add') { const r = addItem({ name: args.name, label: args.label, prompt: args.prompt }); return { result: r.ok ? `已添加到整理框：${args.name}${r.existed ? '（已存在）' : ''}，现共 ${r.state.items.length} 个。` : `添加失败：${r.error}` } }
            if (a === 'remove') { const r = removeItem({ name: args.name }); return { result: r.ok ? `已从整理框移除：${args.name}，现共 ${r.state.items.length} 个。` : `移除失败：${r.error}` } }
            if (a === 'move') { const r = moveItem({ name: args.name, dir: args.dir }); return { result: r.ok ? `已调整 ${args.name} 顺序。` : `调整失败：${r.error}` } }
            if (a === 'update') { const r = updateItem({ name: args.name, label: args.label, prompt: args.prompt }); return { result: r.ok ? `已更新 ${args.name}。` : `更新失败：${r.error}` } }
            return { result: '未知 action，支持 list|add|remove|move|update。' }
          } catch (e) { return { result: 'plugin_dock 失败：' + String(e && e.message || e) } }
        },
      })
      beat('OK 1 tool registered (plugin_dock)')
    }
  } catch (e) { beat('SKIP tool registration-failed ' + String(e && e.message || e)) }

  // ---------- HTTP 路由（给 Web 整理框用） ----------
  try {
    const wss = (ctx && typeof ctx.get === 'function') ? (ctx.get('webServer') || ctx.webServer) : (ctx && ctx.webServer)
    if (wss && typeof wss.register === 'function') {
      const send = (res, code, obj) => {
        const body = JSON.stringify(obj)
        res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) })
        res.end(body)
      }
      const readBody = (req) => new Promise((resolveBody) => {
        let buf = ''
        req.on('data', (c) => { buf += c; if (buf.length > 300000) buf = buf.slice(0, 300000) })
        req.on('end', () => { try { resolveBody(buf ? JSON.parse(buf) : {}) } catch { resolveBody({}) } })
        req.on('error', () => resolveBody({}))
      })
      const dispose = wss.register({
        kind: 'exact', path: '/dsh-plugin-dock/api',
        handler: async (req, res) => {
          try {
            if (req.method === 'GET') return send(res, 200, getState())
            if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method not allowed' })
            const body = await readBody(req)
            const action = String(body.action || '').toLowerCase()
            let r
            if (action === 'add') r = addItem(body)
            else if (action === 'remove') r = removeItem(body)
            else if (action === 'move') r = moveItem(body)
            else if (action === 'update') r = updateItem(body)
            else if (action === 'list') r = getState()
            else r = { ok: false, error: 'unknown action: ' + action }
            return send(res, r.ok ? 200 : 400, r)
          } catch (e) { return send(res, 500, { ok: false, error: String(e && e.message || e) }) }
        },
      })
      beat('OK route /dsh-plugin-dock/api registered')
      try { if (typeof ctx.effect === 'function') ctx.effect(() => dispose) } catch {}
    } else beat('SKIP no webServer.register')
  } catch (e) { beat('ROUTE_ERR ' + String(e && e.message || e)) }

  beat('OK apply done')
}
