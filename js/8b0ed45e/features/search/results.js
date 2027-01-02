/* 检索结果：筛选按钮、套数、卡片和分页。选房单也用这里显示（按编号取房源）。 */
import { card, failed, skeleton } from '../../core/card.js'
import { KIND } from '../../core/config.js'
import { $, esc, fillSelect } from '../../core/dom.js'
import { active, filters, inList, listOf, sharedIds } from '../../core/filters.js'
import { count, hasRent, query, status, tally } from '../../core/listings.js'
import { hasListingIn, RAIL_STOPS } from '../../core/places.js'
import { PAIR } from '../../core/rules.js'
import { CHIPS, labelOf, SORT_NAMES } from './labels.js'

const PER_PAGE = 24

// 选中的车站没有房源时，沿同一条线往两边找最近的有房车站。
function nearStops(station) {
  const n = tally('station', filters, ['rail', 'station']), best = {}
  for (const r in RAIL_STOPS) {
    const stops = RAIL_STOPS[r], at = stops.indexOf(station)
    if (at >= 0) stops.forEach((s, i) => { const d = Math.abs(i - at); if (d && n[s] && !(best[s] <= d)) best[s] = d })
  }
  return Object.keys(best).sort((a, b) => best[a] - best[b] || n[b] - n[a]).slice(0, 4).map(s => [s, n[s], best[s]])
}
function emptyState() {
  const tips = active().filter(k => !(k === 'city' && filters.pref) && !(k === 'station' && filters.rail)).map(k => [k, count(filters, [k, PAIR[k]])]).filter(t => t[1]).sort((a, b) => b[1] - a[1])
  const stop = listOf('station').length === 1 && !filters.rail && filters.station, near = stop ? nearStops(stop) : []
  if (near.length) return `<div class="state"><h3>${esc(stop)}站暂时没有${active().length > 1 ? '符合条件的' : ''}房源</h3>
<p>同一条线上离得最近的：</p>
<div class="tips">${near.map(([s, n, d]) => `<button type="button" data-near="${esc(s)}">${esc(s)}站，隔 ${d} 站<span>${n} 套</span></button>`).join('')}<button type="button" data-clear>清除全部筛选</button></div></div>`
  return `<div class="state"><h3>没有同时符合这些条件的房源</h3>
<p>${tips.length ? '放宽其中一项就能看到更多：' : '换个区域或车站名试试，也可以清除全部筛选。'}</p>
<div class="tips">${tips.map(([k, n]) => `<button type="button" data-drop="${k}">不限${esc(labelOf(k))}<span>${n} 套</span></button>`).join('')}<button type="button" data-clear>清除全部筛选</button></div></div>`
}

function drawControls() {
  if (status() === 'ready') {
    // 旧链接同时写了都县和市区，意思是只看那个市区。
    const cities = listOf('city')
    if (cities.length) filters.pref = listOf('pref').filter(p => !cities.some(c => hasListingIn(p, c))).join(',')
  }
  // 没有可展示的租房房源时，不出现租房入口。
  $('kinds').hidden = !hasRent()
  $('kinds').innerHTML = ['', ...Object.keys(KIND)].map(k => `<button type="button" value="${k}" aria-pressed="${filters.kind === k}">${KIND[k] || '全部'}</button>`).join('')
  $('chips').innerHTML = Object.entries(CHIPS).map(([id, [name, keys]]) => {
    const on = keys.filter(k => filters[k])
    const text = !on.length ? name : id === 'more' ? `更多 ${on.length}` : labelOf(on.at(-1))
    return `<button type="button" data-chip="${id}" class="${on.length ? 'on' : ''}" aria-haspopup="dialog" aria-label="${name}${on.length ? '，已选' + esc([...new Set(on.map(labelOf))].join('、')) : ''}"><span>${esc(text)}</span></button>`
  }).join('')
  fillSelect($('sort'), SORT_NAMES, filters.sort)
  filters.sort = $('sort').value
  if ($('q').value.trim() !== filters.q) $('q').value = filters.q
}

export function drawResults() {
  const now = status(), ids = !!filters.ids
  drawControls()
  $('finder').inert = $('sort').disabled = now !== 'ready'
  $('grid').setAttribute('aria-busy', now === 'loading')
  $('reset').hidden = now !== 'ready' || ids || !active().some(k => k !== 'kind')
  if (now !== 'ready') {
    $('count').textContent = now === 'loading' ? '正在载入房源' : '房源载入失败'
    $('grid').innerHTML = now === 'loading' ? skeleton : failed
    $('pager').hidden = true
    return
  }
  // 首页只加载精选，进入检索后才请求列表里的照片。
  if (!ids && !inList()) {
    $('grid').replaceChildren()
    $('pager').hidden = true
    return
  }
  $('finder').hidden = ids
  const { total, pages, page, rows } = query(filters, { ids: ids && sharedIds(), page: filters.p, perPage: PER_PAGE })
  filters.p = page
  $('count').textContent = ids ? `选房单，${total} 套` : active().length ? `找到 ${total} 套` : `共 ${total} 套房源`
  $('grid').innerHTML = rows.map((h, i) => card(h, { eager: i < 4, fees: filters.kind === '租' })).join('') || (ids ? '' : emptyState())
  $('pager').hidden = pages < 2
  fillSelect($('page'), Array.from({ length: pages }, (_, i) => [String(i + 1), `第 ${i + 1} 页，共 ${pages} 页`]), String(page))
  $('prev').disabled = page <= 1
  $('next').disabled = page >= pages
}
