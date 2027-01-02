/* 房源详情：网址是 #编号。 */
import { failed, photo, price, tags } from '../../core/card.js'
import { JPY_TO_RMB } from '../../core/config.js'
import { esc } from '../../core/dom.js'
import { access, ageOf, dateText, daysOld, explainLayout, num, placeOf, priceLabel, quake, reno, rmb, yen, yenUnit } from '../../core/format.js'
import { mounted } from '../../core/hub.js'
import { howToSend, message, wechatLine } from '../../core/inquiry.js'
import { byId, nearby, status } from '../../core/listings.js'
import { addPage } from '../../core/panel.js'
import { railName } from '../../core/places.js'

function renovation(h) {
  const r = reno(h)
  if (!r) return ''
  if (!r.stage) return `<section><h3>翻新状态</h3><p>${esc(r.name)}</p></section>`
  const at = ['todo', 'doing', 'done'].indexOf(r.stage)
  const note = r.stage === 'done' ? '室内翻新已经完成。' : `${r.due ? r.due + '，' : ''}实际进度请在咨询时确认。`
  return `<section><h3>翻新状态</h3><ol class="stages">${['待翻新', '翻新施工中', '内装已完成'].map((t, i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}>${t}</li>`).join('')}</ol><p>${note}</p></section>`
}
// 租房入住时要付的钱：敷金、礼金按月租的倍数，中介费按 1.1 个月（含税上限）估算。
function moveIn(h) {
  if (h.kind !== '租' || h.deposit == null || h.gift == null) return ''
  const man = v => `${num(v / 10000, 2)} 万日元`
  const months = n => n ? `${num(n, 1)} 个月租金` : '不收'
  const fee = h.fee || 0
  const total = h.price * (1 + h.deposit + h.gift + 1.1) + fee
  const rows = [
    ['首月', man(h.price + fee), `租金 ${man(h.price)}，管理费 ${man(fee)}`],
    ['敷金', h.deposit ? man(h.price * h.deposit) : '不收', h.deposit ? `押金，${months(h.deposit)}，退租时扣除清洁和修理费后退还` : ''],
    ['礼金', h.gift ? man(h.price * h.gift) : '不收', h.gift ? `给房东的，${months(h.gift)}，不退` : ''],
    ['中介费', man(h.price * 1.1), '按 1.1 个月租金（含税上限）估算'],
  ]
  return `<section class="movein"><h3>入住要准备多少钱</h3><p class="price"><strong>${num(total / 10000, 1)}</strong><small>万日元左右</small><span>≈ ${num(total * JPY_TO_RMB / 10000, 1)}万人民币</span></p>
<dl>${rows.map(([k, v, note]) => `<div><dt>${k}</dt><dd>${v}${note ? `<small>${note}</small>` : ''}</dd></div>`).join('')}</dl>
<p class="fine">保证公司费、火灾保险和换锁费另算，金额以房东和合同为准。</p></section>`
}
function facts(h) {
  const age = ageOf(h)
  const rows = [
    ['户型', esc(h.layout), explainLayout(h.layout)],
    ['面积', `${num(h.size, 2)} ㎡`, h.kind === '售' ? `每平米约 ${num(h.price / h.size / 10000, 1)} 万日元` : ''],
    ['建成', h.built ? `${h.built} 年` : '', age > 0 ? [`筑${age}年`, quake(h)].filter(Boolean).join('。') : ''],
    ['楼层', esc(h.floor || ''), ''],
    ['入住', esc(h.movein || ''), ''],
    ['合同', esc(h.term || ''), ''],
    ['车站', `${esc(h.station)}站`, access(h)],
    ['沿线', h.rail ? esc(railName(h.rail)) : '', ''],
    ['更新', dateText(h.asof), daysOld(h) >= 7 ? `资料是 ${daysOld(h)} 天前的，请先确认是否还在${h.kind === '租' ? '租' : '售'}` : ''],
  ].filter(r => r[1])
  return `<section><h3>房屋信息</h3><dl>${rows.map(([k, v, note]) => `<div><dt>${k}</dt><dd>${v}${note ? `<small>${note}</small>` : ''}</dd></div>`).join('')}</dl></section>`
}
function others(h) {
  const { pref, city } = placeOf(h)
  const list = nearby(h)
  return list.length ? `<section class="nearby"><h3>${esc(h.station)}站和${esc(city || pref)}的其他房源</h3><ul>${list.map(x => `<li><a href="#${x.id}"><div class="photo">${photo(x)}</div><div><b>${priceLabel(x)}</b><span>${esc(x.layout)}，${num(x.size, 2)} ㎡</span><span>${esc(x.station)}站，${access(x)}</span></div></a></li>`).join('')}</ul></section>` : ''
}
function detailHtml(h) {
  const { pref, city } = placeOf(h)
  return `<article class="sheet">
<div class="photo big">${photo(h.large ? { ...h, photo: h.large } : h, true)}${h.demo ? '<span class="demo">示例，信息为虚构</span>' : ''}</div>
<div class="side"><div class="summary">
<h2 id="detail-title">${esc(pref)} ${esc(city)}</h2>
${price(h)}
<p class="rate">人民币按 100 日元约 4.7 元估算</p>${mounted('detail-price', h)}
<ul class="keys"><li><b>${esc(h.layout)}</b>户型</li><li><b>${num(h.size, 2)} ㎡</b>面积</li>${h.built ? `<li><b>${h.built}</b>建成年份</li>` : ''}</ul>
<p class="access">${esc(h.station)}站，${access(h)}</p><p class="tags">${tags(h)}</p>
</div>
<section class="ask"><h3>微信咨询</h3><p>${howToSend()}房源编号已经写在里面。</p>
<textarea id="msg" readonly rows="5" aria-label="咨询文案">${esc(message(h))}</textarea>
<button type="button" class="primary" data-copy="msg">复制咨询文案</button>${wechatLine()}</section></div>
<div class="more">${renovation(h)}${moveIn(h)}${facts(h)}
<section><h3>咨询时可以一并确认</h3><p>${h.kind === '租' ? '朝向、户型图、保证公司、能不能养宠物，以及外国人入住需要哪些材料。' : '页面暂时没有楼层、朝向、管理费、修缮基金和户型图，请在咨询时索取。'}</p></section></div>
${others(h)}
</article>
<div class="dock"><span><b>${yen(h)}<small>${yenUnit(h)}</small></b>${rmb(h)}</span>${mounted('detail-dock', h)}</div>`
}

const WAITING = '<div class="sheet wait" id="detail-title" aria-label="正在载入房源"><div class="photo big"></div><div class="summary"><b></b><b></b><b></b></div></div>'
const gone = id => `<div class="state"><h3 id="detail-title">#${id} 已下架或不存在</h3><p>房源可能已经售出，或链接里的编号有误。看看其他在售房源吧。</p><button type="button" class="primary" data-close>查看全部房源</button></div>`

addPage(/^\d+$/, id => {
  const h = byId(id), head = `<span>编号 #${id}</span>`
  if (status() === 'loading') return { head, body: WAITING }
  if (status() === 'error') return { head, body: failed.replace('<h3>', '<h3 id="detail-title">') }
  if (!h) return { head, body: gone(id) }
  return { head: head + mounted('detail-head', h), body: detailHtml(h), title: `#${h.id} ${placeOf(h).city} ${h.layout} ${priceLabel(h)}` }
}, true)
