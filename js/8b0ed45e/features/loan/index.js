/* 住宅ローン：按每月还款额固定的方式估算。从某套房源打开时，自动带入它的价格。 */
import { JPY_TO_RMB } from '../../core/config.js'
import { $ } from '../../core/dom.js'
import { num } from '../../core/format.js'
import { formPage, number } from '../../core/forms.js'
import { mount } from '../../core/hub.js'
import { byId } from '../../core/listings.js'
import { addPage } from '../../core/panel.js'

const RESULT = '<section class="loan-out" aria-live="polite"><p>每月约还</p><p class="price"><strong id="l-month"></strong><small>日元</small><span id="l-rmb"></span></p><dl><div><dt>贷款金额</dt><dd id="l-sum"></dd></div><div><dt>首付</dt><dd id="l-down"></dd></div><div><dt>利息合计</dt><dd id="l-interest"></dd></div></dl></section><p class="fine">2% 只是示例利率，请改成银行给你的利率。能不能贷、能贷多少以银行审查为准。管理费、修缮基金和税费不在内。</p>'

function update() {
  const v = ['price', 'down', 'rate', 'years'].map(k => $('t-' + k))
  const ok = v.every(x => x.checkValidity())
  const [cost, down, rate, years] = v.map(x => +x.value)
  const sum = cost * 1e4 * (1 - down / 100), n = years * 12, i = rate / 1200
  const month = i ? sum * i / (1 - (1 + i) ** -n) : sum / n
  const wan = x => ok ? `${num(x / 1e4)} 万日元` : '请检查填写的数字'
  $('l-month').textContent = ok ? num(month) : '－'
  $('l-rmb').textContent = ok ? `约 ${num(month * JPY_TO_RMB)} 元人民币` : ''
  $('l-sum').textContent = wan(sum); $('l-down').textContent = wan(cost * 1e4 - sum); $('l-interest').textContent = wan(month * n - sum)
}
addPage(/^loan$/, (id, from) => {
  const home = byId(from)
  return formPage({
    title: '住宅ローン', intro: '按每月还款额固定的方式估算。',
    form: (home ? `<p class="from">按 #${home.id} 的价格计算，<a href="#${home.id}">回到这套房源</a></p>` : '')
      + number('t-price', '房价（万日元）', home ? home.price / 10000 : 5000, 1, 1000000, 'any') + number('t-down', '首付（%）', 20, 0, 99, 'any')
      + number('t-rate', '年利率（%）', 2, 0, 20, 'any') + number('t-years', '还款年数', 35, 1, 50, 1),
    after: RESULT, update,
  })
})
mount('detail-price', h => h.kind === '售' ? '<p><a class="calc" href="#loan">算算每月还多少</a></p>' : '')
