import menu from './menu.json';
import {createScene,limit,smooth} from './scene.js';

const one=selector=>document.querySelector(selector);
const assets=JSON.parse(one('#assets').textContent);
one('#assets').remove();
const items=menu.items;
const stage=one('.stage'),canvas=one('#world'),block=one('#block'),card=one('#card');
const list=one('#list'),detail=one('#detail'),toggle=one('#motion');
const copy=one('.copy'),speech=one('#quip'),art=one('#art');
const fonts=document.fonts;
const measure=document.createElement('canvas').getContext('2d');
const numbers=i=>String(i).padStart(2,'0');
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const smallHeight=matchMedia('(max-height: 600px) and (orientation: landscape)');
const images=items.map(item=>{
  const img=new Image();
  img.alt=item.alt;img.decoding='async';
  img.src=assets['food/'+item.image.split('/').pop().split('.')[0]];
  return img;
});
block.src=assets.block;
const words=items.map(()=>0);
let scene,unit,rect,arrival=0,ready=false,request=0,prevTime=0;
let active=-2,current,highlight=0,px=0,py=0,toX=0,toY=0;
let reduce=systemMotion.matches;
const first=1.1,step=.88,run=first+(items.length-.18)*step;
const at=i=>i<0?0:(first+step*(i+.32))*unit;
const selected=x=>x<first?-1:Math.min(items.length-1,Math.floor((x-first)/step));
function measureText(s,space=.012){
  measure.font='100px Bang';
  return measure.measureText(s).width/100+s.length*space;
}
function scaleText(){
  if(active<0)return;
  const tall=rect.vertical,available=tall?87:39.1;
  const names=copy.querySelectorAll('h2 span');
  names.forEach((span,i)=>{
    const big=names.length===1;
    const size=Math.min(big?13:(i===0?7.5:9.15),39.1/measureText(span.textContent))*(available/39.1);
    const cap=big?25:14;
    span.style.setProperty('--fs',size+'cqw');
    span.style.setProperty('--limit',(tall?cap*.61:cap)+'cqh');
  });
  const line=items[active].slogans[words[active]];
  speech.style.setProperty('--sz',Math.min(tall?7.4:3.85,(tall?61:30)/measureText(line,.016))+'cqw');
  speech.querySelector('span').textContent=line;
}
function setItem(i){
  const exchange=active>=0&&i>=0&&scene&&!reduce;
  active=i;
  document.body.dataset.order=i;
  card.hidden=one('.foot').hidden=i<0;
  if(i<0)return;
  const d=items[i];
  card.style.setProperty('--tint',d.paper);
  card.style.setProperty('--accent',d.accent);
  if(!scene)card.style.setProperty('--art','url("'+images[i].src+'")');
  copy.querySelector('.line span').textContent=d.subtitle||d.chapter;
  copy.querySelector('h2').replaceChildren(...d.title.map(line=>{
    const span=document.createElement('span');span.textContent=line;return span;
  }));
  copy.querySelector('p').textContent=d.description;
  one('#num').textContent=numbers(i+1);
  one('#prev').setAttribute('aria-label',i?'Previous sandwich':'Back to the truck');
  const next=one('#next');
  next.setAttribute('aria-label',i===items.length-1?'Replay truck entrance':'Next sandwich');
  next.querySelector('use').setAttribute('href',i===items.length-1?'#repeat':'#arrow');
  [...one('#progress').children].forEach((tick,k)=>tick.className=k<i?'fill':k===i?'fill current':'');
  art.setAttribute('aria-label','Enlarge '+d.name+' illustration');
  scaleText();
  one('#announce').textContent=d.name+'. '+d.slogans[words[i]]+' '+(i+1)+' of '+items.length+'.';
  card.classList.toggle('exchange',!!exchange);
  card.classList.remove('appear');void card.offsetWidth;card.classList.add('appear');
}
function layout(){
  const w=stage.clientWidth,h=stage.clientHeight;
  const old=unit,progress=scrollY/(unit||h);
  unit=document.documentElement.clientHeight;
  document.documentElement.style.setProperty('--run',String(run*unit)+'px');
  const vertical=w/h<1.04;
  let height=vertical?.735:smallHeight.matches?.66:.692;
  let width=vertical?Math.min(.9,.59*h/w):Math.min(.90,1.76*h/w);
  if(vertical)height=Math.min(height,1.94*w/h);
  rect={width,height,vertical};
  card.style.width=width*100+'%';card.style.height=height*100+'%';
  card.classList.toggle('vertical',vertical);
  scaleText();scene?.resize();
  if(old&&Math.abs(unit-old)>1)window.scrollTo({top:progress*unit,behavior:'instant'});
  if(ready)invalidate();
}
function invalidate(){
  if(!request)request=requestAnimationFrame(draw);
}
function draw(now){
  request=0;
  if(!ready)return;
  const elapsed=prevTime?limit(now-prevTime,0,60):0;prevTime=now;
  const goal=scrollY/unit;
  if(current===undefined||reduce||!scene)current=goal;
  else current+=limit(goal-current,-1.55,1.55)*(1-Math.exp(-elapsed/65));
  if(Math.abs(current-goal)<.0015)current=goal;
  const next=selected(current);
  if(next!==active)setItem(next);
  const slide=reduce||!scene?(active>=0?1:0):current;
  // Integrate from the first painted frame so shader setup doesn't eat
  // the entrance. An early scroll eases the truck into place sooner.
  arrival=reduce||!scene?1:limit(Math.max(arrival+elapsed/1870,smooth(0,.82,slide)));
  const arrive=1-(1-arrival)**3.05;
  const alpha=1-smooth(.05,.47,slide);
  stage.style.setProperty('--intro',alpha);
  stage.style.setProperty('--cue',1-smooth(.018,.29,slide));
  one('#start').hidden=slide>.3;
  if(reduce){px=py=0}
  else {
    px+=(toX-px)*(1-Math.exp(-elapsed/108));
    py+=(toY-py)*(1-Math.exp(-elapsed/108));
  }
  const animate=scene?.frame(slide,arrive,px,py,{now,index:active,px,py,reduce,rect});
  if(animate||current!==goal||arrive<1||(!reduce&&(Math.abs(px-toX)+Math.abs(py-toY)>.002)))invalidate();
}
function go(i,fast=false){
  const dest=at(i);
  if(fast||reduce){current=dest/unit;arrival=1}
  else if(i<0&&current>first){
    // Leaving any order should pull back from the kitchen just once.
    current=1;
    window.scrollTo({top:unit,behavior:'instant'});
  }
  window.scrollTo({top:dest,behavior:fast||reduce?'instant':'smooth'});invalidate();
}
function replay(){
  current=0;window.scrollTo({top:0,behavior:'instant'});
  arrival=0;prevTime=0;toX=toY=px=py=0;invalidate();
}
function pickMotion(value){
  reduce=value;toggle.checked=value;
  document.body.toggleAttribute('data-reduce',reduce);
  if(ready){arrival=1;invalidate()}
}
function inspect(i){
  highlight=(i+items.length)%items.length;
  const d=items[highlight];
  one('#full').src=images[highlight].src;one('#full').alt=d.alt;
  one('#dish-heading').textContent=d.name;
  one('.detailfoot span').textContent=(highlight+1)+' / '+items.length;
  if(!detail.open)detail.showModal();
}
function controls(){
  items.forEach((d,i)=>{
    const button=document.createElement('button'),caption=document.createElement('span');
    caption.textContent=d.name;
    const img=images[i].cloneNode();img.alt='';
    button.append(img,caption);button.addEventListener('click',()=>{list.close();go(i,true);});
    one('#items').append(button);
    one('#progress').append(document.createElement('i'));
  });
  one('#open').onclick=()=>list.showModal();
  one('#dismiss').onclick=()=>list.close();
  one('#home').onclick=()=>{list.close();go(-1)};
  one('#replay').onclick=replay;
  one('.brand').onclick=e=>{e.preventDefault();go(-1)};
  one('#start').onclick=()=>go(0);
  one('#next').onclick=()=>active===items.length-1?replay():go(active+1);
  one('#prev').onclick=()=>go(active-1);
  art.onclick=()=>inspect(active);
  one('#back').onclick=()=>inspect(highlight-1);
  one('#forward').onclick=()=>inspect(highlight+1);
  one('#close').onclick=()=>detail.close();
  for(const dialog of [detail,list])dialog.onclick=e=>{
    if(e.target===dialog&& !dialog.matches(':hover'))dialog.close();
  };
  speech.onclick=()=>{
    words[active]=(words[active]+1)%items[active].slogans.length;
    scaleText();
    if(!reduce)speech.animate([{scale:'.94'},{scale:'1'}],{duration:190,easing:'ease-out'});
  };
  toggle.onchange=()=>pickMotion(toggle.checked);
  systemMotion.addEventListener('change',e=>pickMotion(e.matches));
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||list.open)return;
    if(detail.open){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')inspect(highlight+(e.key==='ArrowRight'?1:-1));
      return;
    }
    if(['ArrowRight','ArrowLeft','PageUp','PageDown','Home','End'].includes(e.key)){
      e.preventDefault();
      if(e.key==='Home')go(-1);
      else if(e.key==='End')go(items.length-1,true);
      else go(limit(active+(['ArrowRight','PageDown'].includes(e.key)?1:-1),-1,items.length-1));
    }
  });
  addEventListener('scroll',invalidate,{passive:true});
  addEventListener('resize',layout);
  addEventListener('pointermove',e=>{
    if(reduce||!scene||e.pointerType!=='mouse'||detail.open||list.open)return;
    toX=limit(e.clientX/innerWidth*2-1,-1,1);toY=limit(e.clientY/innerHeight*2-1,-1,1);
    invalidate();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{toX=toY=0;invalidate()});
  images.forEach(img=>img.addEventListener('load',invalidate,{once:true}));
  pickMotion(reduce);
}
function fallback(){
  scene=null;block.src=assets.poster;block.style.transform='';
  document.body.dataset.fallback='';active=-2;invalidate();
}
async function init(){
  controls();layout();
  await Promise.allSettled([block.decode(),images[0].decode(),...['Sign','Bang','Cond','Body'].map(n=>fonts.load('48px '+n))]);
  try{
    scene=createScene(canvas,block,items,images);
    canvas.addEventListener('webglcontextlost',fallback);
  }catch(err){console.warn('Using the illustrated menu',err);fallback()}
  ready=true;layout();
  document.body.classList.add('ready');
}
init();
