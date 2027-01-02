/* 启动：所有功能登记完之后才运行，负责载入房源并通知大家。 */
import { SITE } from './config.js'
import { $, focusCount } from './dom.js'
import { readUrl, render } from './filters.js'
import { clicks, emit, on } from './hub.js'
import { load, status } from './listings.js'
import { refreshPanel } from './panel.js'

function drawFooter() {
  $('badge').textContent = SITE.badge || ''
  const o = SITE.operator || {}
  const facts = [o.company, o.license, o.dealType && `取引態様：${o.dealType}`, o.office, o.phone && `电话 ${o.phone}`, o.association, SITE.nextUpdate && `下次更新预定 ${SITE.nextUpdate}`].filter(Boolean)
  $('operator').textContent = facts.join('　')
  $('operator').hidden = !facts.length
}
on('status', () => {
  if (status() === 'ready') { drawFooter(); emit('listings') }
  render()
  refreshPanel()
})
clicks('retry', () => load())
$('skip').onclick = e => { e.preventDefault(); $('results').scrollIntoView(); focusCount() }

readUrl()
load()
if (!SITE.static) document.addEventListener('visibilitychange', () => { if (!document.hidden && status() === 'ready') load(true) })
