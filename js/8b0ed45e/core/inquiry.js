/* 咨询文案、微信号和复制。网站不代发消息，访客复制后自己到微信里发送。 */
import { BRAND, SITE } from './config.js'
import { esc, toast } from './dom.js'
import { placeOf, priceLabel } from './format.js'
import { clicks } from './hub.js'

export const message = h => `你好，我想咨询${BRAND} #${h.id}（${placeOf(h).pref}${placeOf(h).city}，${h.station}站，${h.layout}，${priceLabel(h)}）。请问这套还在吗？方便的话请发我户型图、${h.kind === '租' ? '入住费用明细' : '每月费用'}和可以看房的时间。`
export const listMessage = list => `你好，我想咨询${BRAND}的这几套房源：\n${list.map(h => `#${h.id} ${placeOf(h).city}，${h.station}站，${h.layout}，${priceLabel(h)}`).join('\n')}\n请问都还在吗？方便的话请发我户型图、每月费用和可以看房的时间。`
export const wechatLine = () => SITE.wechatId
  ? `<div class="wechat"><span>微信号<b>${esc(SITE.wechatId)}</b></span><button type="button" data-copy="wechat">复制微信号</button></div>`
  : ''
export const howToSend = () => SITE.wechatId ? '复制下面这段话，到微信里粘贴发送。' : '复制下面这段话，发给把这个网站分享给你的人。'

// 复制按钮：data-copy="wechat" 复制微信号，其他值复制同一个面板里的只读文本框。
// 面板里有 data-note 的元素时，结果写在那里，否则用提示条。
clicks('copy', async button => {
  const panel = button.closest('dialog'), field = panel.querySelector('textarea[readonly]'), note = panel.querySelector('[data-note]')
  const wechat = button.dataset.copy === 'wechat', text = wechat ? SITE.wechatId : field.value
  let ok = false
  try { await navigator.clipboard.writeText(text); ok = true } catch {
    const ta = document.createElement('textarea')
    ta.value = text; ta.readOnly = true; ta.className = 'offscreen'
    panel.append(ta)
    ta.focus({ preventScroll: true }); ta.setSelectionRange(0, text.length)
    try { ok = document.execCommand('copy') } catch { ok = false }
    ta.remove()
  }
  if (!ok && !wechat) { field.focus(); field.select() }
  const result = ok ? wechat ? '微信号已复制' : '已复制，回到微信粘贴发送即可' : wechat ? '请长按微信号复制' : '请长按上面的文字，手动复制。'
  if (note) note.textContent = result
  else toast(result)
})
