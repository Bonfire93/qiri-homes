/* 整页面板：房源详情、租房需求、贷款计算共用。网址 # 后面的内容决定打开哪一页。
   功能用 addPage 登记自己的页面，不直接操作面板。 */
import { BRAND } from './config.js'
import { $, isOpen, lockPage, openDialog } from './dom.js'
import { clicks, emit } from './hub.js'

const modal = $('detail'), homeTitle = document.title
const pages = []
let shown = null, openedHere = false, openerHref = ''

// match：匹配 # 后面内容的正则。draw(id, 上一页的 id) 返回 { title, head, body, ready }。
// live：房源载入后要重画（详情）；表单类页面不重画，免得清掉已经填的内容。
export const addPage = (match, draw, live = false) => { pages.push({ match, draw, live }) }
export const shownId = () => shown
const target = () => { const id = location.hash.slice(1), page = pages.find(p => p.match.test(id)); return page && { id, page } }

function open() {
  if (modal.open) return
  openDialog(modal)
  // 焦点先放在面板本身，不让浏览器自动框住“返回”；按 Tab 才走到按钮。
  modal.focus({ preventScroll: true })
  lockPage()
}
function hide() {
  shown = null
  document.title = homeTitle
  if (modal.open) modal.close ? modal.close() : modal.removeAttribute('open')
  lockPage()
  // iOS 点链接不会聚焦，浏览器无从恢复，这里明确回到打开它的那一套。
  if (openerHref) [...document.querySelectorAll(`main a[href="${openerHref}"]`)].find(a => a.offsetParent)?.focus({ preventScroll: true })
  openerHref = ''
}
function route(force) {
  emit('route')
  const to = target()
  if (!to) { openedHere = false; return hide() }
  if (!force && shown === to.id) return
  const from = shown
  shown = to.id
  const view = to.page.draw(to.id, from)
  $('detail-no').innerHTML = view.head || ''
  $('body').innerHTML = view.body + (view.title ? '<p class="toast" id="toast" role="status"></p>' : '')
  view.ready?.()
  document.title = view.title ? `${view.title}｜${BRAND}` : homeTitle
  open()
  if (!modal.contains(document.activeElement)) modal.focus({ preventScroll: true })
  modal.scrollTop = 0
}
// 从列表点进来的，用浏览器后退关闭；直接打开链接的，去掉编号留在首页。
export function closePanel() {
  if (openedHere) { openedHere = false; return history.back() }
  history.replaceState(null, '', location.pathname + location.search)
  route()
}
// 房源状态变化后，让正在看的那一页跟上。
export function refreshPanel() {
  const to = target()
  if (to && (to.page.live || !isOpen(modal))) route(true)
}

$('close').onclick = closePanel
modal.oncancel = e => { e.preventDefault(); closePanel() }
modal.onclick = e => { if (e.target === modal) closePanel() }
clicks('close', closePanel)
window.addEventListener('hashchange', () => route())
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]')
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
  // 详情里点另一套时替换当前记录，“返回”始终一步回到列表。
  if (modal.contains(a)) { e.preventDefault(); location.replace(a.getAttribute('href')) } else { openedHere = true; openerHref = a.getAttribute('href') }
})
