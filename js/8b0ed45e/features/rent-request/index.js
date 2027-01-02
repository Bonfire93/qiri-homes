/* 租房需求：填几项，生成一段可以发微信的话。有租房房源时，入口会改为直接看房源（见 search）。 */
import { $ } from '../../core/dom.js'
import { choose, formPage, lines, text } from '../../core/forms.js'
import { addPage } from '../../core/panel.js'

addPage(/^rent$/, () => formPage({
  title: '租房', intro: '填几项就行，不确定的可以空着。',
  form: text('t-area', '想住哪里', '区域或车站，如 池袋') + text('t-budget', '每月预算', '如 15 万日元以内')
    + choose('t-rooms', '户型', ['都可以', '单间', '1 室', '2 室', '3 室及以上']) + text('t-when', '什么时候入住', '如 4 月初'),
  update: () => { $('msg').value = lines('你好，我想在日本租房。', [['区域', 't-area'], ['每月预算', 't-budget'], ['户型', 't-rooms'], ['入住时间', 't-when']], '请帮我看看有没有合适的，谢谢。') },
}))
