/* 出租出售：业主填房子情况，生成咨询文案。#let、#sell 是直接指定出租或出售的链接。 */
import { $ } from '../../core/dom.js'
import { choose, formPage, lines, text } from '../../core/forms.js'
import { addPage } from '../../core/panel.js'

const INTENT = { let: '出租', sell: '出售' }
addPage(/^(owner|let|sell)$/, id => {
  const intent = INTENT[id]
  return formPage({
    title: intent || '出租出售', intro: '填一下房子的基本情况，方便我们了解你的需求。',
    form: (intent ? '' : choose('t-want', '打算', ['出售', '出租', '还没决定，先问问价格']))
      + text('t-area', '房子在哪里', '区域或车站，不用写门牌')
      + text('t-layout', '户型和面积', '如 2LDK，55 ㎡')
      + choose('t-now', '现在的状况', ['空着', '自己在住', '租客在住']),
    update: () => {
      const want = intent || $('t-want').value
      const target = want === '出租' ? '月租' : want === '出售' ? '售价' : '价格'
      $('msg').value = lines(`你好，我在日本有套房子，想咨询${want === '出租' || want === '出售' ? want : '估价'}。`,
        [['位置', 't-area'], ['户型和面积', 't-layout'], ['现状', 't-now']], `请问大概的${target}是多少？需要准备哪些资料？`)
    },
  })
})
