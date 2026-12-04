import * as THREE from 'three';
import {put,get,random,heightAt,riverX,riverWidth} from './terrain.js';

const cube=new THREE.BoxGeometry(1,1,1);
const materials=new Map();
const mat=(color,emissive=false)=>{
  const k=color+emissive;if(!materials.has(k))materials.set(k,new THREE.MeshStandardMaterial({color,roughness:.92,...(emissive?{emissive:color,emissiveIntensity:1.3}:{})}));return materials.get(k);
};
export const actors={sheep:[],birds:[],smoke:[],clouds:[],fireflies:[],flames:[],waterfalls:[],mill:null,lamps:[]};
const staticBatches=new Map();
export function box(parent,color,x,y,z,sx=1,sy=1,sz=1,emissive=false){
  const m=new THREE.Mesh(cube,mat(color,emissive));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=!emissive;m.receiveShadow=true;parent.add(m);return m;
}
function detail(color,x,y,z,sx=1,sy=1,sz=1){
  if(!staticBatches.has(color))staticBatches.set(color,[]);staticBatches.get(color).push([x,y,z,sx,sy,sz]);
}
function voxelBox(x,y,z,w,h,d,type){for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let k=0;k<d;k++)put(x+i,y+j,z+k,type);}

function cottage(scene){
  const x=-13,z=2,y=7;
  voxelBox(x,y,z,7,1,6,'brick');
  for(let yy=y+1;yy<=y+4;yy++)for(let xx=x;xx<x+7;xx++)for(let zz=z;zz<z+6;zz++){
    if(xx!==x&&xx!==x+6&&zz!==z&&zz!==z+5)continue;
    const corner=(xx===x||xx===x+6)&&(zz===z||zz===z+5);
    if(zz===z+5&&xx===x+3&&yy<y+4)continue;
    if(yy===y+2&&((zz===z+5&&(xx===x+1||xx===x+5))||(xx===x+6&&(zz===z+2||zz===z+3))))continue;
    put(xx,yy,zz,corner?'log':yy===y+4?'wood':'plaster');
  }
  for(let layer=0;layer<4;layer++){
    const xx=x-1+layer,rx=x+7-layer;
    voxelBox(xx,y+5+layer,z-1,1,1,8,'roof');voxelBox(rx,y+5+layer,z-1,1,1,8,'roof');
    if(layer<3)for(let gx=xx+1;gx<rx;gx++){put(gx,y+5+layer,z,'plaster');put(gx,y+5+layer,z+5,'plaster');}
  }
  voxelBox(x+5,y+5,z+1,1,6,1,'brick');
  detail('#4e3c2d',x+3,y+1.2,z+5.38,.92,2.5,.14);
  detail('#d5b563',x+3.3,y+1.3,z+5.48,.1,.1,.08);
  for(const wx of [x+1,x+5]){
    box(scene,'#ffc77c',wx,y+2,z+5,.8,.85,.15,true);
    detail('#60462f',wx,y+2,z+5.52,.08,1,.08);detail('#60462f',wx,y+2,z+5.52,1,.08,.08);
    detail('#8d6239',wx,y+1.35,z+5.65,1.3,.3,.65);
    for(let a=0;a<4;a++){detail('#4c743a',wx-.4+a*.25,y+1.65,z+5.7,.23,.35,.3);detail(a%2?'#edaf62':'#f1d5b5',wx-.4+a*.25,y+1.9,z+5.7,.17,.15,.17);}
  }
  for(let zz=z+2;zz<=z+3;zz++)box(scene,'#eebd73',x+6,y+2,zz,.18,.85,.8,true);
  voxelBox(x-1,y,z+6,9,1,2,'wood');
  // Solid block steps connect the lower path to the porch for the walking camera.
  for(let step=0;step<4;step++)voxelBox(x+2,3,z+10-step,3,step+2,1,'wood');
  const lamp=new THREE.PointLight('#ffc378',0,12,2);lamp.position.set(x+3,y+2,z+7);scene.add(lamp);actors.lamps.push(lamp);
  for(let i=0;i<9;i++){const m=box(scene,'#e7e4cf',x+5,y+11+i*.7,z+1,.65,.65,.65);m.material=new THREE.MeshLambertMaterial({color:'#ece7d6',transparent:true,opacity:.35,depthWrite:false});actors.smoke.push({mesh:m,base:new THREE.Vector3(x+5,y+10.5,z+1),phase:i/9});}
}

function windmill(scene){
  const x=16,z=-8,y=10;
  voxelBox(x-1,y,z-1,3,6,3,'plaster');
  for(let i=0;i<4;i++)voxelBox(x-2+i,y+6+i,z-2,5-i*2>0?5-i*2:1,1,5,'roof');
  for(let h=0;h<6;h++){put(x-1,y+h,z-1,'log');put(x+1,y+h,z-1,'log');put(x-1,y+h,z+1,'log');put(x+1,y+h,z+1,'log');}
  const sails=new THREE.Group();sails.position.set(x,y+5,z+1.8);scene.add(sails);
  for(let a=0;a<4;a++){
    const g=new THREE.Group();g.rotation.z=a*Math.PI/2;sails.add(g);
    box(g,'#604c36',0,2.2,0,.16,5,.18);
    for(let i=0;i<5;i++){box(g,'#e3d9b1',.48,1.25+i*.65,0,.95,.48,.1);}
    box(g,'#8e7855',.95,2.7,0,.1,3.6,.15);
  }
  box(sails,'#6b5035',0,0,.14,.5,.5,.6);actors.mill=sails;
}

function bridge(){
  const z=6,c=Math.round(riverX(z));
  for(let x=c-6;x<=c+6;x++){
    const y=4.7+Math.sin((x-c+6)/12*Math.PI)*.85;
    detail('#a88851',x,y,z,.98,.3,3.3);
    for(const s of [-1,1]){
      detail('#c3a671',x,y+1.2,z+s*1.6,1.06,.16,.16);
      if(x%2===0){detail('#735237',x,y+.45,z+s*1.6,.23,1.8,.23);detail('#c9ad75',x,y+1.4,z+s*1.6,.35,.17,.35);}
    }
  }
}

function pine(x,z,h){
  const y=heightAt(x,z)+1;if(y<5||y>19)return;
  for(let k=0;k<h;k++)put(x,y+k,z,'log');
  for(let k=2;k<=h+2;k++){
    const radius=Math.max(0,Math.floor((h+3-k)/2.2));
    for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
      if(Math.abs(dx)===radius&&Math.abs(dz)===radius&&radius>0)continue;
      if(dx===0&&dz===0&&k<h)continue;
      if(!get(x+dx,y+k,z+dz))put(x+dx,y+k,z+dz,'leaves');
    }
  }
}
function oak(x,z,h){
  const y=heightAt(x,z)+1;if(y<5||y>15)return;
  for(let k=0;k<h;k++)put(x,y+k,z,'log');
  for(let dy=-1;dy<3;dy++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
    if(Math.abs(dx)+Math.abs(dz)>3||(dy===2&&(Math.abs(dx)>1||Math.abs(dz)>1)))continue;
    put(x+dx,y+h+dy,z+dz,'leaves');
  }
}

function sheep(scene,x,z,phase){
  const group=new THREE.Group();scene.add(group);const y=heightAt(x,z)+.5;group.position.set(x,y,z);
  box(group,'#ede8d3',0,.95,0,1.25,1,1.8);box(group,'#ded9bf',0,1.2,-.7,.9,.7,.8);
  box(group,'#a39278',0,1.0,-1.04,.66,.65,.55);
  box(group,'#252e29',-.23,1.12,-1.33,.10,.10,.04);box(group,'#252e29',.23,1.12,-1.33,.10,.10,.04);
  box(group,'#c1b494',-.54,1.25,-.85,.36,.18,.35);box(group,'#c1b494',.54,1.25,-.85,.36,.18,.35);
  const legs=[];for(const dx of [-.39,.39])for(const dz of [-.55,.55])legs.push(box(group,'#736956',dx,.3,dz,.22,.6,.22));
  actors.sheep.push({group,legs,x,z,y,phase});
}

function field(){
  for(let x=12;x<19;x++)for(let z=2;z<8;z++){
    const y=heightAt(x,z);put(x,y,z,'soil');
    if(x%3===0)continue;
    const h=.6+random(x,z)*.7;
    detail('#b6a153',x,y+.5+h*.5,z,.09,h,.09);detail('#dbbd6b',x,y+.5+h,z,.22,.42,.22);
    detail('#9d964d',x-.18,y+.7,z,.35,.09,.09);
  }
  for(let x=11;x<=19;x+=2){const y=heightAt(x,8)+.5;detail('#86704a',x,y+.6,8,.18,1.2,.18);detail('#b19a68',x+.9,y+.9,8,1.8,.13,.15);}
}

function camp(scene){
  const x=-8,z=22,y=heightAt(x,z)+.6;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;detail('#8c8c78',x+Math.cos(a)*.8,y,z+Math.sin(a)*.8,.45,.3,.45);}
  detail('#4e3a29',x,y,z,1.3,.25,.32);detail('#694b30',x,y+.1,z,.32,.25,1.3);
  for(let i=0;i<5;i++){const m=box(scene,i%2?'#ffc253':'#ec793b',x+(random(i)-.5)*.6,y+.4,z+(random(i,3)-.5)*.6,.25,.7,.25,true);actors.flames.push({mesh:m,y:y+.4,phase:i*1.6});}
  const light=new THREE.PointLight('#ffae55',1,8,2);light.position.set(x,y+1.5,z);scene.add(light);actors.lamps.push(light);
  detail('#806044',x+2,y+.25,z,1.1,.6,2.6);detail('#b49461',x+2,y+.57,z,1.1,.08,2.6);
}

export function buildProps(scene){
  cottage(scene);windmill(scene);bridge();field();camp(scene);
  [[-22,-15,7],[-21,-8,6],[-24,0,7],[-20,7,6],[-19,14,7],[-13,19,6],[-5,-17,6],[9,-19,7],[20,-16,7],[23,-6,6],[21,12,6],[16,20,5],[-11,-10,6],[-25,10,5],[-3,20,4]].forEach(p=>pine(...p));
  [[-17,0,5],[-18,10,4],[11,-1,4],[22,4,4],[-7,-7,4]].forEach(p=>oak(...p));
  for(let x=-25;x<25;x++)for(let z=-24;z<25;z++){
    const y=heightAt(x,z);if(y<4||y>16||get(x,y,z)!=='grass'||get(x,y+1,z))continue;
    const r=random(x,z,71);
    if(r>.82){const h=.25+random(x,z)*.4;detail('#7f9344',x,y+.5+h/2,z,.06,h,.23);detail('#91a950',x+.13,y+.5+h/3,z,.27,h*.6,.05);}
    if(r>.974){detail('#4f733c',x,y+.8,z,.07,.6,.07);detail(r>.987?'#e8ae64':'#e5e0b8',x,y+1.05,z,.3,.16,.3);detail('#e2bf55',x,y+1.16,z,.11,.07,.11);}
    if(r<.006){detail('#a19e89',x,y+.72,z,.72,.45,.6);detail('#b0af98',x+.25,y+.65,z+.3,.5,.3,.5);}
  }
  [[-15,12,0],[-12,14,2],[15,13,4]].forEach(p=>sheep(scene,...p));
  // Three little ducks follow the creek.
  for(let i=0;i<3;i++){
    const g=new THREE.Group();g.position.set(riverX(13+i),3.5,13+i*1.3);scene.add(g);
    box(g,'#eee6be',0,.17,0,.55,.35,.8);box(g,'#587c53',0,.42,-.28,.3,.4,.3);box(g,'#d3a04d',0,.4,-.52,.22,.12,.25);
    actors.sheep.push({group:g,legs:[],x:g.position.x,z:g.position.z,y:3.5,phase:i+10,duck:true});
  }
  for(let i=0;i<7;i++){
    const g=new THREE.Group();scene.add(g);box(g,'#e7e8d7',0,0,0,.18,.18,.5);
    const left=box(g,'#e0e1ce',-.45,.05,0,.8,.09,.3),right=box(g,'#e0e1ce',.45,.05,0,.8,.09,.3);
    actors.birds.push({group:g,left,right,phase:i*.9,radius:17+i*1.2});
  }
  for(let i=0;i<10;i++){
    const g=new THREE.Group();g.position.set((random(i,89)-.5)*150,36+random(i,47)*15,(random(i,67)-.5)*100-30);scene.add(g);
    for(let j=0;j<7;j++){
      const m=box(g,'#fff7e2',(j-3)*2.3,Math.floor(random(i,j)*2)*1.3,(random(i,j+50)-.5)*4,3.5,1.5+random(j,i)*1.6,3.8);
      m.castShadow=false;m.material=new THREE.MeshLambertMaterial({color:'#fff8e7',transparent:true,opacity:.8,depthWrite:false});
    }
    actors.clouds.push({group:g,x:g.position.x});
  }
  for(let i=0;i<35;i++){
    const m=box(scene,'#e3ed91',0,0,0,.09,.09,.09,true);m.castShadow=false;
    actors.fireflies.push({mesh:m,x:(random(i,8)-.5)*44,z:(random(i,4)-.5)*44,phase:i*.8});
  }
  for(const [color,items]of staticBatches){
    const mesh=new THREE.InstancedMesh(cube,mat(color),items.length),dummy=new THREE.Object3D();
    items.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
}

export function animateProps(t,dt,night){
  if(actors.mill)actors.mill.rotation.z=-t*.16;
  for(const s of actors.sheep){
    if(s.duck){s.group.position.x=s.x+Math.sin(t*.3+s.phase)*.7;s.group.position.y=3.55+Math.sin(t*1.2+s.phase)*.06;s.group.rotation.y=Math.sin(t*.25+s.phase)*.5;continue;}
    s.group.position.x=s.x+Math.sin(t*.16+s.phase)*.6;s.group.rotation.y=Math.sin(t*.1+s.phase)*.8;
    s.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*2+s.phase+i*Math.PI)*.12);
  }
  for(const b of actors.birds){const a=t*.075+b.phase;b.group.position.set(Math.cos(a)*b.radius,26+Math.sin(a*2)*2,-5+Math.sin(a)*b.radius*.6);b.group.rotation.y=-a;b.left.rotation.z=Math.sin(t*3.7+b.phase)*.35;b.right.rotation.z=-b.left.rotation.z;}
  for(const c of actors.clouds){c.group.position.x=c.x+Math.sin(t*.012)*8;}
  for(const s of actors.smoke){const p=(t*.09+s.phase)%1;s.mesh.position.copy(s.base).add(new THREE.Vector3(p*2,p*7,Math.sin(p*4)*.4));s.mesh.scale.setScalar(.45+p*1.15);s.mesh.rotation.y=p*.8;s.mesh.material.opacity=(1-p)*.3;}
  for(const f of actors.flames){f.mesh.scale.y=.4+Math.sin(t*8+f.phase)*.2;f.mesh.position.y=f.y+Math.sin(t*5+f.phase)*.1;}
  for(const f of actors.fireflies){f.mesh.visible=night>.2;f.mesh.position.set(f.x+Math.sin(t*.4+f.phase)*1.5,heightAt(f.x,f.z)+2.5+Math.sin(t*.7+f.phase)*.8,f.z+Math.cos(t*.3+f.phase)*1.3);f.mesh.scale.setScalar(.07+Math.sin(t*2+f.phase)*.035);}
}
