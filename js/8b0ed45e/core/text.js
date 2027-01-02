/* 搜索用的文字归一：日文汉字与简体互通，搜“练马”能找到“練馬”。 */
const FOLD = {}
'亀龟両两並并円圆東东葉叶沢泽浜滨広广駅站栄荣桜樱楽乐歳岁氷冰渋涩湯汤溝沟瀬濑烏乌無无獨独県县稲稻綱纲綾绫総总緑绿練练蔵藏調调豊丰賀贺軒轩輪轮鉄铁錦锦鎌镰長长門门間间関关飾饰館馆馬马駒驹鮫鲛鳥鸟鴨鸭鶴鹤鷹鹰鷺鹭黒黑増增島岛徳德園园岡冈庫库恵惠戸户橋桥糸丝線线緩缓須须華华蓮莲見见車车辺边倉仓営营宮宫頭头淵渊芸艺拝拜舎舍伝传張张塚冢砕碎澀涩濱滨澤泽窪洼磯矶臨临鉢钵薬药師师塩盐軽轻湾湾検检聖圣専专経经団团図图霊灵縄绳陽阳寶宝歩步鐘钟飯饭雜杂雑杂階阶訪访學学國国區区會会氣气気气穀谷鶯莺糀曲櫻樱廣广榮荣縣县驛站龜龟壽寿勢势巣巢場场習习協协'
  .match(/../gu).forEach(p => { const [a, b] = [...p]; FOLD[a] = b })
const ALIAS = [['つくば', '筑波'], ['みなとみらい', '港未来'], ['りんかい', '临海'], ['いずみ野', '泉野']]
function fold(s) {
  let t = String(s ?? '').normalize('NFKC').toLowerCase()
  for (const [a, b] of ALIAS) t = t.split(a).join(b)
  return [...t].map(c => FOLD[c] || c).join('')
}

// 比 fold 更宽：片假名当平假名；自由が丘、自由之丘、自由丘算同一个。
export function loose(s) {
  let t = fold(String(s ?? '').replace(/(^|\s)お(?=[一-龥])/g, '$1御')).replace(/[\s・()（）]/g, '')
  t = t.replace(/([一-龥])[ヶケヵガがノのツつ之](?=[一-龥])/g, '$1')
  return t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
}
