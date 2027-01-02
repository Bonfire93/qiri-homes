/* 房源的通用外观：照片、价格、卡片、载入中和失败。首页、检索和详情共用。 */
import { esc } from './dom.js'
import { ageOf, num, placeOf, reno, rmb, yen, yenUnit } from './format.js'
import { mounted } from './hub.js'

const NO_PHOTO = '<div class="nophoto"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 23 24 8l18 15M11 20v20h26V20M20 40V28h8v12"/></svg>照片待补</div>'
export function photo(h, eager) {
  const { city } = placeOf(h)
  return h.photo
    ? `<img src="${esc(h.photo)}" alt="${esc(city)} ${esc(h.layout)} 房源照片" width="800" height="600" decoding="async"${eager ? '' : ' loading="lazy"'}>`
    : NO_PHOTO
}
export const tags = h => {
  const r = reno(h)
  return [r && `<span class="tag" data-stage="${r.stage}">${esc(r.name)}</span>`, !h.bus && h.walk != null && h.walk <= 5 && '<span class="tag">近车站</span>'].filter(Boolean).join('')
}
function cardInfo(h, featured = false) {
  const rent = h.kind === '租'
  const jpy = num(h.price / 1e4, 4)
  const { pref, city } = placeOf(h)
  const station = h.station ? esc(h.station.replace(/駅$/, '')) + '駅' : ''
  const minutes = h.bus || h.walk
  const age = ageOf(h)
  // 首页用：wide 是上亿的长价格；roomy 是地名短、放得下「步行」两个字的。
  const size = rent ? (h.price >= 1e6 ? ' monthly' : '') : h.price >= 1e8 ? ' wide' : ''
  const roomy = !h.bus && `${city || pref}${h.station}${minutes}`.length <= 9
  return `<p class="cost${size}">
      <span class="asking"><strong>${jpy}</strong>万日元${rent ? '/月' : ''}</span>
      <span class="estimate">${rmb(h)}</span>
    </p>
    <h3 class="route${roomy ? ' roomy' : ''}"><span class="district">${esc(featured ? city || pref : pref + ' ' + city)}</span><span>${station}</span>
      ${minutes != null ? `<span class="travel">${h.bus ? '巴士' : '<span class="offscreen">步行</span>'}${esc(minutes)}分钟</span>` : ''}
    </h3>
    <p class="layout"><span>${esc(h.layout)}</span><span>${num(h.size, featured ? 0 : 2)} m²</span>${age < 0 ? '' : `<span>${age ? `筑${age}年` : '新筑'}</span>`}</p>`
}
export const price = h => `<p class="price"><strong>${yen(h)}</strong><small>${yenUnit(h)}</small><span>${rmb(h)}</span></p>`
const kindLabel = h => `<span class="featured-kind">${h.kind}${h.demo ? ' 示例' : ''}</span>`
// fees：租房列表里多显示一行管理费、敷金、礼金。
export function card(h, { eager = false, fees = false } = {}) {
  const stage = reno(h)?.stage
  fees &&= h.fee != null
  return `<article class="pick listing${fees ? ' has-fees' : ''}"><a href="#${h.id}">
<div class="photo">${photo(h.large ? { ...h, photo: h.large } : h, eager)}${kindLabel(h)}${stage && stage !== 'done' ? `<span class="featured-kind stage">${stage === 'todo' ? '待翻新' : '翻新中'}</span>` : ''}</div>
${cardInfo(h, true)}${fees ? `<p class="layout fees"><span>管理费${num(h.fee / 1e4, 2)}万</span><span>敷${num(h.deposit, 1)} 礼${num(h.gift, 1)}</span></p>` : ''}
</a>${mounted('card', h)}</article>`
}
export const skeleton = Array(6).fill('<div class="pick wait" aria-hidden="true"><div class="photo"></div><b></b><b></b><b></b></div>').join('')
export const failed = '<div class="state"><h3>房源没有载入成功</h3><p>可能是网络中断。检查网络后再试一次。</p><button type="button" class="primary" data-retry>重新载入</button></div>'

document.addEventListener('error', e => {
  if (e.target.tagName === 'IMG') e.target.outerHTML = NO_PHOTO
}, true)
document.addEventListener('load', e => {
  const i = e.target
  if (i.tagName === 'IMG' && i.naturalWidth < i.naturalHeight * 1.15) i.classList.add('tall')
}, true)
