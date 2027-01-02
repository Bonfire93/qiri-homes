/* 筛选面板：手机从底部升起，电脑居中。 */
import { JPY_TO_RMB, KIND } from '../../core/config.js'
import { $, esc, lockPage, openDialog } from '../../core/dom.js'
import { filters, has, listOf, OPTIONS, setFilter } from '../../core/filters.js'
import { prefName, range } from '../../core/format.js'
import { count, hasRent, tally } from '../../core/listings.js'
import { citiesOf, hasListingIn, prefOfListed, prefs, railName, railOfStation, railTree, stopsOf } from '../../core/places.js'
import { PAIR, PLACE_KEYS } from '../../core/rules.js'
import { BUDGETS, CHIPS, SIZES } from './labels.js'

const sheet = $('options')
// 正在看哪个按钮的面板、哪个分类页、左边停在哪条线或哪个都县
let chip = '', tab = 0, node = ''
const option = (key, value, text, note, on) => `<button type="button" data-key="${key}" value="${esc(value)}" aria-pressed="${on}"${note === 0 ? ' class="none"' : ''}>${esc(text)}${note === '' ? '' : `<small>${esc(note)}</small>`}</button>`
function renderOptions() {
  const group = (title, cls, rows) => `<section>${title ? `<h3>${title}</h3>` : ''}<div class="opts ${cls}">${rows.join('')}</div></section>`
  const single = (k, title) => group(title, 'three', OPTIONS[k].map(([v, t]) => option(k, v, t, '', filters[k] === v)))
  // 每个地点的套数按其他条件算，不受已经选了哪里影响。
  const inOthers = field => tally(field, filters, PLACE_KEYS)
  // 左边选线路或都县，右边勾车站或市区；0 套的也列出来但排在后面。
  const cascade = (top, nodes, leaves) => `${top}<div class="cascade"><div class="nodes">${nodes}</div><div class="leaves">${leaves}</div></div>`
  const nodeButton = (v, name, n, on) => `<button type="button" data-node="${esc(v)}" aria-pressed="${node === v}" class="${on ? 'has' : ''}">${esc(name)}<small>${n || 0}</small></button>`
  const leaf = (key, v, name, n) => option(key, v, name, n || 0, has(key, v))
  const sorted = (all, n) => [...all].sort((a, b) => (n[b] || 0) - (n[a] || 0))
  const rails = () => {
    const tree = railTree(), count = inOthers('rail'), stop = inOthers('station')
    const groups = tree[tab][1], lines = groups.flatMap(g => g[1])
    if (!lines.includes(node)) node = lines[0]
    return cascade(`<div class="tabs">${tree.map(([name], i) => `<button type="button" data-tab="${i}" aria-pressed="${i === tab}">${name}</button>`).join('')}</div>`,
      groups.map(([name, list]) => `${groups.length > 1 ? `<h3>${name}</h3>` : ''}${list.map(v => nodeButton(v, railName(v), count[v], has('rail', v) || stopsOf(v).some(s => has('station', s)))).join('')}`).join(''),
      leaf('rail', node, '整条线', count[node]) + stopsOf(node).map(v => leaf('station', v, v + '站', stop[v])).join(''))
  }
  const areas = () => {
    const all = prefs()
    if (!all.includes(node)) node = all[0]
    const count = inOthers('pref'), n = inOthers('city')
    const cities = sorted(citiesOf(node), n)
    // 东京分 23 区和市；横滨、川崎这些大市，把区归到市的名下。
    const groups = {}
    for (const c of cities) {
      const big = /^(.+市)(.+区)$/.exec(c), name = big ? big[1] : node === '东京' ? (c.endsWith('区') ? '23 区' : '市町村') : '其他市町村'
      ;(groups[name] ||= []).push([c, big ? big[2] : c])
    }
    const size = name => groups[name].reduce((t, [c]) => t + (n[c] || 0), 0)
    const names = Object.keys(groups).sort((a, b) => a.endsWith('市町村') - b.endsWith('市町村') || size(b) - size(a))
    return cascade('', all.map(p => nodeButton(p, prefName(p), count[p], has('pref', p) || listOf('city').some(c => hasListingIn(p, c)))).join(''),
      leaf('pref', node, '整个' + prefName(node), count[node]) + names.map(name => `${names.length > 1 ? `<h3>${esc(name)}</h3>` : ''}${groups[name].map(([c, short]) => leaf('city', c, short, n[c])).join('')}`).join(''))
  }
  const prices = () => (filters.kind ? [filters.kind] : hasRent() ? ['售', '租'] : ['售']).map(kind => group(filters.kind || !hasRent() ? '' : KIND[kind], 'two',
    BUDGETS[kind].map(v => option('price:' + kind, v, range(v, '万日元'), '≈ ' + (kind === '租' ? range(v.split('-').map(n => n && Math.round(n * JPY_TO_RMB * 1000) * 10).join('-'), '元') : range(v.split('-').map(n => n && Math.round(n * JPY_TO_RMB)).join('-'), '万人民币')), filters.price === v)))).join('')
  const own = (key, unit) => { const [low, high] = filters[key].split('-'); return `<div class="own" data-own="${key}"><label>最低<input id="low" type="text" inputmode="numeric" maxlength="6" value="${esc(low || '')}" placeholder="不限"></label><i>–</i><label>最高<input id="high" type="text" inputmode="numeric" maxlength="6" value="${esc(high || '')}" placeholder="不限"></label><span>${unit}</span></div>` }
  $('options-title').textContent = CHIPS[chip][0]
  $('options-body').innerHTML = {
    rail: rails, area: areas,
    price: () => (filters.kind || !hasRent() ? own('price', filters.kind === '租' ? '万日元/月' : '万日元') : '') + prices(),
    size: () => own('size', 'm²') + group('', 'two', SIZES[filters.kind || '售'].map(v => option('size', v, range(v, ' m²').replace('²以', '² 以'), '', filters.size === v))),
    age: () => group('', 'two', OPTIONS.age.map(([v, t]) => option('age', v, t, '', filters.age === v))),
    more: () => group('户型，可以多选', 'four', OPTIONS.rooms.map(([v, t]) => option('rooms', v, t, '', has('rooms', v)))) + single('walk', '离车站步行') + (filters.kind === '租' ? '' : single('reno', '翻新状态')),
  }[chip]()
  renderDone()
}
function renderDone() {
  const picked = chip === 'rail' ? [...listOf('rail').map(v => ['rail', v, railName(v)]), ...listOf('station').map(v => ['station', v, v + '站'])]
    : chip === 'area' ? [...listOf('pref').map(v => ['pref', v, prefName(v)]), ...listOf('city').map(v => ['city', v, v])] : []
  $('options-picked').hidden = !picked.length
  $('options-picked').innerHTML = picked.map(([k, v, t]) => `<button type="button" data-key="${k}" value="${esc(v)}" aria-label="去掉${esc(t)}">${esc(t)}<i aria-hidden="true">×</i></button>`).join('')
  sheet.classList.toggle('tall', chip === 'rail' || chip === 'area')
  const n = count(filters)
  $('options-done').textContent = n ? `看 ${n} 套房源` : '没有符合的房源'
}
// 自己填价格：边填边算套数，不重画输入框；填反了，离开输入框时对调。
$('options-body').oninput = () => {
  const key = $('options-body').querySelector('.own').dataset.own
  const [low, high] = ['low', 'high'].map(k => $(k).value.normalize('NFKC').replace(/\D/g, '').replace(/^0+/, ''))
  setFilter({ [key]: low || high ? `${low}-${high}` : '' })
  renderDone()
}
$('options-body').onchange = () => {
  const key = $('options-body').querySelector('.own').dataset.own
  const [low, high] = filters[key].split('-')
  if (low && high && +low > +high) { setFilter({ [key]: `${high}-${low}` }); renderOptions() }
}
export function openOptions(id) {
  chip = id
  // 打开时停在已经选过的那条线、那个都县上。
  if (id === 'rail') {
    const rail = listOf('rail')[0] || railOfStation(listOf('station'))
    tab = Math.max(0, railTree().findIndex(([, groups]) => groups.some(([, rails]) => rails.includes(rail))))
    node = rail || ''
  }
  if (id === 'area') node = listOf('pref')[0] || (filters.city && prefOfListed(c => has('city', c))) || ''
  renderOptions()
  openDialog(sheet)
  $('options-body').scrollTop = 0
  sheet.querySelector('.nodes [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  lockPage()
}
const closeOptions = () => sheet.close ? sheet.close() : sheet.removeAttribute('open')
sheet.addEventListener('close', () => { lockPage(); $('chips').querySelector(`[data-chip="${chip}"]`)?.focus({ preventScroll: true }) })
sheet.onclick = e => { if (e.target === sheet) closeOptions() }
$('options-close').onclick = $('options-done').onclick = () => { closeOptions(); scrollTo(0, 0) }
$('options-clear').onclick = () => { setFilter(Object.fromEntries(CHIPS[chip][1].map(k => [k, '']))); renderOptions() }
// 整条线和线上的车站互相替换，不会重复选；沿线和区域二选一。
function pickPlace(key, v) {
  const whole = { station: 'rail', city: 'pref' }[key] || key, part = PAIR[whole]
  const on = has(key, v), next = { [whole]: listOf(whole), [part]: listOf(part) }
  if (on) next[key] = next[key].filter(x => x !== v)
  else {
    next[key].push(v)
    const inside = (w, x) => whole === 'rail' ? stopsOf(w).includes(x) : citiesOf(w).includes(x)
    if (key === whole) next[part] = next[part].filter(x => !inside(v, x))
    else next[whole] = next[whole].filter(x => !inside(x, v))
  }
  const other = whole === 'rail' ? { pref: '', city: '' } : { rail: '', station: '' }
  setFilter({ ...other, [whole]: next[whole].join(','), [part]: next[part].join(',') })
}
$('options-body').onclick = $('options-picked').onclick = e => {
  const scrolls = ['.nodes', '.leaves'].map(c => sheet.querySelector(c)?.scrollTop || 0), top = $('options-body').scrollTop
  const t = e.target.closest('[data-tab]'), line = e.target.closest('[data-node]'), b = e.target.closest('[data-key]')
  if (t) { tab = +t.dataset.tab; node = ''; scrolls[0] = scrolls[1] = 0 }
  else if (line) { node = line.dataset.node; scrolls[1] = 0 }
  else if (!b) return
  else {
    const [key, kind] = b.dataset.key.split(':'), v = b.value
    if (PAIR[key]) pickPlace(key, v)
    else if (key === 'rooms') setFilter({ rooms: (has('rooms', v) ? listOf('rooms').filter(x => x !== v) : [...listOf('rooms'), v]).sort().join(',') })
    else if (key === 'price') setFilter(filters.price === v ? { price: '' } : { price: v, ...(hasRent() ? { kind } : {}) })
    else setFilter({ [key]: filters[key] === v ? '' : v })
  }
  renderOptions()
  $('options-body').scrollTop = top
  ;['.nodes', '.leaves'].forEach((c, i) => { const el = sheet.querySelector(c); if (el) el.scrollTop = scrolls[i] })
  const same = b ? x => x.dataset.key === b.dataset.key && x.value === b.value : line ? x => x.dataset.node === node : x => x.dataset.tab === String(tab)
  ;[...$('options-body').querySelectorAll('button')].find(same)?.focus({ preventScroll: true })
}
