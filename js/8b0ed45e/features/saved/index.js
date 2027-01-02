/* 选房单：收藏存在本机浏览器，发出去的链接里带编号。 */
import { $, toast } from '../../core/dom.js'
import { filters, goHome, inList, MAX_IDS, openMine, render, sharedIds, writeUrl } from '../../core/filters.js'
import { clicks, emit, mount, on } from '../../core/hub.js'
import { byIds, status } from '../../core/listings.js'

const KEY = 'qiri.saved' // 不能改名，否则客户已有的收藏会丢
let saved = []
try { saved = JSON.parse(localStorage.getItem(KEY) || '[]').map(String).filter(id => /^\d+$/.test(id)) } catch { saved = [] }
const live = () => byIds(saved).map(h => String(h.id))
const isMine = () => !!filters.ids && !!history.state?.mine

const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.5-6 4.5z"/></svg>'
const button = (h, label) => {
  const on = saved.includes(String(h.id))
  return `<button type="button" class="save" data-save="${h.id}" aria-pressed="${on}" aria-label="${label ? '' : `#${h.id} `}加入选房单">${MARK}${label ? '<span>' + (on ? '已收藏' : '收藏') + '</span>' : ''}</button>`
}
mount('card', h => button(h))
mount('detail-head', h => button(h, true))

function drawButtons() {
  const n = status() === 'ready' ? live().length : 0
  $('mine').hidden = $('finder-mine').hidden = !n
  $('mine-count').textContent = $('finder-mine').querySelector('b').textContent = n
  document.querySelectorAll('[data-save]').forEach(b => {
    const on = saved.includes(b.dataset.save)
    b.setAttribute('aria-pressed', on)
    if (b.querySelector('span')) b.querySelector('span').textContent = on ? '已收藏' : '收藏'
  })
}
// 列表上方的说明和按钮
function drawHeader() {
  $('picked-back').hidden = $('picked').hidden = !filters.ids
  $('picked-back').lastChild.textContent = isMine() ? '返回' : '返回首页'
  if (!filters.ids) return
  const ids = sharedIds(), found = byIds(ids).length, gone = ids.length - found
  $('picked-note').textContent = isMine()
    ? found ? '收藏保存在当前浏览器。分享后，对方能看到这几套房。' : '还没有收藏。点房源照片右上角的书签，就能加入选房单。'
    : !found ? '这份选房单里的房源都已下架。' : gone ? `另有 ${gone} 套已下架，不再显示。` : '这是分享给你的房源。点书签可以加入自己的选房单。'
  $('picked').querySelectorAll('[data-transfer]').forEach(b => { b.hidden = !found })
}
// 本人从收藏入口进入时跟随增删。对方打开的链接始终保留发出时的编号。
on('before-render', () => {
  if (status() !== 'ready' || !isMine()) return
  const current = live().join(',') || 'none'
  if (filters.ids !== current) { filters.ids = current; writeUrl() }
})
on('render', () => {
  drawButtons()
  if (status() === 'ready' && (filters.ids || inList())) drawHeader()
})

clicks('save', el => {
  const id = el.dataset.save, add = !saved.includes(id)
  if (add && saved.length >= MAX_IDS) saved = live()
  if (add && saved.length >= MAX_IDS) return toast(`选房单最多放 ${MAX_IDS} 套`)
  saved = add ? [...saved, id] : saved.filter(x => x !== id)
  try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* 无痕模式下只在本次浏览有效 */ }
  if (isMine()) render()
  else drawButtons()
  toast(add ? '已加入选房单' : '已从选房单移除')
})
$('mine').onclick = $('finder-mine').onclick = () => {
  emit('leave')
  $('page-toast').classList.remove('on')
  openMine(live())
}
$('picked-back').onclick = () => isMine() ? history.back() : goHome()
