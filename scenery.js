// A low-resolution landscape with a moving perspective track. A world unit
// in the foreground covers progressively more pixels as its depth decreases.
const canvas=document.querySelector('canvas'), screen=canvas.getContext('2d',{alpha:false})
let g=screen,W,H,X,Y,layer,seed,track=0,clock=0,zone=0,playing=false,speed=0,still=false,paused=false
const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
function box(x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))
}
function line(x,y,u,v,c,size=1){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,size,size,c)
}
function oval(x,y,a,b,c){
  for(let j=-Math.floor(b);j<=b;j++){
    const dx=Math.round(a*Math.sqrt(1-j*j/(b*b)))
    box(x-dx,y+j,2*dx+1,1,c)
  }
}
function skyCloud(x,y,k){
  const lobes=[[-62,0,18],[-41,-8,24],[-19,-15,24],[4,-23,34],[28,-10,23],[46,-5,18],[60,0,12]]
  const colors=zone===3?['#b88eda','#ffbea9','#fff2bf']:['#86c6fc','#c6ebff','#fffef6']
  for(let j=0;j<3;j++){
    for(const [u,v,r] of lobes)oval(x+(u-j*1.5)*k,y+(v-3*j)*k,(r-j)*k,(r-4*j)*k*.84,colors[j])
    for(let n=0;n<24;n++){
      const a=rand()*126-64
      oval(x+a*k,y+(rand()*10-5-j*3)*k,(rand()*12+4)*k,rand()*4*k+1,colors[j])
    }
  }
  for(let n=0;n<25;n++)box(x+(rand()*165-95)*k,y+rand()*12*k,rand()*28*k,rand()*1.6,colors[n%3])
}
function ridge(y,height,scale,base,light){
  let jitter=0
  for(let x=0;x<W;x++){
    jitter=jitter*.78+rand()*1.8-.9
    const t=x/scale+height
    const top=Math.round(y-height*(.5+.22*Math.sin(t)+.14*Math.sin(t*2.6)+.08*Math.cos(t*5.7)+.035*Math.cos(t*13))+jitter)
    box(x,top,1,Y-top+1,base)
    if(Math.sin(t*6)+rand()>.55)box(x,top,1,rand()*4+1,light)
  }
}
function sail(x,y,k){
  box(x-7*k,y,15*k,2*k,'#275a86');box(x,y-17*k,1,17*k,'#39548a')
  for(let i=0;i<13*k;i++)box(x-2-i*.48,y-15*k+i,1+i*.48,1,'#fffdef')
  for(let i=0;i<10*k;i++)box(x+1,y-12*k+i,i*.58,1,'#fffbe5')
  box(x-5*k,y+3*k,9*k,1,'#a2f9ff')
}
function backdrop(){
  layer=document.createElement('canvas');layer.width=W;layer.height=H
  g=layer.getContext('2d')
  seed=12345
  const sky=zone===3?['#5147ac','#ed7e98','#ffdb85']:['#1362da','#26adf8','#b7efff']
  const grad=g.createLinearGradient(0,0,0,Y)
  sky.forEach((c,i)=>grad.addColorStop(i*.5,c))
  box(0,0,W,H,grad)
  for(let j=0;j<46;j++)box(rand()*W,60+rand()*Y*.66,rand()*40+5,1,'#ffffff33')
  skyCloud(.32*W,Y-44,.57);skyCloud(.65*W,Y-38,.5)
  skyCloud(W*.045,Y-68,1.42);skyCloud(W*.97,Y-79,1.64)
  skyCloud(W*.18,Y-52,.72);skyCloud(W*.79,Y-55,.86)
  if(zone===3)oval(.26*W,Y-34,24,24,'#ffeb98')
  ridge(Y-9,47,42,zone===3?'#9674b3':'#5aaadb','#9ccfee')
  ridge(Y-5,30,33,zone===3?'#725da1':'#398abb','#59a4cf')
  ridge(Y+3,19,27,zone===3?'#4d5091':'#1b7590','#289795')
  const sea=zone===2||!playing, dusk=zone===3
  for(let j=0;j<H-Y;j++){
    const z=j/(H-Y)
    const water=sea?Math.max(0,X*.94-z*W*.91+Math.sin(z*17)*W*.033):0
    box(0,Y+j,W,1,dusk?['#eb9e58','#c88050','#aa6457'][Math.floor(z*2.98)]:['#acd954','#94d63c','#65c541','#49af4b'][Math.floor(z*3.99)])
    box(0,Y+j,water,1,z<.08?'#1d95db':z<.22?'#0ab1e4':'#22d7e2')
    for(let n=0;n<W/6;n++){
      let a=rand()*W
      box(a,Y+j,1+rand()*(2+z*9),1,a<water?(rand()>.7?'#ebffff':'#77e6ff99'):(rand()<.5?'#fffc683a':'#12485524'))
    }
    if(water)box(water-3,Y+j,5,1,'#ffedaf')
  }
  if(sea){sail(W*.07,Y+13,.7);sail(W*.254,Y+6,.45)}
  for(let n=0;n<W/9;n++){
    let x=rand()*W
    if(sea&&x<X*.96)continue
    const y=Y+rand()*8
    oval(x,y-3,9,5,dusk?'#434670':'#217562')
    if(rand()<.55){
      box(x,y-6,9,7,'#fff1c2');box(x+6,y-6,4,7,'#bbb4a2');box(x+2,y-4,2,3,'#306690')
      for(let i=0;i<4;i++)box(x+2-i,y-10+i,5+i*2,1,n%2?'#275082':'#e25838')
    }
  }
  g=screen
}
function fit(){
  H=innerHeight>innerWidth?448:344
  W=Math.min(1400,Math.round(H*innerWidth/innerHeight));X=W/2;Y=Math.round(H*(playing?.49:.55))
  canvas.width=W;canvas.height=H;screen.imageSmoothingEnabled=false
  backdrop()
}
const trees=[]
for(let n=0;n<6;n++){
  seed=n+63
  const sprite=document.createElement('canvas');sprite.width=80;sprite.height=108
  g=sprite.getContext('2d');trees.push(sprite)
  const shades=n<3?['#104454','#096059','#0c8553','#4dbc40','#a2db38']:['#292d56','#40416c','#63527c','#a45d6c','#f8955f']
  box(36,45,8,63,'#422e3d');box(37,65,2,43,'#8c5c42')
  for(let i=0;i<24;i++){
    const y=67-i*2.2,x=40+(rand()-.5)*Math.min(48,y*.97)
    const r=8+rand()*9
    oval(x,y,r,r,shades[0]);oval(x-1,y-3,r-1,r-1,shades[1])
    for(let j=0;j<42;j++){
      let a=rand()*6.28,dist=rand()*r
      let u=Math.cos(a)*dist,v=Math.sin(a)*dist
      oval(x+u,y+v,rand()*3+1,rand()*2+1,shades[Math.max(0,Math.min(4,Math.round(1.7-(v+u*.55)/r*2+rand()*.8)))])
    }
  }
}
g=screen
function tree(x,y,k,n){
  oval(x,y,28*k,4*k,zone===3?'#643357':'#268447')
  g.drawImage(trees[n%3+(zone===3?3:0)],Math.round(x-40*k),Math.round(y-108*k),Math.ceil(80*k),Math.ceil(108*k))
}
function center(d){
  return X+(playing&&d>0?Math.sin(track*.13+3.5*(1-d))*Math.min(X*.35,130)*Math.min(1,d*4)*(1-d)**2:0)
}
function way(){
  const depth=H-Y
  for(let j=1;j<=depth;j++){
    const d=j/depth,y=Y+j,x=center(d),k=d*Math.min(W*.55,218)
    const a=Math.floor(11/d+track*1.06)
    box(x-k*.86,y,k*1.72,1,a%2?'#92828a':'#817484')
    for(let t=0;t<10;t++)box(x+(((a*193+j*7+t*31)%121)/70-.86)*k,y,1+2*d,1,t%2?'#615972':'#cbb4a1')
    if((11/d+track*1.06)%2<1.18){
      box(x-k*.7,y,k*1.4,1,(11/d+track*1.06)%2<.34?'#553940':'#965844')
      box(x-k*.67,y,k*1.34,1,(11/d+track*1.06)%2>1?'#e2975e':'#744537')
    }
    for(const dir of [-1,1]){
      const u=x+dir*k*.465
      box(u-k*.065,y,k*.13+1,1,'#202644')
      box(u-k*.04,y,k*.08+1,1,'#8289a2')
      box(u-k*.035,y,k*.042+1,1,'#fff4ce')
    }
  }
}
// Repeated objects move toward the viewer using the reciprocal of distance.
function objects(){
  const depth=H-Y, span=Math.min(W*.55,218)
  let prev
  for(let i=24;i>=0;i--){
    const d=1/(i*.6+1.04-(track*.16%1)*.6)
    const x=center(d),y=Y+d*depth
    const u=x+d*span*(1.55+.29*Math.sin((i-Math.floor(track*.16))*12.1))
    const id=300+((i-Math.floor(track*.16))%3)
    {
      tree(u+span*d*.42,y,d*1.65,id)
      if((playing&&zone!==2)||d>.65)tree(x-d*span*(2.12+.52*Math.cos((i-Math.floor(track*.16))*5)),y,d*(zone===1?1.85:.85),id+1)
      if(zone===1){
        tree(x-d*span*1.28,y,d*1.54,id+2);tree(x+d*span*1.16,y,d*1.84,id+2)
      }
    }
    const px=x+d*span*1.16,py=y-263*d
    if(prev){
      for(const delta of [-17,16]){
        let last=prev.x+delta*prev.d,v=prev.y
        for(let j=1;j<=12;j++){
          const t=j/12,xx=prev.x*(1-t)+(px+delta*d)*t
          const yy=prev.y*(1-t)+py*t+Math.sin(t*Math.PI)*10*d
          line(last,v,xx,yy,'#1e3658');last=xx;v=yy
        }
      }
    }
    prev={x:px,y:py,d}
    box(px-4*d,py-7*d,d*8,270*d,'#263354');box(px-3*d,py-6*d,d*2,d*267,'#956453')
    box(px-22*d,py+6*d,44*d,5*d,'#2b3653')
    for(let dx of [-17,16]){box(px+(dx-2)*d,py,5*d,7*d,'#2b3653');box(px+(dx-2)*d,py,4*d,2*d,'#ffecd0')}
    for(const side of [-1,1]){
      const p=x+side*d*span*.98
      box(p-3*d,y-22*d,6*d,22*d,'#364963');box(p-3*d,y-22*d,4*d,15*d,'#fff1d4');box(p-3*d,y-18*d,6*d,4*d,'#df5032')
    }
  }
  seed=354
  for(let i=0;i<630;i++){
    const d=1/(1+(rand()*2.4+2.4-track*.102%2.4)%2.4)
    const y=Y+depth*d,x=center(d)+(rand()>.5?-1:1)*(.9*span+rand()*W*.9)*d
    if(x<0||x>W||((zone===2||!playing)&&x<X&&d<.47))continue
    const h=d*(rand()*14+3)
    line(x,y,x+2*d,y-h,zone===3?'#98505a':i%3?'#2b9543':'#c4df35',Math.ceil(d*2))
    if(i%4===0){
      box(x,y-h,5*d,4*d,i%8?'#fffde8':'#ffce28');box(x+d,y-h+d,2*d,2*d,'#ff9139')
    }
  }
}
function render(){
  g.drawImage(layer,0,0)
  for(let i=0;i<5;i++){
    let x=(W*(.08+i*.168)+clock*3)%W,y=Y*(.38+.1*Math.sin(i*5+clock*.5))
    for(const dir of [-1,1])line(x,y,x+dir*5,y-2-Math.sin(clock*3+i)*2,'#fffef2')
  }
  way();objects()
  if(playing&&!still){
    seed=358
    for(let i=0;i<36;i++){
      const a=rand()*6.28, r=(.25+((rand()+clock*(1.6+speed))%1)*.48)
      if(Math.abs(Math.sin(a))<.4||r>.42)line(X+Math.cos(a)*W*r,Y+Math.sin(a)*H*r,X+Math.cos(a)*W*(r+.055),Y+Math.sin(a)*H*(r+.055),'#ffffff65')
    }
  }
}
let last=0
function tick(t){
  if(!paused&&!still&&t-last>=(playing?16:45)){
    const dt=Math.min(.055,(t-last)*.001)
    clock+=dt
    if(playing)track+=dt*(4+speed*4)
    render();last=t
  }
  requestAnimationFrame(tick)
}
export function scene(on,round=0,reduce=false){
  playing=on;zone=round;still=reduce;paused=false;track=0;speed=0;fit();render()
}
export function motion(value,stop){speed=value;paused=stop}
window.addEventListener('resize',()=>{fit();render()})
scene(false)
requestAnimationFrame(tick)
