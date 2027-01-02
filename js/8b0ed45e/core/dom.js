/* 最基本的页面工具，不含业务。 */
export const $ = id => document.getElementById(id)
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const isOpen = dialog => dialog.hasAttribute('open')
export const openDialog = dialog => dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '')
// 任何一个面板还开着，背后的页面就不能滚动。
export const lockPage = () => document.documentElement.classList.toggle('locked', [...document.querySelectorAll('dialog')].some(isOpen))
export const focusCount = () => $('count')?.focus({ preventScroll: true })
export const fillSelect = (el, rows, value) => { el.replaceChildren(...rows.map(([v, t]) => new Option(t, v))); el.value = value; if (el.selectedIndex < 0) el.selectedIndex = 0 }

let toastTimer
export function toast(text) {
  const el = [...document.querySelectorAll('dialog')].filter(isOpen).map(d => d.querySelector('.toast')).find(Boolean) || $('page-toast')
  el.textContent = text
  el.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('on'), 3200)
}
