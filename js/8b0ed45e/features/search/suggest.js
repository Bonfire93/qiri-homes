/* 搜索框和联想：车站、线路、市区，中文、日文汉字、假名都认。 */
import { $, esc } from '../../core/dom.js'
import { filters, setFilter } from '../../core/filters.js'
import { on } from '../../core/hub.js'
import { status, tally } from '../../core/listings.js'
import { places } from '../../core/places.js'
import { PLACE_KEYS } from '../../core/rules.js'
import { loose } from '../../core/text.js'

let typing
export const stopTyping = () => clearTimeout(typing)
const KIND_OF = { station: '车站', rail: '线路', city: '市区', pref: '地区' }
function drawSuggest() {
  const box = $('suggest'), raw = $('q').value.trim(), w = loose(raw).replace(/(.)站$/, '$1')
  const n = Object.fromEntries(PLACE_KEYS.map(k => [k, tally(k, filters, [...PLACE_KEYS, 'q'])]))
  const rank = p => Math.min(...p.keys.map(k => k === w ? 0 : k.startsWith(w) ? 1 : k.includes(w) ? 2 : 9))
  const found = places().map(p => ({ ...p, n: n[p.key][p.value] || 0, r: w ? rank(p) : p.key === 'station' ? 1 : 9 })).filter(p => p.r < 9 && (w || p.n))
    .sort((a, b) => a.r - b.r || b.n - a.n).slice(0, 8)
  box.innerHTML = (w ? '' : '<p>房源多的车站</p>') + found.map(p => `<button type="button" data-place="${p.key}" value="${esc(p.value)}"><span>${esc(p.name)}<small>${esc([...p.notes].filter(Boolean).slice(0, 2).join('、'))}</small></span><small>${p.n ? `${KIND_OF[p.key]} ${p.n} 套` : '暂无房源'}</small></button>`).join('')
    + (w && !found.length ? `<p>没有叫“${esc(raw)}”的车站、线路或市区</p>` : '')
  box.hidden = false
  box.scrollTop = 0
}
export const hideSuggest = () => { $('suggest').hidden = true }
$('q').onfocus = () => { if (status() === 'ready') drawSuggest() }
$('q').onblur = () => setTimeout(() => { if (document.activeElement !== $('q') && !$('suggest').contains(document.activeElement)) hideSuggest() }, 120)
// 手指按下时不让输入框先失去焦点，否则列表会在点到之前消失。
$('suggest').onmousedown = e => e.preventDefault()
$('suggest').onclick = e => {
  const b = e.target.closest('[data-place]')
  if (!b) return
  stopTyping()
  $('q').value = ''
  setFilter({ q: '', pref: '', city: '', rail: '', station: '', [b.dataset.place]: b.value })
  $('q').blur(); hideSuggest(); scrollTo(0, 0)
}
$('q').oninput = () => {
  stopTyping()
  // 联想先跟着输入更新，避免快速点选时命中上一个关键词的车站。
  if (document.activeElement === $('q')) drawSuggest()
  typing = setTimeout(() => setFilter({ q: $('q').value.trim() }), 160)
}
$('finder').onsubmit = e => { e.preventDefault(); stopTyping(); setFilter({ q: $('q').value.trim() }); $('q').blur(); hideSuggest(); scrollTo(0, 0) }
on('leave', () => { stopTyping(); hideSuggest() })
on('focus-search', () => $('q').focus())
