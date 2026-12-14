import {modes,draw,parseSheets,hiragana,roundOf} from './game.js'
import {scene,motion} from './scenery.js'
const $=id=>document.getElementById(id)
const modal=$('modal'), field=$('answer'), content=$('content')
const zones=['草原','森林','海岸','夕焼け']
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ekiyomi-'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('ekiyomi-'+key,JSON.stringify(value))}catch{}}
const prefs={mode:0,time:15,sound:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,auto:false,...read('settings',{})}
const scores=read('scores',{})
const rule=()=>prefs.time?prefs.time+'秒':'時間無制限'
let stations=[],run=null,phase='home',audio,transition,notice,composing=false,imeEnded=-Infinity
function chime(notes=[640],len=.09){
  if(!prefs.sound||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    notes.forEach((hz,i)=>{
      const t=audio.currentTime+i*len*.82,o=audio.createOscillator(),gain=audio.createGain()
      o.type='triangle';o.frequency.value=hz;gain.gain.setValueAtTime(.0001,t)
      gain.gain.linearRampToValueAtTime(.18,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+len*1.8)
      o.connect(gain);gain.connect(audio.destination);o.start(t);o.stop(t+len*2)
    })
  }catch{}
}
function settingsChanged(){
  save('settings',prefs)
  document.body.classList.toggle('muted',!prefs.sound)
  $('volume').setAttribute('aria-pressed',prefs.sound)
  $('volume').title=prefs.sound?'効果音をオフ':'効果音をオン'
}
function setMode(n){
  prefs.mode=(n+modes.length)%modes.length
  const [name,...levels]=modes[prefs.mode]
  $('mode').textContent=name
  $('mode').classList.toggle('long',name.length>=7)
  $('route').innerHTML='<span>読み定数</span>'+levels.map(v=>'<b>'+v+'</b>').join('<svg aria-hidden="true"><use href="#arrow"/></svg>')
  settingsChanged()
}
function popup(title,html,canClose=true){
  $('heading').textContent=title;content.innerHTML=html;$('close').hidden=!canClose
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
modal.oncancel=e=>{if($('close').hidden)e.preventDefault()}
modal.onclick=e=>{
  if(e.target!==modal||$('close').hidden)return
  const rect=modal.getBoundingClientRect()
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)modal.close()
}
$('volume').onclick=()=>{prefs.sound=!prefs.sound;settingsChanged();chime()}
$('prev').onclick=()=>{setMode(prefs.mode-1);chime([440])}
$('next').onclick=()=>{setMode(prefs.mode+1);chime([660])}
$('mode').onclick=()=>{
  chime()
  popup('モード選択',modes.map(([name,...levels],i)=>'<button class="option '+(prefs.mode===i?'selected':'')+'" data-mode="'+i+'">'+name+'<span>'+levels.join(' → ')+'</span></button>').join('')+
  '<small>左から第1〜第4ラウンドの読み定数です。最後の1問は各定数帯の前半から出題します。</small>')
  content.querySelectorAll('.option').forEach(b=>b.onclick=()=>{setMode(+b.dataset.mode);chime([523,784]);modal.close()})
}
$('settings').onclick=()=>{
  chime()
  popup('設定','<label>1問の制限時間<select id="limit">'+[8,15,25,45,0].map(v=>'<option value="'+v+'" '+(prefs.time===v?'selected':'')+'>'+(v?v+'秒':'無制限')+'</option>').join('')+'</select></label>'+
    '<label>効果音<input type="checkbox" id="soundSetting"></label>'+
    '<label>動きを減らす<input type="checkbox" id="reduce"></label><small>背景の移動と駅名の拡大を止めます。</small>'+
    '<label>正解したら自動で次へ<input type="checkbox" id="auto"></label><small>読みが一致すると、回答ボタンを押さずに進めます。</small>'+
    '<button class="primary" id="accept">決定</button>')
  for(const [id,key] of [['soundSetting','sound'],['reduce','reduce'],['auto','auto']]){
    $(id).checked=prefs[key]
    $(id).onchange=e=>{prefs[key]=e.target.checked;settingsChanged();if(key==='reduce')scene(false,0,prefs.reduce);chime()}
  }
  $('limit').onchange=e=>{prefs.time=+e.target.value;settingsChanged()}
  $('accept').onclick=()=>{chime();modal.close()}
}
$('guide').onclick=()=>{
  chime()
  popup('遊び方','<h3>駅の読みをひらがなで回答</h3><p>駅名が迫ってくる間に、読みを入力して「回答」か Enter で送信。変換中は確定してから送信してください。時間内なら何度でも答え直せます。</p>'+
  '<h3>全10問、4ラウンド</h3><p>草原で3問、森林で3問、海岸で3問、夕焼けで最後の1問。読み定数が 2 なら 2.0〜2.9、最後の1問だけは 2.0〜2.4 です。</p>'+
  '<h3>空欄で回答すると駅を入れ替え</h3><p>各ラウンドで1回だけ、同じ定数帯の別の駅に変更できます。制限時間もリセット。時間切れになると、その場でゲーム終了です。</p>'+
  '<small>現在の設定　'+rule()+' ／ Esc で一時停止<br>星陽ワールド　SR・私鉄　計 '+stations.length+' 駅</small>')
}
$('records').onclick=()=>{
  chime()
  popup('ベスト記録','<small>1問 '+rule()+' ／ 正解数が同じ場合は合計回答時間で比較</small>'+modes.map(([name],i)=>{
    const s=scores[i+'-'+prefs.time]
    return '<div class="row">'+name+'<span>'+(s?s.count+'問　'+s.sec.toFixed(1)+'秒':'—')+'</span></div>'
  }).join('')+'<small>このブラウザにモード・制限時間別で保存されます。</small>')
}
async function load(){
  $('loading').textContent='駅データを読込中…'
  try{
    const files=await Promise.all(['sr','shitetsu'].map(async name=>{
      const response=await fetch('./'+name+'.csv',{cache:'no-store',signal:AbortSignal.timeout?.(15000)})
      if(!response.ok)throw Error('読み込み失敗')
      return response.text()
    }))
    stations=parseSheets(files)
    if(!stations.length)throw Error('駅データが空です')
    $('start').disabled=false;$('loading').textContent=''
  }catch{
    $('loading').innerHTML='駅データを取得できません。<button>再試行</button>'
    $('loading').querySelector('button').onclick=load
  }
}
function say(message='',type='',ms=0){
  clearTimeout(notice)
  $('toast').className=type;$('toast').textContent=message
  if(ms)notice=setTimeout(()=>say(),ms)
}
function current(){return run.deck[roundOf(run.q)][run.q%3]}
function fit(){
  const view=window.visualViewport
  const h=view?.height||innerHeight
  $('play').style.height=h+'px';$('play').style.top=(view?.offsetTop||0)+'px'
  $('play').classList.toggle('compact',h<595)
  if(!run||run.q>9)return
  const w=$('question').clientWidth
  const nameLength=[...current().name].length
  $('sign').style.fontSize=Math.min(128,h*.185,w*.92/Math.max(3.9,nameLength*1.05+1.08))+'px'
  const size=$('sign').offsetWidth
  if(size>w*.96)$('sign').style.fontSize=parseFloat($('sign').style.fontSize)*w*.96/size+'px'
}
window.visualViewport?.addEventListener('resize',fit)
window.visualViewport?.addEventListener('scroll',fit)
window.addEventListener('resize',fit)
function focus(){field.focus({preventScroll:true})}
function start(){
  let deck
  try{deck=draw(stations,prefs.mode)}catch(error){popup('出題できません','<p>'+error.message+'</p>');return}
  modal.close()
  run={deck,q:0,log:[],elapsed:0,spent:0,swapped:false}
  $('play').hidden=false;$('home').hidden=true
  chime([523,659,784,1046],.14)
  newQuestion(false)
}
function newQuestion(swapped){
  const r=roundOf(run.q)
  if(!swapped&&run.q%3===0){
    run.swapped=false
    scene(true,r,prefs.reduce)
  }
  field.value='';composing=false;$('sign').classList.remove('burst')
  $('round').textContent=(r===3?'最終': 'R'+(r+1))+'　'+zones[r]
  $('progress').textContent=(run.q+1)+' / 10'
  $('steps').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(run.q===i?'current':run.q>i?'done':'')+'"></i>').join('')
  $('station').textContent=current().name
  $('stripe').style.background=['#00ac83','#358e43','#168bdb','#ff7530'][r]
  $('replace').disabled=run.swapped
  $('replace').querySelector('span').textContent=run.swapped?'このラウンドは入れ替え済み':'入れ替え　残り1回'
  say(swapped?'駅を入れ替えました':run.q%3===0?(r===3?'最後の1問！':'第'+(r+1)+'ラウンド　'+zones[r]):'','',900)
  fit();focus()
  phase='playing';run.spent=0;run.since=performance.now();run.warning=4
  paint(0)
  if(document.hidden)pause()
}
function paint(ms){
  const ratio=prefs.time?Math.min(1,ms/(prefs.time*1000)):Math.min(1,ms/20000)
  const left=prefs.time-ms/1000
  $('bar').style.width=(prefs.time?(1-ratio)*100:100)+'%'
  $('bar').style.background=!prefs.time||left>5?'#44efbd':left>3?'#ffcf24':'#ff5c44'
  $('seconds').textContent=prefs.time?Math.max(0,left).toFixed(1)+'s':'∞'
  const startScale=innerWidth<620&&current().name.length>=7?.74:.53
  $('sign').style.transform='scale('+(prefs.reduce?.9:startScale+(1-startScale)*ratio**1.36)+')'
  motion(ratio,false)
  if(prefs.time&&left>0&&Math.ceil(left)<run.warning){run.warning=Math.ceil(left);chime([370],.07)}
}
function spent(){return run.spent+performance.now()-run.since}
function tick(){
  if(phase==='playing'){
    const ms=spent()
    if(prefs.time&&ms>=prefs.time*1000)finish(false)
    else paint(ms)
  }
  requestAnimationFrame(tick)
}
function swap(){
  if(phase!=='playing')return
  if(run.swapped){say('読みを入力してください','',1200);focus();return}
  const ms=spent()
  if(prefs.time&&ms>=prefs.time*1000)return finish(false)
  const deck=run.deck[roundOf(run.q)]
  run.elapsed+=ms;run.swapped=true
  run.log.push({...current(),state:'swap'})
  deck[run.q%3]=deck.at(-1)
  chime([660,494,784]);newQuestion(true)
}
function submit(auto=false){
  if(phase!=='playing'||composing)return
  const ms=spent()
  if(prefs.time&&ms>=prefs.time*1000)return finish(false)
  const answer=hiragana(field.value)
  if(!answer){if(!auto)swap();return}
  if(!current().answers.includes(answer)){
    if(!auto){
      say('もう一度！','error',800);chime([220,165]);focus();field.select()
    }
    return
  }
  phase='correct'
  if(!prefs.reduce){
    $('sign').classList.add('burst')
    for(let n=0;n<22;n++){
      const spark=document.createElement('i'),a=n*2.4
      spark.className='spark';spark.style.background=['#ffde28','white','#43ffd4'][n%3]
      spark.style.setProperty('--x',Math.cos(a)*(24+n)+'vw')
      spark.style.setProperty('--y',Math.sin(a)*(20+n)+'vh')
      $('play').append(spark);setTimeout(()=>spark.remove(),600)
    }
  }
  run.elapsed+=ms
  run.log.push({...current(),state:'ok'})
  say('正解！　'+answer,'ok');chime([784,1046,1318])
  field.value=''
  transition=setTimeout(()=>{
    run.q++
    if(run.q===10)finish(true)
    else newQuestion(false)
  },570)
}
field.addEventListener('compositionstart',()=>{composing=true})
field.addEventListener('compositionend',()=>{
  composing=false;imeEnded=performance.now()
  if(prefs.auto)submit(true)
})
field.addEventListener('input',e=>{
  if(phase==='correct')field.value=''
  if(prefs.auto&&!e.isComposing)submit(true)
})
field.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.repeat||e.isComposing||composing||e.keyCode===229)){
    if(e.repeat)e.preventDefault()
    return
  }
})
let pointerAt=-Infinity
$('submit').onpointerdown=()=>{pointerAt=performance.now()}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(performance.now()-imeEnded>70||performance.now()-pointerAt<400)submit()
}
$('replace').onclick=swap
$('start').onclick=start
function pause(){
  if(phase!=='playing')return
  run.spent=spent()
  if(prefs.time&&run.spent>=prefs.time*1000)return finish(false)
  phase='paused';motion(0,true);field.blur()
  popup('一時停止','<p>'+modes[prefs.mode][0]+'　'+(run.q+1)+'問目 ／ 全10問</p><button id="resume" class="primary">つづける</button><button class="secondary" id="quit">タイトルへ戻る</button>',false)
  $('resume').onclick=()=>{
    modal.close();focus();chime();run.since=performance.now();phase='playing'
  }
  $('quit').onclick=home
}
$('pause').onclick=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function finish(clear){
  phase='result';clearTimeout(transition)
  if(!clear){
    run.elapsed+=prefs.time*1000
    run.log.push({...current(),state:'miss'})
  }
  motion(0,true);say();field.blur()
  chime(clear?[523,659,784,1046,784,1318]:[440,392,330,262],.16)
  const key=prefs.mode+'-'+prefs.time,sec=run.elapsed/1000,previous=scores[key]
  const best=!previous||previous.count<run.q||(previous.count===run.q&&previous.sec>sec)
  if(best){scores[key]={count:run.q,sec};save('scores',scores)}
  popup(clear?'全問正解！':'時間切れ',
    '<div class="result">'+run.q+' / 10</div>'+
    '<small style="text-align:center">'+modes[prefs.mode][0]+'　合計 '+sec.toFixed(1)+' 秒'+(best?'　★ ベスト記録':'')+'</small>'+
    '<div class="review"></div><button class="primary" id="retry">もう一度</button><button class="secondary" id="back">タイトルへ戻る</button>',false)
  const list=content.querySelector('.review')
  for(const s of run.log){
    const row=document.createElement('div')
    row.innerHTML='<span></span><b></b><small></small>'
    row.firstChild.textContent={ok:'○',miss:'×',swap:'⇄'}[s.state]
    row.firstChild.className=s.state
    row.children[1].textContent=s.name
    row.lastChild.textContent=s.answers.join(' / ')+'　'+s.level.toFixed(1)
    list.append(row)
  }
  list.scrollTop=list.scrollHeight
  $('retry').onclick=start;$('back').onclick=home
}
function home(){
  phase='home';clearTimeout(transition);run=null;modal.close()
  $('play').hidden=true;$('home').hidden=false;scene(false,0,prefs.reduce)
}
document.addEventListener('keydown',e=>{
  if(e.isComposing||composing||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  if(modal.open)return
  if(phase==='playing'&&e.key==='Escape'){e.preventDefault();pause()}
  if(phase!=='home')return
  if(e.key==='ArrowRight')$('next').click()
  if(e.key==='ArrowLeft')$('prev').click()
  if(e.key==='Enter'&&e.target===document.body)$('start').click()
})
setMode(prefs.mode);scene(false,0,prefs.reduce);load();requestAnimationFrame(tick)
