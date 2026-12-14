export const modes=[
  ['ノーマル',0,1,1,2],
  ['ハード',1,2,2,3],
  ['ゲキムズ',1,2,3,4],
  ['ヘル',2,3,4,4],
  ['ガチ・ノーマル',2,3,4,5],
  ['ガチ・ハード',3,4,5,6],
  ['ガチ・ゲキムズ',4,5,6,7]
]
export const roundOf=q=>Math.floor(q/3)
export const hiragana=s=>s.normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
function csvRows(text){
  const rows=[]
  let row=[],value='',quoted=false
  for(let i=0;i<text.length;i++){
    const ch=text[i]
    if(ch==='"'){
      if(quoted&&text[i+1]==='"'){value+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&(ch===','||ch==='\n'||ch==='\r')){
      row.push(value.trim());value=''
      if(ch!==','){
        if(row.some(Boolean))rows.push(row)
        row=[]
      }
    }else value+=ch
  }
  if(quoted) throw Error('CSV の引用符が閉じていません')
  if(row.length||value)rows.push([...row,value.trim()])
  return rows
}
export function parseSheets(files){
  const byName=new Map()
  for(const file of files){
    const [header,...rows]=csvRows(file)
    const columns=['駅コード','駅名','読み','読み定数'].map(key=>header?.indexOf(key)??-1)
    if(columns.includes(-1))throw Error('CSV の列名を確認してください')
    for(const row of rows){
      const [code,name,kana,raw]=columns.map(i=>row[i])
      if(!code||!name||!kana||!raw||!/^\d+(\.\d+)?$/.test(raw))continue
      const level=Number(raw),answer=hiragana(kana)
      if(!/^[ぁ-ゖー]+$/.test(answer)||!Number.isFinite(level))continue
      if(!byName.has(name))byName.set(name,{name,answers:[],level})
      const item=byName.get(name)
      if(!item.answers.includes(answer))item.answers.push(answer)
    }
  }
  return [...byName.values()]
}
// Reserve the most restrictive round first. Each round has an extra
// station for a swap, even when consecutive rounds share the same level.
export function draw(stations,mode,random=Math.random){
  const seen=new Set(),rounds=[]
  for(let r=3;r>=0;r--){
    const low=modes[mode][r+1]
    const pool=stations.filter(s=>s.level>=low&&s.level<low+(r===3?.5:1)&&!seen.has(s.name))
    const n=r===3?2:4
    if(pool.length<n)throw Error('読み定数 '+low+' 台の駅が不足しています')
    rounds[r]=[]
    for(let j=0;j<n;j++){
      const [station]=pool.splice(Math.floor(random()*pool.length),1)
      seen.add(station.name)
      rounds[r].push(station)
    }
  }
  return rounds
}
