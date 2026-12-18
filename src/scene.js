import {makeSpecials} from './specials.js';
import * as T from 'three';
import {makeTruck, service} from './truck.js';
import {reflections} from './paint.js';
const {max,min,sin,cos,atan,PI}=Math;
export const limit=(n,mi=0,ma=1)=>min(ma,max(mi,n));
export function smooth(a,b,v){
  const x=limit((v-a)/(b-a));
  return x*x*(3-2*x);
}
const mix=T.MathUtils.lerp;

export function createScene(canvas,block,items,images){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(34,1,.06,65);
  const {truck,wheels,body}=makeTruck(block);
  scene.add(truck);
  const specials=makeSpecials(scene,items,images);
  const env=reflections(block);
  scene.environment=env;
  scene.environmentIntensity=1.11;
  const ambient=new T.HemisphereLight(0xe1ebff,0x926357,1.07);
  const sky=new T.DirectionalLight(0xffefe3,1.79);
  sky.position.set(4,6,5);
  const back=new T.DirectionalLight(0xadcbff,2.18);
  back.position.set(-2,4,-4);
  scene.add(ambient,sky,back);
  const warm=new T.PointLight(0xffbd76,1.42,3.25,1.42);
  warm.position.set(-.83,2.30,1.771);
  const internal=new T.PointLight(0xffd59e,1.91,2.83,1.2);
  internal.position.set(-.921,2.45,.62);
  body.add(warm,internal);
  let width,height,aspect;
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;aspect=width/height;
    renderer.setPixelRatio(min(window.devicePixelRatio||1,1.75,Math.sqrt(2850000/(width*height))));
    renderer.setSize(width,height,false);
    camera.aspect=aspect;
  }
  resize();
  renderer.compile(scene,camera);
  function frame(pos,arrived,lookX,lookY,presentation){
    const zoom=smooth(0,1,pos);
    const parked=1-arrived;
    const entryDistance=12.1+max(0,aspect-1.24)*7.4+max(0,aspect-2)*5;
    truck.position.x=-entryDistance*parked;
    body.position.y=.028*Math.sin(arrived*11)*Math.sin(arrived*PI);
    for(const wheel of wheels)wheel.rotation.z=-truck.position.x/.523;
    const wide=smooth(.58,1.45,aspect);
    const distance=mix(12.6,5.45,zoom);
    const heading=(.565-.066*wide)*(1-smooth(.06,1,pos))+lookX*.052*(1-zoom);
    const x=mix(.225+.13*(1-wide),service.x,smooth(0,.95,pos));
    const y=mix(1.77,2.085,zoom);
    const startSpan=max(6.6,8.46/aspect);
    const homeFov=atan(startSpan/(12.6*2))*360/PI;
    const endFov=atan(1.04/(5.45-1.2))*360/PI;
    camera.fov=mix(homeFov,endFov,zoom);
    camera.position.set(x+sin(heading)*distance,mix(2.10+lookY*.28,2.119,zoom),cos(heading)*distance);
    camera.lookAt(x,y,0);
    camera.setViewOffset(width,height,0,-height*(.036+.058*(1-wide))*(1-zoom),width,height);
    block.style.transform='scale('+(1.012+zoom*.55)+') translateX('+(-zoom*4-lookX*.45)+'%)';
    const animating=specials.show({camera,aspect,...presentation});
    renderer.render(scene,camera);
    return animating;
  }
  return {frame,resize};
}
