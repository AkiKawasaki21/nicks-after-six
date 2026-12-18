import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {enamel, radial, surface, glazing, satin, ticket} from './paint.js';

export const service={x:-.84,y:2.085,z:1.20,width:2.22,height:1.43};
const V=T.Vector3;
const PI=Math.PI;
const material=(color,metalness=0,roughness=.55,other={})=>new T.MeshStandardMaterial({color,metalness,roughness,...other});
const bulb=color=>new T.MeshBasicMaterial({color});
const Y=new V(0,1,0);

// Bake the static parts by finish, leaving a small set of draw calls.
// Wheels and lamps keep their own transforms.
function parts(parent){
  const groups=new Map();
  function add(shape,mat,x=0,y=0,z=0,rotation){
    const g=shape.index?shape.toNonIndexed():shape;
    if(rotation){
      if(rotation.isQuaternion)g.applyQuaternion(rotation);
      else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
    }
    g.translate(x,y,z);
    if(!groups.has(mat))groups.set(mat,[]);
    groups.get(mat).push(g);
  }
  function box(m,x,y,z,w,h,d,r=0,rot){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,rot);
  }
  function rod(m,a,b,r,r2=r,seg=10){
    const start=new V(...a),end=new V(...b),dir=end.clone().sub(start),mid=start.lerp(end,.5);
    const shape=new T.CylinderGeometry(r2,r,dir.length(),seg);
    add(shape,m,mid.x,mid.y,mid.z,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()));
  }
  function bead(m,x,y,z,w,h=w,d=w,seg=10){
    add(new T.SphereGeometry(1,seg,8).scale(w,h,d),m,x,y,z);
  }
  function finish(){
    for(const [mat,geoms] of groups){
      const mesh=new T.Mesh(mergeGeometries(geoms),mat);
      mesh.name=mat.name||'Coachwork';
      parent.add(mesh);
      for(const g of geoms)g.dispose();
    }
    groups.clear();
  }
  return {box,add,rod,bead,finish};
}
function archBody(z,main,add,open){
  const body=new T.Shape();
  body.moveTo(-3.72,.54);
  for(const axle of [-2.075,2.56]){
    body.lineTo(axle-.58,.54);body.absarc(axle,.54,.58,PI,0,true);
  }
  body.lineTo(3.54,.54);body.lineTo(3.54,1.52);body.quadraticCurveTo(3.54,1.63,3.45,1.64);
  body.lineTo(2.97,1.745);body.lineTo(2.37,3.20);body.lineTo(-3.72,3.20);body.closePath();
  if(open){
    const {x,y,width:w,height:h}=service;
    const path=new T.Path();
    path.moveTo(x-w/2,y-h/2);path.lineTo(x-w/2,y+h/2);
    path.lineTo(x+w/2,y+h/2);path.lineTo(x+w/2,y-h/2);path.closePath();
    body.holes.push(path);
  }
  const plate=new T.ExtrudeGeometry(body,{depth:.065,curveSegments:24,bevelSegments:2,bevelThickness:.017,bevelSize:.015});
  const {position,uv}=plate.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,(position.getX(i)+4)/8,position.getY(i)/3.5);
  add(plate,main,0,0,z);
}
function wheelModel(tire,black,chrome,steel){
  const wheel=new T.Group();
  const {add,rod,box,finish,bead}=parts(wheel);
  const rim=material(0xc1bba9,.92,.14,{map:satin()});
  const disc=(mat,r,a,b,n=48)=>rod(mat,[0,0,a],[0,0,b],r,r,n);
  const ring=(m,r,t,z)=>add(new T.TorusGeometry(r,t,10,60),m,0,0,z);
  disc(tire,.511,-.114,.114);
  for(let i=-2;i<=2;i++)ring(tire,.499,.025,i*.045);
  ring(tire,.427,.092,.062);
  for(const r of [.474,.463,.376,.351,.344]) ring(black,r,.004,.143);
  for(let j=0;j<48;j++){
    const a=PI*j/24;
    box(black,Math.sin(a)*.52,Math.cos(a)*.52,0,.012,.007,.224,0,[0,0,-a]);
  }
  disc(black,.354,.04,.132);
  disc(rim,.323,.119,.146);
  ring(chrome,.314,.02,.15);ring(steel,.277,.013,.147);
  disc(steel,.218,.132,.169);
  disc(chrome,.175,.169,.177);
  disc(rim,.115,.175,.198);ring(chrome,.102,.015,.20);
  bead(chrome,0,0,.196,.099,.099,.024,18);
  for(let i=0;i<10;i++){
    const a=i*PI/5, sx=Math.cos(a),sy=Math.sin(a);
    rod(black,[sx*.254,sy*.254,.141],[sx*.254,sy*.254,.15],.030,.036,14);
    rod(chrome,[sx*.154,sy*.154,.172],[sx*.154,sy*.154,.207],.021,.02,6);
  }
  finish();
  return wheel;
}

export function makeTruck(street){
  const truck=new T.Group(), body=new T.Group();
  truck.name='Nick’s · 3D step van';body.name='Suspension';truck.add(body);
  const pieces=parts(body);
  const {box,rod,bead,add}=pieces;
  const red=material(0x691627,.28,.29),darkRed=material(0x350c14,.36,.3);
  const main=new T.MeshPhysicalMaterial({metalness:.12,roughness:.29,map:enamel(),clearcoat:.66,clearcoatRoughness:.098});
  main.name='Painted service side';
  const tire=material(0x100f12,0,.82),black=material(0x101016,.08,.65),voidMat=material(0x06050a);
  const chrome=material(0xf9eee0,.93,.112),steel=material(0xbfbfc3,.76,.33);
  const gold=material(0xd99646,.62,.34),cream=material(0xffebc8,.23,.36);
  const glass=material(0xaab7c2,.28,.18,{map:glazing(street,false)});
  const windshieldGlass=material(0xbec9da,.24,.12,{map:glazing(street,true)});
  const head=bulb(0xfff5d4),amber=bulb(0xffa533),tail=bulb(0xff4326);
  const halo=radial('255,147,61',[.95,.38,.14,.055,0]);
  const lampMaterial=new T.SpriteMaterial({map:halo,transparent:true,opacity:.63,blending:T.AdditiveBlending,depthWrite:false});
  const light=(x,y,z,w,h=w,parent=body)=>{
    const sprite=new T.Sprite(lampMaterial);sprite.position.set(x,y,z);sprite.scale.set(w,h,1);
    parent.add(sprite);return sprite;
  };
  // Structural box, underside, tires and both genuinely pierced wheel arches.
  archBody(1.117,main,add,true);archBody(-1.18,red,add,false);
  box(black,0,.615,0,6.98,.39,1.65,.05);
  box(black,-.02,.9,0,6.98,.58,1.77,.05);
  box(darkRed,-.497,1.21,0,6.36,.25,2.28,.03);
  box(red,-3.68,1.85,0,.12,2.67,2.34,.035);
  box(cream,-.676,3.198,0,6.236,.157,2.465,.071);
  box(gold,-.65,3.116,1.188,6.15,.023,.039,.009);
  box(red,-.64,3.055,0,6.08,.128,2.34,.03);
  box(steel,-3.76,.55,0,.17,.115,2.46,.018);
  const wheels=[],wheel=wheelModel(tire,black,chrome,steel);
  for(const x of [-2.075,2.56])for(const side of [-1,1]){
    const wh=wheel.clone();wh.position.set(x,.518,side*1.027);
    wh.rotation.y=side===1?0:PI;
    wh.name=(x<0?'Rear':'Front')+(side===1?' curbside wheel':' street wheel');
    truck.add(wh);wheels.push(wh);
    box(black,x-.60,.416,side*1.014,.037,.48,.32);
    const arc=new T.TorusGeometry(.578,.023,8,40,PI);
    add(arc,darkRed,x,.54,side*1.193);
  }
  // Exhaust cap, roof air unit, rubber-sealed panel seams and coachwork.
  box(cream,-.82,3.392,0,1.10,.30,.78,.107);
  box(black,-.82,3.301,0,1.14,.043,.8,.015);
  for(let i=0;i<7;i++)box(black,-1.19+i*.053,3.41,.394,.024,.143,.009);
  rod(steel,[-2.8,3.24,0],[-2.8,3.36,0],.223,.24,32);
  rod(chrome,[-2.8,3.36,0],[-2.8,3.42,0],.26,.21,32);
  for(let i=0;i<54;i++)bead(red,-3.62+i*.112,3.04,1.204,.012,.012,.01,6);
  for(const x of [-3.68,.37,1.106])for(let j=0;j<19;j++)bead(darkRed,x,.636+.131*j,1.20,.012,.012,.011,6);
  for(const [x,w] of [[-2.88,1.56],[.724,.695]]){
    box(darkRed,x,1.303,1.213,w,.082,.055,.023);
    box(red,x,1.318,1.239,w,.04,.015,.008);
  }
  for(const y of [.828,2.95]){
    box(black,-3.64,y,1.197,.11,.065,.027,.01);
    box(tail,-3.64,y,1.217,.088,.049,.025,.01);
    light(-3.64,y,1.249,.316);
  }
  // Recessed doors, side glazing and mirrors.
  for(const s of [-1,1]){
    const z=1.2*s;
    box(black,1.714,2.313,z,1.015,1.123,.04,.019);
    box(steel,1.715,2.308,z+.024*s,.973,1.078,.034,.017);
    box(glass,1.715,2.308,z+.047*s,.895,1.001,.031,.015);
    box(chrome,1.659,2.308,z+.068*s,.033,1.02,.025);
    box(black,1.126,1.731,z+.003*s,.017,2.313,.015);
    box(darkRed,2.269,2.026,z+.004*s,.014,1.72,.013);
    box(chrome,2.135,1.613,z+.034*s,.058,.178,.061,.025);
    box(chrome,1.565,.54,z,.836,.038,.071);
    const triangle=new T.Shape();
    triangle.moveTo(2.34,1.797);triangle.lineTo(2.34,2.816);
    triangle.lineTo(2.436,2.816);triangle.lineTo(2.852,1.797);triangle.closePath();
    add(new T.ExtrudeGeometry(triangle,{depth:.02,bevelEnabled:false}),glass,0,0,z-(s>0?.004:.015));
    rod(chrome,[2.346,2.81,z],[2.346,2.81,s*1.458],.014);
    rod(chrome,[2.346,1.745,z],[2.346,1.745,s*1.458],.014);
    rod(chrome,[2.346,1.745,s*1.458],[2.346,2.81,s*1.458],.014);
    for(const [yy,hh] of [[2.382,.39],[1.996,.185]]){
      box(chrome,2.38,yy,1.526*s,.119,hh,.205,.043,[0,s*.25,0]);
      box(black,2.319,yy,1.51*s,.025,hh*.88,.19,.01,[0,s*.25,0]);
    }
    for(let k=0;k<5;k++)box(darkRed,2.786,1.517-k*.036,s*1.201,.139,.017,.016,.006);
  }
  // Angled windscreen, gasket, blades, cab and hood.
  const windshield=-Math.atan2(.60,1.455);
  const cab=(m,h,d,x,y,z,depth,r=.028)=>box(m,x,y,z,depth,h,d,r,[0,0,-windshield]);
  cab(red,1.592,2.389,2.662,2.454,0,.116);
  for(const s of [-1,1]){
    cab(black,1.162,1.083,2.732,2.44,s*.562,.065);
    cab(windshieldGlass,1.088,1.004,2.759,2.455,s*.562,.061);
    rod(black,[2.62,3.006,s*.433],[2.74,2.79,s*.76],.018);
    rod(black,[2.706,2.836,s*.166],[2.755,2.735,s*.96],.022);
    for(let i=0;i<2;i++){
      const z=s*(i?.996:.187);
      cab(chrome,.084,.125,2.478,3.068,z,.071,.023);
      cab(amber,.071,.092,2.505,3.08,z,.073,.022);
      light(2.553,3.087,z,.29);
    }
  }
  box(red,3.132,1.092,0,.837,1.035,2.344,.066);
  box(red,3.188,1.66,0,.741,.112,2.38,.047,[0,0,-.18]);
  box(steel,3.554,1.018,0,.068,.96,1.009,.028);
  box(voidMat,3.602,1.022,0,.035,.884,.943,.015);
  for(let i=0;i<14;i++)box(steel,3.624,.626+i*.061,0,.021,.012,.93);
  for(let i=0;i<10;i++)box(steel,3.633,1.022,-.425+i*.094,.018,.875,.011);
  box(material(0xffffff,.78,.22,{map:satin()}),3.667,.503,0,.278,.292,2.45,.044);
  box(black,3.774,.683,0,.048,.043,2.274,.011);
  for(const s of [-1,1]){
    box(chrome,3.559,1.234,s*.883,.126,.382,.307,.052);
    box(head,3.629,1.237,s*.883,.032,.288,.245,.015);
    box(amber,3.619,.894,s*.883,.046,.117,.188,.021);
    light(3.683,1.238,s*.883,.92);light(3.68,.903,s*.883,.44);
    for(let j=0;j<3;j++)bead(steel,3.81,.526,s*(.12+j*.402),.016);
  }
  kitchen(pieces,light,{steel,chrome,cream,black,head,red,gold,voidMat});
  pieces.finish();

  const shadow=radial('5,1,9',[.97,.91,.76,.32,.01]);
  function shade(x,z,w,d,opacity){
    const s=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      map:shadow,transparent:true,opacity,depthWrite:false,toneMapped:false
    }));
    s.rotation.x=-PI/2;s.position.set(x,.001,z);truck.add(s);
  }
  shade(0,0,10.5,4.9,.89);shade(-.08,.16,9.08,3.72,.84);
  for(const wh of wheels)shade(wh.position.x,wh.position.z,1.82,1.1,1);
  return {truck,wheels,body};
}

function kitchen({box,bead,rod,add},light,{steel,chrome,cream,black,head,red,gold,voidMat}){
  const {x,y,z,width:w,height:h}=service;
  const bottom=y-h/2,top=y+h/2;
  const interior=material(0x735a46,.42,.54);
  const white=material(0xf6e9ca,.21,.45);
  const bun=material(0xb46524,0,.76),grain=material(0xf6c27e);
  const brushed=material(0xeeeeee,.6,.35,{map:satin()});
  box(interior,x,y,-.733,3.67,2.04,.06);
  box(steel,x,1.259,.16,3.24,.194,2.079,.025);
  box(interior,x,2.918,.08,3.34,.091,2.12);
  for(let s of [-1,1]){
    box(steel,x+s*1.33,y,.02,.044,1.85,2.24);
    box(chrome,x+s*w/2,y,z-.023,.074,h+.09,.166,.011);
  }
  // Lit back-bar, bread racks and griddle.
  const tileMap=surface(1024,512,(g)=>{
    g.fillStyle='#866c55';g.fillRect(0,0,1024,512);
    for(let r=0;r<10;r++)for(let j=-1;j<10;j++){
      const xx=(j+(r%2)*.5)*114,yy=r*52;
      g.fillStyle=['#b3a28b','#bbae98','#beaf96'][(j+1+r)%3];
      g.fillRect(xx+1,yy+1,111,49);
    }
  });
  box(material(0xffffff,.09,.54,{map:tileMap}),x,y,-.662,3.21,1.79,.025);
  for(const shelf of [1.56,1.90,2.24,2.58]){
    box(brushed,-1.552,shelf,.174,1.048,.051,.68,.012);
    box(chrome,-1.552,shelf,.526,1.048,.044,.022);
    for(let j=0;j<4;j++){
      const cx=-1.92+.236*j;
      bead(bun,cx,shelf+.098,.277,.108,.081,.241,20);
      for(let k=0;k<3;k++)bead(grain,cx-.047+k*.043,shelf+.155,.395-k*.019,.013,.009,.044,8);
      for(let k=0;k<6;k++){
        const px=(k%3-1)*.035,py=Math.floor(k/3)*.018;
        bead(grain,cx+px,shelf+.124+py,.50-Math.abs(px)*.47-py*1.23,.007,.003,.004,6);
      }
    }
  }
  for(const xx of [-2.038,-1.065]){
    box(steel,xx,2.044,.514,.036,1.389,.038);
    box(steel,xx,2.03,-.111,.032,1.386,.042);
  }
  box(black,-.29,1.413,-.157,1.04,.165,.575,.017);
  box(steel,-.29,1.504,-.157,1.044,.018,.59);
  for(let j=0;j<3;j++){
    const cx=-.626+j*.336;
    box(black,cx,1.601,-.14,.337,.265,.627,.011);
    box(steel,cx,1.619,.168,.332,.143,.041);
    rod(black,[cx,1.626,.195],[cx,1.626,.25],.044,.04,12);
    box(steel,cx,1.75,-.11,.334,.046,.64,.01);
  }
  box(brushed,-.26,2.669,-.06,1.37,.207,.92,.028);
  for(let j=0;j<23;j++)box(black,-.87+j*.055,2.524,.22,.023,.161,.012,0,[-.5,0,0]);
  box(head,-.27,2.544,.418,1.297,.028,.018);
  box(steel,-.309,2.31,-.42,1.34,.046,.041);
  for(let j=0;j<5;j++){
    const cx=-.768+j*.193;
    box(material(0xd4cbb7,0,.76,{map:ticket(j)}),cx,2.182,-.374,.149,.247,.007,0,[.12,0,.042*(j%2)]);
    box(black,cx,2.297,-.351,.033,.046,.022);
  }
  // Underside of awning is in view when the camera reaches the window.
  box(steel,x,top,z,w+.16,.081,.13,.025);
  box(brushed,x,top+.085,1.609,w+.177,.077,.9,.022,[-.12,0,0]);
  box(red,x,top+.136,2.041,w+.187,.065,.042,.013);
  box(chrome,x,top+.102,2.046,w+.21,.027,.058,.01);
  for(let s of [-1,1]){
    const px=x+s*1.094;
    rod(black,[px,2.012,1.21],[px,2.475,1.524],.014);
    rod(chrome,[px,2.475,1.524],[px,2.872,1.802],.009);
    rod(steel,[px,1.051,1.234],[px,1.298,1.713],.017);
    box(steel,px,1.18,1.234,.045,.294,.039,.008);
  }
  for(let i=0;i<14;i++){
    const bx=x+(i-6.5)*.162;
    rod(gold,[bx,2.821,1.986],[bx,2.881,1.986],.027);
    bead(head,bx,2.801,1.986,.039,.046,.039,12);
    light(bx,2.793,2.034,.244);
  }
  box(steel,x,1.342,1.214,w+.071,.162,.167,.014);
  box(chrome,x,1.418,1.212,w+.11,.029,.179,.009);
  box(brushed,x,1.31,1.501,w+.19,.056,.602,.014);
  box(brushed,x,1.311,1.815,w+.205,.052,.038,.009);
  const checker=surface(512,256,g=>{
    g.fillStyle='#fff5d8';g.fillRect(0,0,512,256);
    for(let i=0;i<16;i++)for(let j=0;j<8;j++)if((i+j)%2===0){
      g.fillStyle='#cb2925';g.fillRect(i*32,j*32,32,32);
    }
  });
  const gingham=material(0xffffff,0,.77,{map:checker,side:T.DoubleSide});
  box(gingham,-.219,1.352,1.56,.407,.009,.207);
  for(let s of [-1,1]){
    box(gingham,-.219,1.395,1.56+s*.121,.42,.104,.004,0,[s*.429,0,0]);
    box(gingham,-.219+s*.21,1.395,1.56,.004,.104,.23,0,[0,0,-s*.31]);
  }
  for(let s of [-1,1])box(white,-.22+s*.08,1.395,1.547,.179,.008,.207,0,[.12,.19,s*.76]);
  const dressings=[material(0xbf2519),material(0xffb523),cream];
  dressings.forEach((m,i)=>{
    const bx=-.041+i*.103;
    rod(m,[bx,1.363,.913],[bx,1.635,.913],.044,.039,18);
    rod(cream,[bx,1.635,.913],[bx,1.672,.913],.044,.04);
    rod(cream,[bx,1.671,.913],[bx,1.728,.913],.017,.004);
  });
}
