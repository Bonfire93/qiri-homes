/* 房源数据的唯一入口。页面只能调用这里的查询，拿不到整份房源数组。
   将来房源多到要由服务器查询时，只换这个文件的内部；那时查询会变成异步，调用处加 await。 */
import { SITE } from './config.js'
import { placeOf, reno } from './format.js'
import { emit } from './hub.js'
import { indexListings } from './places.js'
import { matches, SORTS } from './rules.js'
import { TWINS } from '../data/rail.js'

let homes = [], state = 'loading', lastData = ''

export const status = () => state // loading、ready、error
export const size = () => homes.length
export const byId = id => homes.find(h => String(h.id) === String(id)) || null
export const byIds = ids => ids.map(byId).filter(Boolean)
export const hasRent = () => homes.some(h => h.kind === '租')

// ignore：忽略哪些条件，用来回答“放宽这一项能看到几套”。
export const count = (filters, ignore) => homes.filter(h => matches(h, filters, ignore)).length

// 一页结果。ids 不为空时按编号取，不看其他条件。
export function query(filters, { ids, page = 1, perPage = 24 } = {}) {
  const list = ids ? byIds(ids) : homes.filter(h => matches(h, filters))
  if (SORTS[filters.sort]) list.sort(SORTS[filters.sort])
  const pages = Math.max(1, Math.ceil(list.length / perPage)), at = Math.min(page, pages)
  return { total: list.length, pages, page: at, rows: list.slice((at - 1) * perPage, at * perPage) }
}

const FIELDS = { station: h => h.station, rail: h => h.rails, city: h => placeOf(h).city, pref: h => placeOf(h).pref, area: h => h.area }
// 按车站、线路、市区、都县或区域分别数有几套：{ 名称: 套数 }
export function tally(field, filters = {}, ignore) {
  const n = {}
  for (const h of homes) if (matches(h, filters, ignore)) for (const v of [FIELDS[field](h)].flat()) if (v) n[v] = (n[v] || 0) + 1
  return n
}

export const nearby = h => homes.filter(x => x.id !== h.id && x.kind === h.kind && (x.station === h.station || x.area === h.area))
  .sort((a, b) => (b.station === h.station) - (a.station === h.station) || Math.abs(a.price - h.price) - Math.abs(b.price - h.price)).slice(0, 3)

// 同类中优先展示人工精选，再按推荐顺序补齐。租金与售价不参与跨类排序。
export function featured(ids, most = 8) {
  const good = homes.filter(h => h.photo && (reno(h)?.stage === 'done' || (h.kind === '租' && !['doing', 'todo'].includes(reno(h)?.stage))))
  const pool = [...new Set([...ids.map(id => good.find(h => h.id === id)).filter(Boolean), ...good])]
  const hero = pool.find(h => h.large) || pool[0]
  const cards = pool.filter(h => h !== hero || pool.length <= most)
  const first = cards.filter(h => h.kind === cards[0].kind), other = cards.filter(h => h.kind !== cards[0].kind)
  const list = []
  for (let i = 0; list.length < most && (first[i] || other[i]); i++) {
    if (first[i]) list.push(first[i])
    if (other[i] && list.length < most) list.push(other[i])
  }
  return { hero, list }
}

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
// 推荐排序：内装已完成的在前，其中东京在前，其余保持新房源在前。
function recommend(rows) {
  const rank = h => ({ done: 0, doing: 1, todo: 2 })[reno(h)?.stage] ?? 3
  const tokyo = h => placeOf(h).pref === '东京' ? 0 : 1
  return rows.sort((a, b) => rank(a) - rank(b) || tokyo(a) - tokyo(b))
}
// quiet：本地预览切回窗口时悄悄刷新，没有变化就什么都不做。
export async function load(quiet) {
  if (!quiet) { state = 'loading'; emit('status') }
  try {
    if (!SITE.static) {
      const cfg = await getJson('/api/config')
      SITE.wechatId = cfg.wechatId; SITE.includeDemo = cfg.includeDemo
    }
    const rows = await getJson(SITE.static ? './listings.json' : '/api/public')
    const visible = rows.filter(h => SITE.includeDemo || !h.demo)
    const data = JSON.stringify([visible, SITE.wechatId])
    if (quiet && data === lastData) return
    lastData = data
    // 小川町、入谷这几个站名在两个都县各有一个，东京以外的注明都县，免得混在一起。
    for (const h of visible) { const { pref } = placeOf(h); if (TWINS.includes(h.station) && pref !== '东京') h.station += `（${pref}）` }
    indexListings(visible)
    homes = recommend(visible)
    state = 'ready'
  } catch {
    if (quiet) return
    state = 'error'
  }
  emit('status')
}
