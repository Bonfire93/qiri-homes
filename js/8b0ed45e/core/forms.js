/* 小表单页的公共部分：输入框、发送框，以及整页的骨架。租房需求、出租出售、贷款计算共用。 */
import { $ } from './dom.js'
import { howToSend, wechatLine } from './inquiry.js'

const field = (id, label, control) => `<label for="${id}"><span>${label}</span>${control}</label>`
export const text = (id, label, hint) => field(id, label, `<input id="${id}" autocomplete="off" placeholder="${hint}">`)
export const number = (id, label, value, min, max, step) => field(id, label, `<input id="${id}" type="number" inputmode="decimal" value="${value}" min="${min}" max="${max}" step="${step}" required>`)
export const choose = (id, label, list) => field(id, label, `<select id="${id}">${list.map(x => `<option>${x}</option>`).join('')}</select>`)
export const sendBox = () => `<section class="ask"><h3>发给我们</h3><p>${howToSend()}</p>
<textarea id="msg" readonly rows="6" aria-label="咨询文案"></textarea><button type="button" class="primary" data-copy="msg">复制文案</button>
${wechatLine()}</section>`
// 把填过的内容拼成一段话，没填的跳过。
export const lines = (first, rows, last) => [first, ...rows.map(([k, id]) => $(id).value.trim() && `${k}：${$(id).value.trim()}`).filter(Boolean), last].join('\n')

// 返回 addPage 需要的内容。update 在打开时和每次输入后运行。
export const formPage = ({ title, intro, form, after = sendBox(), update }) => ({
  title,
  body: `<div class="tool"><h2 id="detail-title">${title}</h2><p>${intro}</p><form id="tool-form" class="tool-form">${form}</form>${after}</div>`,
  ready() {
    $('tool-form').oninput = update
    $('tool-form').onsubmit = e => e.preventDefault()
    update()
  },
})
