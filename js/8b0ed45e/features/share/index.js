/* 分享与咨询面板：单套房和选房单共用。按钮写 data-transfer：
   home 分享这套，ask 咨询这套，list 分享选房单，ask-list 咨询选房单。 */
import { photo } from '../../core/card.js'
import { BRAND, SITE } from '../../core/config.js'
import { $, esc, isOpen, lockPage, openDialog } from '../../core/dom.js'
import { sharedIds } from '../../core/filters.js'
import { access, placeOf, priceLabel } from '../../core/format.js'
import { clicks, mount, on } from '../../core/hub.js'
import { listMessage, message } from '../../core/inquiry.js'
import { byIds } from '../../core/listings.js'
import { shownId } from '../../core/panel.js'

const panel = $('transfer')
const baseUrl = () => location.origin + location.pathname
const listUrl = ids => `${baseUrl()}?ids=${ids.join(',')}`
const homeUrl = h => SITE.sharePages ? new URL(`h/${h.id}.html`, baseUrl()).href : `${baseUrl()}#${h.id}`

function open(what) {
  const asking = what === 'ask' || what === 'ask-list'
  const single = what === 'home' || what === 'ask'
  const list = byIds(single ? [shownId()] : sharedIds())
  if (!list.length) return
  const h = list[0]
  const url = single ? homeUrl(h) : listUrl(list.map(x => x.id))
  const intro = single
    ? `${BRAND} #${h.id} · ${placeOf(h).city} ${h.station}站${access(h)}，${h.layout}，${priceLabel(h)}`
    : `${BRAND} · 选房单（${list.length} 套）`
  $('transfer-title').textContent = asking ? '微信咨询' : single ? '分享这套房' : '分享选房单'
  $('transfer-summary').innerHTML = list.slice(0, 4).map(x => `<div class="photo">${photo(x, true)}</div>`).join('') +
    (single ? `<p>${esc(h.station)}站 · ${esc(h.layout)}<br>${esc(priceLabel(h))}</p>` : '')
  $('transfer-text').value = asking ? (single ? message(h) : listMessage(list)) : intro + '\n' + url
  $('transfer-tip').textContent = asking
    ? SITE.wechatId ? '复制咨询内容，粘贴到微信聊天中发送。' : '复制后，回到微信发给分享房源的人。'
    : '复制后，粘贴到微信聊天中发送。'
  $('transfer-wechat').hidden = !asking || !SITE.wechatId
  $('transfer-wechat').querySelector('b').textContent = SITE.wechatId
  $('transfer-copy').textContent = asking ? '复制咨询内容' : '复制介绍和链接'
  $('transfer-native').hidden = asking || !navigator.share
  $('transfer-native').onclick = async () => {
    try { await navigator.share({ title: intro, text: intro, url }) }
    catch (err) { if (err.name !== 'AbortError') $('transfer-tip').textContent = '当前浏览器无法分享，请复制链接发送。' }
  }
  openDialog(panel)
  lockPage()
  $('transfer-text').scrollTop = 0
}
function close() {
  if (panel.close) return panel.close()
  panel.removeAttribute('open')
  lockPage()
}
clicks('transfer', el => open(el.dataset.transfer))
$('transfer-close').onclick = close
panel.onclose = lockPage
panel.onclick = e => { if (e.target === panel) close() }
const closeIfOpen = () => { if (isOpen(panel)) close() }
on('leave', closeIfOpen)
on('route', closeIfOpen)

mount('detail-head', () => '<button type="button" class="send" data-transfer="home">分享</button>')
mount('detail-dock', () => '<button type="button" class="primary" data-transfer="ask">微信咨询</button>')
