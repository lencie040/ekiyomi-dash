import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {modes,parseSheets,draw,hiragana} from './game.js'
const db=parseSheets(['sr','shitetsu'].map(n=>readFileSync(new URL(n+'.csv',import.meta.url),'utf8')))
console.log(db.length+' 駅')
assert.equal(hiragana(' ﾐｭｽﾞﾀﾝ '),'みゅずたん')
assert.deepEqual(parseSheets(['\uFEFF駅コード,駅名,読み,読み定数\r\n0,AAA,えー,0.0\r\n,BBB,びー,2\r\n1,CCC,しー,\n2,DDD,でぃー,x']).map(s=>s.name),['AAA'])
for(const [i,[name,...levels]] of modes.entries()){
  for(let j=0;j<1000;j++){
    const deck=draw(db,i)
    assert.equal(new Set(deck.flat().map(x=>x.name)).size,14)
    deck.forEach((group,r)=>{
      assert.equal(group.length,r===3?2:4)
      group.forEach(s=>assert.ok(s.level>=levels[r]&&s.level<levels[r]+(r===3?.5:1)))
    })
  }
  console.log(name+' OK')
}
