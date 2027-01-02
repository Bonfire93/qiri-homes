/* 当前看的是哪一屏、选了哪些条件。条件写进网址，后退、刷新和分享都能保留。
   改条件一律用 setFilter；改完会发出 render 事件，由各功能重画自己的部分。 */
import { KIND } from './config.js'
import { focusCount } from './dom.js'
import { emit } from './hub.js'
import { status } from './listings.js'
import { KEYS, split } from './rules.js'

export const OPTIONS = {
  rooms: [['1', '1 室'], ['2', '2 室'], ['3', '3 室'], ['4', '4 室以上']],
  walk: [['5', '5 分钟内'], ['10', '10 分钟内'], ['15', '15 分钟内']],
  age: [['10', '筑10年内'], ['20', '筑20年内'], ['30', '筑30年内'], ['40', '筑40年内'], ['new', '新耐震（1984年以后）']],
  reno: [['done', '内装已完成'], ['doing', '翻新施工中'], ['todo', '待翻新']],
}
export const EMPTY = { view: '', kind: '', q: '', pref: '', city: '', rail: '', station: '', price: '', rooms: '', walk: '', size: '', age: '', reno: '', sort: '', ids: '', p: 1 }
export const MAX_IDS = 30
export const filters = { ...EMPTY }

export const listOf = k => split(filters[k])
export const has = (k, v) => listOf(k).includes(v)
export const active = () => KEYS.filter(k => filters[k])
export const inList = () => !filters.ids && (filters.view === 'list' || active().length > 0)
// 选房单链接里的编号
export const sharedIds = () => [...new Set(filters.ids.split(',').filter(id => /^\d+$/.test(id)))].slice(0, MAX_IDS)

export function readUrl() {
  const u = new URLSearchParams(location.search)
  for (const k in EMPTY) filters[k] = u.get(k) || EMPTY[k]
  filters.p = Math.max(1, parseInt(filters.p) || 1)
  // 旧链接只有价格上限；写错的条件当作没选。
  if (/^\d+$/.test(u.get('max') || '')) filters.price ||= '-' + u.get('max')
  for (const k of ['price', 'size']) if (!/^(\d+-\d*|-\d+)$/.test(filters[k])) filters[k] = ''
  // 旧链接写的是建成年份，换算成房龄。
  if (+u.get('built')) filters.age ||= u.get('built') === '1984' ? 'new' : String(OPTIONS.age.map(o => +o[0]).find(n => n >= new Date().getFullYear() - u.get('built')) || '')
  if (!/^[1-4](,[1-4])*$/.test(filters.rooms)) filters.rooms = ''
  for (const k of ['walk', 'age', 'reno']) if (!OPTIONS[k].some(o => o[0] === filters[k])) filters[k] = ''
  if (!KIND[filters.kind]) filters.kind = ''
  // 选房单只看编号，不和其他筛选叠加。
  if (filters.ids) Object.assign(filters, EMPTY, { ids: filters.ids, sort: filters.sort, p: filters.p })
}
function urlOf() {
  const u = new URLSearchParams(location.search)
  u.delete('max'); u.delete('built')
  for (const k in EMPTY) filters[k] && filters[k] !== EMPTY[k] ? u.set(k, filters[k]) : u.delete(k)
  const s = u.toString()
  return location.pathname + (s ? '?' + s : '') + location.hash
}
export const writeUrl = () => history.replaceState(history.state, '', urlOf())

let drawnSearch = ''
export function render() {
  const { classList } = document.body
  classList.toggle('picks-only', !!filters.ids)
  classList.toggle('in-list', inList())
  classList.toggle('at-home', status() === 'ready' && !filters.ids && !inList())
  emit('before-render')
  drawnSearch = location.search
  emit('render')
}
export function setFilter(patch) {
  Object.assign(filters, { p: 1 }, patch)
  if ('kind' in patch && !('price' in patch)) filters.price = ''
  if (filters.kind === '租') filters.reno = ''
  writeUrl(); render()
}
export function goPage(p) {
  filters.p = p
  writeUrl(); render()
  scrollTo(0, 0)
  focusCount()
}

// 首页和检索页是两屏：进检索页时新增一条浏览记录，返回就回到首页原来的位置。
// 位置另存一份，检索页刷新后再返回也能回到原处。
let homeY = 0
try { homeY = +sessionStorage.getItem('qiri.homeY') || 0 } catch {}
const keepHomeY = () => { homeY = scrollY; try { sessionStorage.setItem('qiri.homeY', homeY) } catch {} }
export function openList(patch = {}) {
  if (!inList()) {
    if (!filters.ids) keepHomeY()
    history.pushState({ list: true }, '', location.pathname + location.search)
  }
  setFilter({ ...EMPTY, view: 'list', sort: filters.sort, ...patch })
  scrollTo(0, 0)
  focusCount()
}
// 打开自己的选房单
export function openMine(ids) {
  if (!inList()) keepHomeY()
  history.pushState({ mine: true }, '', location.pathname + location.search)
  setFilter({ ...EMPTY, ids: ids.join(',') || 'none' })
  scrollTo(0, 0)
  focusCount()
}
export function goHome() {
  emit('leave')
  if (history.state?.list) return history.back()
  setFilter({ ...EMPTY }); scrollTo(0, 0)
}
// 只有筛选条件变了才重画列表；关闭详情时保留原卡片，焦点和滚动位置才能回到原处。
window.addEventListener('popstate', () => {
  emit('leave')
  if (location.search !== drawnSearch || history.state?.mine) {
    readUrl()
    render()
    if (!filters.ids && !inList()) requestAnimationFrame(() => scrollTo(0, homeY))
  }
})
