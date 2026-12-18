import * as T from 'three';
import {contours, cheeseGaps, loaf} from './cuts.js';
import {poster} from './printing.js';

const tau=Math.PI*2;
const sat=t=>Math.max(0,Math.min(1,t));
const cubic=t=>1-(1-sat(t))**3;
const mix=T.MathUtils.lerp;
const edge=new T.MeshBasicMaterial({color:0x25101a});
const rim=new T.MeshBasicMaterial({color:0xfff4d4});

function pathFor(line,shape,cx,cy,width){
  const p=[];
  for(let i=0;i<line.length;i+=2)p.push([(line[i]-cx)/width,(cy-line[i+1])/width]);
  const mid=(i,k)=>(p[(i+p.length)%p.length][k]+p[(i+1)%p.length][k])/2;
  shape.moveTo(mid(-1,0),mid(-1,1));
  p.forEach(([x,y],i)=>shape.quadraticCurveTo(x,y,mid(i,0),mid(i,1)));
  shape.closePath();
  return shape;
}

// Extruded ink outlines and a textured paper face. All UVs reference the
// full illustration, including holes in the cheese pull and separate props.
function cut(line,face,holes=[]){
  const xs=line.filter((_,i)=>i%2===0),ys=line.filter((_,i)=>i%2===1);
  const w=Math.max(...xs)-Math.min(...xs);
  const cx=Math.min(...xs)+w*.5,cy=(Math.max(...ys)+Math.min(...ys))/2;
  const shape=pathFor(line,new T.Shape(),cx,cy,w);
  shape.holes=holes.map(hole=>pathFor(hole,new T.Path(),cx,cy,w));
  const paper=new T.Group();
  const geometry=new T.ExtrudeGeometry(shape,{curveSegments:4,depth:.024,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1});
  const {position,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    uv.setXY(i,(position.getX(i)*w+cx)/650,1-(cy-position.getY(i)*w)/487.5);
  }
  const food=new T.Mesh(geometry,[face,edge]);paper.add(food);
  for(const [size,z,mat] of [[1.036,-.006,rim],[1.055,-.011,edge]]){
    const border=new T.Mesh(new T.ShapeGeometry(shape,4),mat);
    border.scale.setScalar(size);border.position.set(mat===edge?.008:0,mat===edge?-.013:0,z);
    paper.add(border);
  }
  paper.userData.aspect=w/(Math.max(...ys)-Math.min(...ys));
  return paper;
}

const circles=(x,y,r)=>Array.from({length:36},(_,i)=>[x+r*Math.cos(tau*i/36),y+r*Math.sin(tau*i/36)]).flat();
const details={
  0:[circles(182,87,38),-.35,.318,.16],
  1:[[64,185,60,155,78,118,92,89,108,63,128,55,148,54,171,35,201,31,225,38,246,54,263,84,257,118,224,136,160,167,110,210],-.33,.223,.34],
  2:[circles(431,70,27),.368,.342,.127],
  3:[[220,62,235,50,262,73,273,23,289,55,312,60,330,25,335,87,336,100,282,105,247,121,244,92],-.108,.365,.249],
  9:[loaf,.097,.073,.97]
};

// Each order follows a short trajectory in 3D, with the same anchor in
// the truck kitchen. x, y and roll are expressed in final sandwich widths.
function flight(i,t){
  const a=Math.sin(Math.PI*t),s=1-t;
  switch(i){
    case 0:return [.43*Math.sin(tau*t)*s,.21*a,.30*a];
    case 1:return [-.23*a,.08*a,-1.25*s];
    case 2:return [.31*s,.34*s,.08*a];
    case 3:return [0,.31*(1-t*t),-.1*s];
    case 4:return [-.31*s,-.29*s,.39*s];
    case 5:return [.086*a,.185*a,-.09*s];
    case 6:return [0,-.41*s,0];
    case 7:return [.16*Math.sin(2*tau*t)*s,.13*a,-.22*a];
    case 8:return [-.15*a,.32*a,-.39*a];
    case 9:return [.04*a,-.12*s,-.33*s];
    case 10:return [.195*Math.sin(tau*t)*s,.2*a,.68*s];
    default:return [.15*a,.19*a,-.40*a];
  }
}

export function makeSpecials(scene,items,images){
  let dish=-1,main,prop,propSpec,face,time=0,ratio,portrait;
  let retiring;
  const plane=new T.PlaneGeometry(1,1);
  const board=new T.Group();
  const printMaterial=new T.MeshBasicMaterial();
  const panel=new T.Mesh(plane,printMaterial);
  board.add(panel);
  const border=new T.Mesh(plane,edge);
  border.scale.set(1.012,1.025,1);border.position.z=-.002;board.add(border);
  const backing=new T.Mesh(plane,rim);
  backing.scale.set(1.006,1.013,1);backing.position.z=-.001;board.add(backing);
  scene.add(board);board.visible=false;
  const repaint=()=>{
    if(!main||!ratio)return;
    printMaterial.map?.dispose();
    printMaterial.map=poster(dish,items[dish],ratio,portrait);
    printMaterial.needsUpdate=true;
  };
  function replace(next,now){
    if(next===dish)return;
    for(const piece of [main,prop]){
      if(piece){scene.remove(piece);piece.children.forEach(child=>child.geometry.dispose())}
    }
    main=prop=null;
    face?.map.dispose();face?.dispose();face=null;
    dish=next;time=now;board.visible=dish>=0;
    if(dish<0)return;
    const image=images[dish],map=new T.Texture(image);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    if(image.complete&&image.naturalWidth)map.needsUpdate=true;
    else image.addEventListener('load',()=>{map.needsUpdate=true},{once:true});
    face=new T.MeshBasicMaterial({map});
    main=cut(contours[dish],face,dish===4?cheeseGaps:[]);
    main.name=items[dish].name;
    scene.add(main);
    propSpec=details[dish];
    if(propSpec){
      prop=cut(propSpec[0],face);
      scene.add(prop);
    }
    repaint();
  }
  function show({now,index,camera,aspect,rect,px,py,reduce}){
    const vertical=rect.vertical;
    const targetRatio=rect.width*aspect/rect.height;
    const resized=portrait!==vertical||Math.abs(targetRatio-ratio)>.035;
    portrait=vertical;ratio=targetRatio;
    // Hand the last sandwich off toward the viewer before the next
    // comes through the hatch. A fast jump can skip an unfinished handoff.
    if(index!==dish&&dish>=0&&index>=0&&!reduce&&now-time>300){
      retiring??=now;
    }else retiring=undefined;
    const exit=retiring===undefined?0:sat((now-retiring)/150);
    if(index!==dish&&(retiring===undefined||exit===1)){
      replace(index,now);
      retiring=undefined;
    }else if(resized)repaint();
    if(!main)return false;
    const t=reduce?1:sat((now-time)/780);
    const slide=cubic((t-.13)/.56);
    const span=z=>(camera.position.z-z)*2*Math.tan(camera.fov*Math.PI/360);
    const panelZ=mix(1.21,2.075,slide),base=span(panelZ);
    const centerY=camera.position.y+(2.085-camera.position.y)*(1-panelZ/camera.position.z);
    board.position.set(-.84,centerY-(1-slide)*.22,panelZ);
    board.rotation.set((1-slide)*.29,px*.014*slide,.014+(1-slide)*.024);
    board.scale.set(base*aspect*rect.width*(.38+.62*slide),base*rect.height*(.18+.82*slide),1);
    board.visible=t>.14;
    // Passing the window precedes the printed burst and the copy.
    const u=sat(t/.86),move=cubic(u);
    const z=mix(.536,3.224,move),height=span(3.224);
    const targetWidth=Math.min(rect.width*aspect*(portrait?.845:.489),rect.height*main.userData.aspect*(portrait?.395:.788))*height;
    const scale=targetWidth*(.23+.77*move);
    const [dx,dy,roll]=flight(dish,u);
    const tx=(portrait?0:-.232)*rect.width*aspect*height;
    const ty=(portrait?.254:.005)*rect.height*height;
    main.position.set(-.84+move*tx+scale*(dx+px*.025),2.104+ty*move+scale*(dy+.023*py)-.065*(1-move),z);
    main.scale.setScalar(scale*(dish===9?.646:1));
    main.rotation.set(.46*(1-move)+py*.082,((dish%2) ? -.88:.88)*(1-move)-px*.14,roll+.024*px);
    if(dish===9){main.position.x-=scale*.114*move;main.position.y-=scale*.099*move}
    if(prop){
      const [,offsetX,offsetY,size]=propSpec;
      const lag=cubic((t-.18)/.82);
      prop.position.set(-.84+move*tx+scale*(offsetX+.039*px),2.104+ty*move+scale*(offsetY*lag+.03*py),z-(dish===9?.217:.083));
      prop.rotation.z=(1-lag)*(dish===9?.35:-1.4);
      prop.scale.setScalar(scale*size*lag);
    }
    if(retiring!==undefined){
      const ease=exit*exit,dir=index>dish?1:-1;
      board.scale.y*=1-exit;
      board.scale.x*=1-.46*exit;
      board.rotation.x-=.68*exit;
      board.position.z-=.86*exit;
      for(const part of [main,prop]){
        if(!part)continue;
        part.position.x-=(portrait?.15*dir:dir>0?.72:-1.12)*aspect*height*ease;
        part.position.y+=(portrait?.85*dir:.22)*height*ease;
        part.position.z+=.63*ease;
        part.rotation.z+=.19*exit*dir;
      }
    }
    return t<1||retiring!==undefined;
  }
  return {show};
}
