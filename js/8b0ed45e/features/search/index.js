/* 检索：把搜索框、筛选面板和结果接起来。 */
import { $, focusCount } from '../../core/dom.js'
import { EMPTY, filters, goHome, goPage, openList, setFilter } from '../../core/filters.js'
import { clicks, on } from '../../core/hub.js'
import { hasRent } from '../../core/listings.js'
import { PAIR } from '../../core/rules.js'
import { drawResults } from './results.js'
import { openOptions } from './sheet.js'
import { stopTyping } from './suggest.js'

on('render', drawResults)

$('sort').onchange = () => setFilter({ sort: $('sort').value })
$('kinds').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  setFilter({ kind: b.value })
  $('kinds').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
}
$('chips').onclick = e => { const b = e.target.closest('[data-chip]'); if (b) openOptions(b.dataset.chip) }
$('home-back').onclick = goHome
$('prev').onclick = () => goPage(filters.p - 1)
$('next').onclick = () => goPage(filters.p + 1)
$('page').onchange = () => goPage(+$('page').value)

const clearAll = () => { stopTyping(); $('q').value = ''; setFilter({ ...EMPTY, view: 'list', kind: filters.kind, sort: filters.sort }); focusCount() }
$('reset').onclick = clearAll
clicks('clear', clearAll)
// 有对应房源就直接看房源；还没有租房房源时，照常打开链接（租房需求）。
clicks('entry', (el, e) => {
  if (el.dataset.entry === '租' && !hasRent()) return false
  e.preventDefault()
  openList({ kind: hasRent() ? el.dataset.entry : '' })
})
clicks('all', () => openList())
clicks('near', el => { setFilter({ station: el.dataset.near }); focusCount() })
clicks('drop', el => { const k = el.dataset.drop; setFilter({ [k]: '', ...(PAIR[k] ? { [PAIR[k]]: '' } : {}) }); focusCount() })
