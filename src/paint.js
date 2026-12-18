import * as T from 'three';

export function surface(w,h,draw) {
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  const pen=el.getContext('2d');
  draw(pen,w,h);
  const map=new T.CanvasTexture(el);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function glimmer(g,x,y,r,tone) {
  g.save();
  g.translate(x,y);g.fillStyle=tone;
  g.beginPath();g.moveTo(0,-r);
  for(let i=0;i<4;i++){
    g.quadraticCurveTo(0,0,r,0);g.rotate(Math.PI/2);
  }
  g.closePath();g.fill();g.restore();
}

// The truck side is UV mapped in metres. The livery follows the panels
// around the wheel wells, including the projection underneath the shelf.
export function enamel(){
  return surface(3584,1536,(g,w,h)=>{
    g.scale(w/8,h/3.5);
    const paint=g.createLinearGradient(0,0,0,3.5);
    for(const [t,c] of [[0,'#4e0f1b'],[.16,'#741a24'],[.33,'#57121c'],[.6,'#711722'],[.68,'#54111a'],[1,'#320913']])paint.addColorStop(t,c);
    g.fillStyle=paint;g.fillRect(0,0,8,3.5);
    g.lineCap='round';
    for(const [shift,width,col] of [[-.073,.185,'#ffedc0'],[.089,.102,'#ff4e20'],[.209,.085,'#e7a742']]){
      g.beginPath();
      g.moveTo(.12,1.035+shift*1.7);
      g.bezierCurveTo(.61,2.26+shift*1.35,1.24,2.05+shift,1.96,1.995+shift);
      g.bezierCurveTo(2.92-shift*.99,1.91+shift,1.92-shift*.94,2.72+shift,2.88,2.54+shift);
      g.bezierCurveTo(4.58,2.25+shift,5.08,1.86+shift*.69,6.52,1.98+shift*.61);
      g.lineTo(7.68,2.077+shift*.59);
      g.lineWidth=width;g.strokeStyle=col;g.stroke();
    }
    g.save();
    g.translate(1.147,1.082);g.rotate(-.107);
    g.textAlign='center';g.textBaseline='alphabetic';
    g.font='.67px Sign'; // Draw on a larger coordinate grid for crisp hinting.
    g.scale(.001,.001);
    g.font='690px Sign';
    g.shadowColor='#46131b';g.shadowBlur=4;
    g.fillStyle='#ef5324';g.fillText('Nick’s',9,209,1380);
    g.fillStyle='#fff2ce';g.fillText('Nick’s',0,185,1380);
    g.beginPath();g.moveTo(-504,345);g.bezierCurveTo(-350,208,520,271,648,138);g.bezierCurveTo(615,310,-225,307,-437,421);g.closePath();g.fill();
    g.restore();
    g.save();g.translate(1.38,1.53);g.scale(.001,.001);
    g.font='125px Cond';g.letterSpacing='11px';g.textAlign='center';g.fillStyle='#ffe9ba';g.fillText('SANDWICHES',0,0,765);
    glimmer(g,-837,-650,97,'#fff3c7');glimmer(g,441,-183,98,'#ffde8f');
    g.restore();
    // Ambient occlusion at the underside of the open window.
    const shade=g.createLinearGradient(0,2.15,0,2.54);
    shade.addColorStop(0,'rgba(29,4,13,.65)');shade.addColorStop(1,'rgba(29,4,13,0)');
    g.fillStyle=shade;g.fillRect(1.99,2.12,2.34,.42);
  });
}

export function reflections(street) {
  const map=surface(1536,768,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#99b5d8'],[.38,'#e0ebff'],[.51,'#54667f'],[.53,'#302834'],[.61,'#928781'],[1,'#494554']])sky.addColorStop(p,col);
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let i=0;i<3;i++)g.drawImage(street,i*512,192,512,297);
    for(let x of [64,334,890,1110,1410]){
      g.fillStyle='rgba(246,249,255,.85)';g.fillRect(x,125,24,225);
      g.fillStyle='#f7d2a1';g.fillRect(x+34,341,42,14);
    }
    g.fillStyle='#fff3da';g.fillRect(300,137,455,38);
  });
  map.mapping=T.EquirectangularReflectionMapping;
  return map;
}

export const radial=(color,falloff=[1,.54,.15,0])=>surface(128,128,(g)=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64);
  falloff.forEach((v,i)=>grad.addColorStop(i/(falloff.length-1),'rgba('+color+','+v+')'));
  g.fillStyle=grad;g.fillRect(0,0,128,128);
});

// Several layers of tinted glass. The windows sample the same block the
// van is parked on, with a darker dashboard reflection at the bottom.
export function glazing(street,front){
  return surface(512,512,(g,w,h)=>{
    g.fillStyle='#172331';g.fillRect(0,0,w,h);
    g.globalAlpha=.41;g.drawImage(street,front?-446:-185,-66,1250,662);
    g.globalAlpha=1;
    const light=g.createLinearGradient(50,0,340,540);
    for(const [t,c] of [[0,'#9dcee555'],[.31,'#476b890f'],[.34,'#c6d8e526'],[.49,'#e6f0ff15'],[.49,'#244f6822'],[1,'#050d17cd']])light.addColorStop(t,c);
    g.fillStyle=light;g.fillRect(0,0,w,h);
    g.fillStyle='#070b11a6';g.beginPath();g.roundRect(front?46:25,201,front?160:185,296,61);g.fill();
    g.fillStyle='#0b121f96';g.fillRect(0,408,512,104);
    g.strokeStyle='#080b1299';g.lineWidth=14;g.beginPath();g.ellipse(351,447,99,48,.12,0,6.29);g.stroke();
    g.lineWidth=5;g.strokeRect(6,6,500,500);
    g.fillStyle='#b4e4ff24';g.fillRect(8,2,2,512);
  });
}

export function satin(){
  return surface(1024,128,(g,w,h)=>{
    const brush=g.createLinearGradient(0,0,1030,180);
    for(const [p,t] of [[0,'#847475'],[.16,'#feebc9'],[.24,'#aca3a2'],[.32,'#fff3da'],[.59,'#a3978b'],[.71,'#dec6b9'],[.83,'#fcfcff'],[1,'#beafb1']])brush.addColorStop(p,t);
    g.fillStyle=brush;g.fillRect(0,0,w,h);
    for(let i=0;i<128;i++){
      g.fillStyle=i%2?'#fff2d921':'#36252024';g.fillRect(i*81%243,i,w-((i*21)%200),.9);
    }
  });
}
export function ticket(n){
  return surface(176,240,(g,w,h)=>{
    g.fillStyle='#ffeed1';g.fillRect(0,0,w,h);
    g.fillStyle='#a74937';g.font='30px Cond';g.fillText('NICK’S   #0'+(42+n),9,47);
    g.fillStyle='#574237';g.fillRect(12,58,142,4);
    for(let i=0;i<4+n%3;i++)g.fillRect(13,73+18*i,85+((n*i+33)*17)%64,4);
    g.font='36px Sign';g.fillText(['Rose','Big Don','Aki','Jeter','Momma'][n],12,211);
  });
}
