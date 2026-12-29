// dsh-plugin-dock v1.0.0 冒烟测试
import { apply } from './index.js'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

let pass = 0, fail = 0
function chk(name, cond, extra = '') { if (cond) { pass++; console.log('PASS', name, extra) } else { fail++; console.log('FAIL', name, extra) } }
function mkCtx() {
  const tools = new Map(); const routes = []
  const wss = { register(def) { routes.push(def); return () => {} } }
  const ctx = {
    get(n) { if (n === 'webServer') return wss; return undefined },
    webServer: wss,
    tools: { register(t) { tools.set(t.name, t) } },
    effect() {},
  }
  return { ctx, tools, routes }
}
function callApi(route, method, url, bodyObj) {
  return new Promise((resolve) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : ''
    const req = { method, url, on(ev, cb) { if (ev === 'data' && payload) queueMicrotask(() => cb(payload)); if (ev === 'end') queueMicrotask(() => cb()); return req } }
    const res = { code: 0, body: '', writeHead(c) { this.code = c }, end(s) { this.body = s; let j = null; try { j = JSON.parse(s) } catch {} resolve({ code: this.code, json: j }) } }
    Promise.resolve(route.handler(req, res)).catch((err) => resolve({ code: 500, json: { ok: false, error: String(err && err.message || err) } }))
  })
}

const tmp = mkdtempSync(join(process.cwd(), '_tmp_pd_smoke_'))
const dataDir = join(tmp, 'dock')
const profileDir = join(tmp, 'profile')
mkdirSync(join(profileDir, 'node_modules', 'dsh-alpha', 'locale'), { recursive: true })
mkdirSync(join(profileDir, 'node_modules', 'dsh-beta'), { recursive: true })
writeFileSync(join(profileDir, 'package.json'), JSON.stringify({ dsh: { profile: { bundles: ['dsh-alpha', 'dsh-beta'] } } }), 'utf8')
writeFileSync(join(profileDir, 'node_modules', 'dsh-alpha', 'package.json'), JSON.stringify({ name: 'dsh-alpha', version: '1.0.0', description: '阿尔法插件说明' }), 'utf8')
writeFileSync(join(profileDir, 'node_modules', 'dsh-alpha', 'locale', 'zh.json'), JSON.stringify({ meta: { title: '阿尔法插件 · 测试' } }), 'utf8')
writeFileSync(join(profileDir, 'node_modules', 'dsh-beta', 'package.json'), JSON.stringify({ name: 'dsh-beta', version: '2.0.0', description: '贝塔插件说明' }), 'utf8')

const c = mkCtx()
apply(c.ctx, { dataDir, profileDir })
chk('tool plugin_dock registered', c.tools.has('plugin_dock'))
chk('API route registered', c.routes.length === 1 && c.routes[0].path === '/dsh-plugin-dock/api')
const hb = readFileSync(join(dataDir, '_plugin_heartbeat.log'), 'utf8')
chk('heartbeat apply+route+tool', hb.includes('APPLY') && hb.includes('OK route /dsh-plugin-dock/api registered') && hb.includes('OK 1 tool registered'))
const route = c.routes[0]

const g0 = await callApi(route, 'GET', '/dsh-plugin-dock/api')
chk('GET state installed list', g0.json.ok === true && g0.json.installed.length === 2 && g0.json.installed.some((p) => p.name === 'dsh-alpha' && p.title === '阿尔法插件 · 测试') && g0.json.items.length === 0)

const a1 = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'add', name: 'dsh-alpha' })
chk('add dsh-alpha default label/prompt', a1.json.ok === true && a1.json.state.items.length === 1 && a1.json.state.items[0].label === '阿尔法插件' && a1.json.state.items[0].prompt.includes('请使用插件'))
const a2 = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'add', name: 'dsh-beta', label: '贝塔', prompt: '用贝塔干活' })
chk('add dsh-beta custom label/prompt', a2.json.ok === true && a2.json.state.items.length === 2 && a2.json.state.items[1].label === '贝塔' && a2.json.state.items[1].prompt === '用贝塔干活')
const a2b = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'add', name: 'dsh-beta' })
chk('duplicate add returns existed, no dup', a2b.json.ok === true && a2b.json.existed === true && a2b.json.state.items.length === 2)
const a3 = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'add', name: 'dsh-nope' })
chk('add unknown plugin rejected', a3.json.ok === false && a3.json.error.includes('未找到'))

// 长英文名插件：默认短标签不得被截成半截单词
mkdirSync(join(profileDir, 'node_modules', 'dsh-clock-anchor'), { recursive: true })
writeFileSync(join(profileDir, 'node_modules', 'dsh-clock-anchor', 'package.json'), JSON.stringify({ name: 'dsh-clock-anchor', version: '1.0.0', description: '时钟锚点' }), 'utf8')
writeFileSync(join(profileDir, 'package.json'), JSON.stringify({ dsh: { profile: { bundles: ['dsh-alpha', 'dsh-beta', 'dsh-clock-anchor'] } } }), 'utf8')
const ac = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'add', name: 'dsh-clock-anchor' })
chk('ascii long title label kept whole', ac.json.ok === true && ac.json.item.label === 'dsh-clock-anchor')
const rc = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'remove', name: 'dsh-clock-anchor' })
chk('remove ascii-long item', rc.json.ok === true && rc.json.state.items.length === 2)

const up = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'move', name: 'dsh-beta', dir: 'up' })
chk('move up reorders', up.json.ok === true && up.json.state.items[0].name === 'dsh-beta' && up.json.state.items[1].name === 'dsh-alpha')
const upd = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'update', name: 'dsh-alpha', prompt: '新触发语' })
chk('update prompt', upd.json.ok === true && upd.json.state.items.find((x) => x.name === 'dsh-alpha').prompt === '新触发语')

const listTool = await c.tools.get('plugin_dock').execute({ action: 'list' })
chk('tool list shows items & available', listTool.result.includes('已固定 2 个') && listTool.result.includes('阿尔法插件') && listTool.result.includes('dsh-beta'))
const addTool = await c.tools.get('plugin_dock').execute({ action: 'add', name: 'dsh-alpha' })
chk('tool add duplicate ok', addTool.result.includes('已存在'))

const rm = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'remove', name: 'dsh-beta' })
chk('remove works', rm.json.ok === true && rm.json.state.items.length === 1 && rm.json.state.items[0].name === 'dsh-alpha')
const bad = await callApi(route, 'POST', '/dsh-plugin-dock/api', { action: 'nope' })
chk('unknown action rejected', bad.json.ok === false)

const cfg = JSON.parse(readFileSync(join(dataDir, 'config.json'), 'utf8'))
chk('config persisted', Array.isArray(cfg.items) && cfg.items.length === 1 && cfg.items[0].name === 'dsh-alpha' && cfg.items[0].prompt === '新触发语')
chk('config first byte no BOM', readFileSync(join(dataDir, 'config.json'))[0] === 123)

console.log(`\nSMOKE RESULT: ${pass} PASS / ${fail} FAIL`)
try { rmSync(tmp, { recursive: true, force: true }) } catch {}
process.exit(fail === 0 ? 0 : 9)
