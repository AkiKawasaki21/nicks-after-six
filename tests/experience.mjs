import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchChrome } from '../scripts/browser.mjs';

const {items} = JSON.parse(readFileSync(new URL('../src/menu.json',import.meta.url)));
const url = new URL('../index.html',import.meta.url).href;
const browser = await launchChrome();
const errors = [];
async function start({width=1280,height=800,touch=false,reduce=false,webgl=true}={}){
  const page=await browser.newPage({
    viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,
    reducedMotion:reduce?'reduce':'no-preference'
  });
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request '+req.url())});
  await page.addInitScript(enabled=>{
    if(!enabled){
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:context.call(this,kind,...args);
      };
      return;
    }
    // Verify GPU draw calls and changing camera projections in the built site.
    const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements,matrix=gl.uniformMatrix4fv;
    window.drawCount=0;window.projections=new Set();
    gl.drawElements=function(...args){window.drawCount++;return draw.apply(this,args)};
    gl.uniformMatrix4fv=function(place,transpose,value,...rest){
      if(value[11]===-1&&value[15]===0)window.projections.add(value[5].toFixed(3));
      return matrix.call(this,place,transpose,value,...rest);
    };
  },webgl);
  await page.goto(url);
  await page.waitForSelector('body.ready');
  await order(page,-1);
  assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-fallback')),!webgl);
  assert.equal(await page.locator('#items button').count(),items.length);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#items img')].every(im=>im.naturalWidth>0)),true);
  return page;
}
async function order(page,n){
  try{
    await page.waitForFunction(i=>document.body.dataset.order===String(i),n);
  }catch(error){
    console.error('Waiting for',n,await page.evaluate(()=>({width:innerWidth,height:innerHeight,
      order:document.body.dataset.order,offset:scrollY,run:document.querySelector('#ride').offsetHeight})));
    throw error;
  }
  if(n<0)return;
  assert.deepEqual(await page.locator('.copy h2 span').allTextContents(),items[n].title);
  assert.equal(await page.locator('#num').textContent(),String(n+1).padStart(2,'0'));
}
async function checkFit(page,n){
  const problems=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const card=rect('#card'),speech=rect('#quip .speech'),title=rect('.copy h2');
    const bounds=[rect('.copy p'),title,rect('.line'),rect('#quip span')];
    return [
      document.documentElement.scrollWidth>innerWidth&&'horizontal overflow',
      rect('.foot').top<card.bottom-1&&'navigation overlap',
      rect('.mast').bottom>card.top+1&&'header overlap',
      bounds.some(b=>b.left<card.left-2||b.right>card.right+2||b.top<card.top-2||b.bottom>card.bottom+2)&&'copy outside card',
      speech.bottom>card.bottom+3&&'balloon clipped',
      rect('#quip span').width>speech.width*.89&&'slogan too wide'
    ].filter(Boolean);
  });
  assert.deepEqual(problems,[],JSON.stringify({viewport:page.viewportSize(),name:items[n].name,problems}));
}
async function seek(page,n){
  await page.evaluate(i=>scrollTo(0,(1.1+.88*(i+.32))*document.documentElement.clientHeight),n);
  await order(page,n);
}
try {
  const p=await start();
  await p.waitForTimeout(2050);
  assert.ok(await p.evaluate(()=>window.drawCount>100),'Truck must render with WebGL');
  const before=await p.screenshot();
  await p.mouse.wheel(0,800);
  await p.waitForFunction(()=>scrollY>=795&&window.projections.size>3);
  await p.waitForTimeout(370);
  await order(p,-1);
  assert.equal(await p.locator('#start').isVisible(),false);
  assert.notDeepEqual(before,await p.screenshot(),'Camera must approach the window');
  await p.mouse.wheel(0,300);
  await order(p,0);
  await p.waitForTimeout(830);
  await checkFit(p,0);
  await p.locator('#quip').click();
  assert.equal(await p.locator('#quip span').textContent(),items[0].slogans[1]);
  await p.locator('#next').click();await order(p,1);
  await p.keyboard.press('ArrowLeft');await order(p,0);
  await p.locator('#art').click();
  await p.waitForSelector('#detail[open]');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#dish-heading').textContent(),items[1].name);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#detail',{state:'hidden'});
  await p.click('#open');
  await p.locator('#items button').nth(9).click();
  await order(p,9);
  await p.waitForTimeout(825);
  await checkFit(p,9);
  await p.keyboard.press('Home');
  await p.waitForFunction(()=>scrollY===0);await order(p,-1);
  await p.click('#start');await order(p,0);
  await p.keyboard.press('End');await order(p,items.length-1);
  await p.click('#next');await order(p,-1);
  assert.equal(await p.evaluate(()=>scrollY),0);
  await p.click('#open');await p.check('#motion');await p.click('#dismiss');
  assert.ok(await p.evaluate(()=>document.body.hasAttribute('data-reduce')));
  console.log('Passed offline WebGL, entrance, camera, wheel, keyboard, gallery, jump menu and replay.');
  for(const [width,height] of [[1280,800],[390,844],[320,568],[844,390],[768,1024],[1600,720]]){
    await p.setViewportSize({width,height});
    await p.waitForFunction(([w,h])=>document.querySelector('.stage').clientWidth===w&&
      Math.abs(document.querySelector('#ride').offsetHeight-(1+1.1+(12-.18)*.88)*h)<1,[width,height]);
    for(let n=0;n<items.length;n++){
      await seek(p,n);
      await checkFit(p,n);
      if(width===390||width===1280){
        const slogans=await p.evaluate(count=>{
          const result=[];
          for(let i=0;i<count;i++){
            const span=document.querySelector('#quip span');
            result.push(span.textContent);
            if(span.getBoundingClientRect().width>document.querySelector('.speech').getBoundingClientRect().width*.89)
              throw new Error('Slogan does not fit '+span.textContent);
            document.querySelector('#quip').click();
          }
          return result;
        },items[n].slogans.length);
        assert.deepEqual(slogans.sort(),items[n].slogans.slice().sort());
      }
    }
  }
  await p.close();
  console.log('Passed all 12 themes at six viewport sizes and every slogan on desktop and phone.');
  const phone=await start({width:390,height:844,touch:true});
  await phone.tap('#start');await order(phone,0);
  await phone.waitForTimeout(820);
  await checkFit(phone,0);
  await phone.tap('#open');
  await phone.locator('#items button').last().tap();
  await order(phone,items.length-1);
  await phone.tap('#art');await phone.tap('#forward');
  assert.equal(await phone.locator('#dish-heading').textContent(),items[0].name);
  await phone.tap('#close');await phone.tap('#replay');await order(phone,-1);
  await phone.close();
  const simple=await start({width:375,height:720,reduce:true,webgl:false});
  assert.ok(await simple.isChecked('#motion'));
  await simple.click('#start');await order(simple,0);
  await simple.click('#next');await order(simple,1);
  assert.ok(await simple.locator('#art').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
  await simple.close();
  assert.deepEqual(errors,[]);
  console.log('Passed touch controls, motion preferences and menu fallback without WebGL. No network requests or page errors.');
}finally{
  await browser.close();
}
