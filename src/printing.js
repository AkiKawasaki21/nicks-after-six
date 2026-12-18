import {surface, glimmer} from './paint.js';

// Hand-printed scenery at the back of each pop-up. The right hand side
// stays light enough for selectable HTML type and the slogan button.
const inks=[
 ['#084e99','#338acd'],['#a31246','#ed4574'],['#152445','#294b7e'],
 ['#530e1c','#8e2524'],['#fe6e19','#ffbd1c'],['#e74e29','#ffb438'],
 ['#35234e','#965489'],['#045367','#009eac'],['#058ac3','#4ac9ef'],
 ['#344019','#819345'],['#00654e','#3ca965'],['#8c231a','#f5571e']
];

export function poster(index,menu,ratio,portrait){
  const width=Math.min(1800,Math.round(1500*ratio));
  const h=Math.round(width/ratio);
  return surface(width,h,(g,w,h)=>{
    const [a,b]=inks[index];
    const halftoneStep=Math.max(6,Math.round(Math.min(w,h)/62));
    const dot=(x,y,r,c)=>{
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
    };
    const stroke=(c,d)=>{g.strokeStyle=c;g.lineWidth=d;g.stroke()};
    function ring(x,y,r,c,d){
      g.beginPath();g.arc(x,y,r,0,2*Math.PI);stroke(c,d);
    }
    const path=(...ps)=>{
      g.beginPath();g.moveTo(ps[0],ps[1]);
      for(let i=2;i<ps.length;i+=2)g.lineTo(ps[i],ps[i+1]);
      g.closePath();
    };
    const color=menu.paper;
    g.fillStyle=color;g.fillRect(0,0,w,h);
    const edge=portrait?h:w;
    for(let j=0;j*halftoneStep<h;j++){
      for(let i=0;i*halftoneStep<w;i++){
        const y=j*halftoneStep,x=(i+(j%2)*.5)*halftoneStep;
        const t=Math.min(x,w-x,y,h-y)/edge;
        const radius=.28*halftoneStep*(1-t*7);
        if(radius>.2)dot(x,y,radius,'#33172745');
      }
    }
    g.save();
    if(portrait)path(0,0,w,0,w,h*.397,0,h*.494);
    else path(0,0,w*.576,0,w*.479,h,0,h);
    g.fillStyle=a;g.fill();stroke('#17121a',Math.min(w,h)*.018);g.clip();
    const pw=portrait?w:w*.565,ph=portrait?h*.452:h;
    const cx=.486*pw,cy=.50*ph,diam=Math.hypot(pw,ph);
    g.fillStyle=b;
    for(let i=0;i<27;i++){
      const ang=i*Math.PI*2/27;
      path(cx,cy,cx+diam*Math.cos(ang),cy+diam*Math.sin(ang),
        cx+diam*Math.cos(ang+.122),cy+diam*Math.sin(ang+.122));g.fill();
    }
    for(let i=0;i<pw;i+=halftoneStep){
      for(let j=0;j<ph*1.13;j+=halftoneStep){
        const dist=Math.hypot(i-cx,j-cy)/diam;
        dot(i,j,dist*halftoneStep*.71,'#20102959');
      }
    }
    g.save();g.scale(pw/800,ph/620);
    // Individual visual motifs sketched in a common coordinate system.
    switch(index){
      case 0:{
        g.fillStyle='#f67824';g.fillRect(0,470,800,190);
        ring(275,445,143,'#fff0c8',6);ring(275,460,275,'#fff0c8',7);
        g.fillStyle='#ffe6a0';g.fillRect(0,490,800,6);
        break;
      }
      case 1:{
        for(const [x,y,r] of [[-7,8,137],[689,570,106],[460,-6,66]]){
          for(let i=0;i<7;i++){
            const theta=i*2*Math.PI/7;
            dot(x+Math.cos(theta)*r*.67,y+Math.sin(theta)*r*.67,r*.48,'#ff96af');
          }
          dot(x,y,r*.59,'#b7154a');ring(x,y,r*.33,'#f95a8a',14);
        } break;
      }
      case 2:
        for(let i=-160;i<850;i+=44){
          g.beginPath();g.moveTo(i,0);g.lineTo(i+128,724);stroke('#fffdeb93',6);
        }
        path(386,90,650,330,383,595,129,330);stroke('#fff8d5',9);break;
      case 3:
        for(let i=0;i<26;i++){
          g.beginPath();g.moveTo(400,568);g.lineTo(i*90-690,-28);stroke('#ffbb39',4);
        }
        for(let y of [29,41,582,594]){g.fillStyle='#efb644';g.fillRect(0,y,800,4)} break;
      case 4:
        for(let k=0;k<5;k++){
          g.beginPath();g.moveTo(-50,94+k*18);g.bezierCurveTo(180,-113+k*19,520,826+k*18,797,435+k*18);stroke('#501139',7);
        }
        for(let [x,y] of [[115,159],[535,528],[610,130]]){
          g.save();g.translate(x,y);g.rotate(.26);g.fillStyle='#271327';g.fillRect(0,-76,9,76);g.beginPath();
          g.ellipse(-14,0,22,14,-.34,0,7);g.fill();path(0,-76,32,-57,48,-22,23,-43,0,-52);g.fill();g.restore();
        }break;
      case 5:
      case 9:
        g.fillStyle='#fff1cb';g.fillRect(0,431,800,290);
        g.fillStyle='#d12f33a1';
        for(let j=0;j<18;j++){g.fillRect(j*94,431,47,280);g.fillRect(0,j*76+431,800,38)}
        if(index===9){
          for(let k=0;k<7;k++){path(-100,k*78,820,k*78-299,820,k*78-255,-100,k*78+44);g.fillStyle='#e4e08e66';g.fill()}
        } else {
          g.save();g.translate(418,86);g.scale(1.33,1.33);
          g.beginPath();g.moveTo(0,52);g.bezierCurveTo(-115,-29,-42,-68,0,-28);g.bezierCurveTo(45,-68,105,-40,0,52);stroke('#fff6de',7);g.restore();
        }
        break;
      case 6:
        for(let i=0;i<14;i++){
          const y=340+(i*79)%145,x=i*60;
          g.fillStyle='#151428';g.fillRect(x,y,61,630-y);g.fillRect(x+9,y-13,44,14);
          if(i%3===1)g.fillRect(x+31,y-70,5,70);
          for(let j=y+14;j<620;j+=25)for(let k=0;k<3;k++){
            if((i+j+k)%3){g.fillStyle='#ffc355';g.fillRect(x+9+k*17,j,8,13)}
          }
        } break;
      case 7:
        for(let i=-5;i<20;i++){
          path(i*85,0,i*85+29,0,i*85-265,621,i*85-298,621);g.fillStyle='#9afffc4a';g.fill();
        }
        for(let i=0;i<3;i++){
          const x=i*305;
          path(x-10,190,x+158,7,x+81,151,x+166,126,x-12,382,x+56,163);
          g.fillStyle='#ffda3d';g.fill();
        }break;
      case 8:
        for(let j=0;j<14;j++){
          const x=(j*193)%753,y=(j*41)%646;
          dot(x,y,14+j%4*9,'#fe4221');ring(x,y,14+j%4*9,'#29132c',4);dot(x-6,y-7,4,'white');
        }break;
      case 10:
        for(const [x,y,r] of [[145,3,101],[636,75,60],[225,483,122],[14,504,67],[646,450,76]]){
          ring(x,y,r,'#102e21',32);ring(x,y,r,'#b5ef76',25);ring(x,y,r+6,'#fffacb',5)
        } break;
      case 11:
        for(let i=0;i<20;i++){
          const x=i*48;g.fillStyle=i%3?'#ffbd2f':'#f63719';
          g.beginPath();g.moveTo(x-69,660);g.bezierCurveTo(x-125,505,x+30,450,x-12,360-(i%4)*62);
          g.bezierCurveTo(x+120,531,x-51,530,x+70,660);g.fill();
        }break;
    }
    const flashes=[[56,192,27],[205,62,23],[99,492,21],[532,545,29],[601,138,13],[519,44,13],[168,573,10]];
    for(let [x,y,r] of flashes)glimmer(g,x,y,r,'#fffbe1');
    g.restore();g.restore();
  });
}
