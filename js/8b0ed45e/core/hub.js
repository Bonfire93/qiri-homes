/* 功能之间唯一的联系方式。功能互不引用，只通过这里的「事件」和「挂载点」配合。
   事件名和挂载点的完整清单在 docs/contracts.md，新增时一起登记。 */

const listeners = {}
export const on = (event, fn) => { (listeners[event] ||= []).push(fn) }
export const emit = (event, data) => { for (const fn of listeners[event] || []) fn(data) }

// 挂载点：一个功能往别处的界面里放一小块内容。对应功能停用时，这块内容自然消失。
const mounts = {}
export const mount = (point, html) => { (mounts[point] ||= []).push(html) }
export const mounted = (point, data) => (mounts[point] || []).map(fn => fn(data)).filter(Boolean).join('')

// 点击统一在这里分派：clicks('city', el => …) 处理所有带 data-city 的按钮。
const handlers = []
export const clicks = (name, fn) => { handlers.push([`[data-${name}]`, fn]) }
document.addEventListener('click', e => {
  for (const [selector, fn] of handlers) {
    const el = e.target.closest(selector)
    if (el && fn(el, e) !== false) return
  }
})
