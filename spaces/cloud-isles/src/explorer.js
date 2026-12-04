import * as THREE from 'three';
import {get,heightAt} from './terrain.js';
import {blocked,supportAt} from './navigation.js';

const CAMP={x:-8,z:18};
const HEIGHT=1.85;
const clamp=THREE.MathUtils.clamp;
export function createExplorer(scene){
  const avatar=new THREE.Group();avatar.name='cloud-isles-explorer';scene.add(avatar);
  const geometry=new THREE.BoxGeometry(1,1,1),materials=new Map();
  function cube(parent,color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.88}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  const torso=new THREE.Group();torso.position.y=.7;avatar.add(torso);
  cube(torso,'#407779',0,.3,0,.59,.65,.33);
  cube(torso,'#345f65',0,.04,0,.62,.12,.37);
  cube(torso,'#e7bc6d',0,.53,-.19,.6,.13,.08);
  cube(torso,'#f3d184',.21,.32,-.2,.11,.35,.08);
  cube(torso,'#9b7142',0,.27,.25,.46,.48,.22);
  cube(torso,'#c9a567',0,.53,.27,.5,.12,.26);
  for(const x of [-.18,.18])cube(torso,'#e5c78b',x,.32,.38,.055,.38,.035);
  cube(torso,'#688b79',.28,.3,.27,.09,.25,.12);
  const head=new THREE.Group();head.position.y=1.4;avatar.add(head);
  cube(head,'#dcb897',0,0,0,.47,.45,.44);
  cube(head,'#594b3b',0,.16,.045,.49,.16,.4);
  cube(head,'#594b3b',-.22,.02,.075,.05,.3,.32);
  cube(head,'#594b3b',.22,.02,.075,.05,.3,.32);
  cube(head,'#d4be87',0,.28,0,.59,.14,.57);
  cube(head,'#aa996a',0,.4,.025,.44,.13,.42);
  cube(head,'#567a64',0,.3,-.291,.59,.05,.02);
  for(const x of [-.11,.11]){
    cube(head,'#243f3c',x,.025,-.226,.06,.06,.017);
    cube(head,'#fff1d0',x-.012,.04,-.239,.017,.02,.01);
  }
  cube(head,'#ba876d',0,-.1,-.23,.08,.025,.02);
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=new THREE.Group();arm.position.set(s*.4,1.25,0);avatar.add(arm);arms.push(arm);
    cube(arm,'#447b7b',0,-.22,0,.2,.44,.26);
    cube(arm,'#dcb897',0,-.49,0,.18,.17,.22);
    const leg=new THREE.Group();leg.position.set(s*.155,.68,0);avatar.add(leg);legs.push(leg);
    cube(leg,'#3d5254',0,-.23,0,.24,.46,.27);
    cube(leg,'#655545',0,-.57,-.035,.27,.18,.37);
    cube(leg,'#ab9470',0,-.65,-.035,.28,.045,.38);
  }
  const ripple=new THREE.Mesh(new THREE.RingGeometry(.35,.39,32),new THREE.MeshBasicMaterial({color:'#d9f1ce',transparent:true,opacity:.4,side:THREE.DoubleSide,depthWrite:false}));
  ripple.rotation.x=-Math.PI/2;ripple.visible=false;scene.add(ripple);
  const position=new THREE.Vector3(),target=new THREE.Vector3(),desired=new THREE.Vector3(),offset=new THREE.Vector3(),candidate=new THREE.Vector3();
  let yaw=0,pitch=-.42,vertical=0,grounded=false,view='third',phase=0,jumpHeld=false,bodyYaw=0,distance=6.4;
  function ground(x,z,foot){
    return supportAt(x,z,foot);
  }
  function respawn(){
    position.set(CAMP.x,ground(CAMP.x,CAMP.z,heightAt(CAMP.x,CAMP.z)+.6),CAMP.z);
    yaw=0;pitch=-.42;vertical=0;grounded=true;bodyYaw=0;jumpHeld=false;
    avatar.position.copy(position);
  }
  respawn();
  function restore(data){
    if(Array.isArray(data)&&data.length===3&&data.every(Number.isFinite)&&Math.abs(data[0])<32&&Math.abs(data[2])<32&&data[1]>-15&&data[1]<40&&!blocked(data[0],data[2],data[1])){
      position.fromArray(data);vertical=0;grounded=false;
    }
    avatar.position.copy(position);
  }
  function update(dt,keys){
    const w=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    const r=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    const swimming=heightAt(position.x,position.z)<=2&&position.y<3.4;
    const running=keys.has('ShiftLeft')||keys.has('ShiftRight');
    const speed=swimming?2.5:running?7.2:4.25,length=Math.hypot(w,r)||1;
    const dx=(-Math.sin(yaw)*w+Math.cos(yaw)*r)/length*speed*dt;
    const dz=(-Math.cos(yaw)*w-Math.sin(yaw)*r)/length*speed*dt;
    const beforeX=position.x,beforeZ=position.z;
    for(const [axis,delta] of [['x',dx],['z',dz]]){
      const nx=position.x+(axis==='x'?delta:0),nz=position.z+(axis==='z'?delta:0);
      if(!blocked(nx,nz,position.y))position[axis]+=delta;
      else if(grounded){
        const step=ground(nx,nz,position.y+.52);
        if(step>position.y+.01&&step-position.y<=.52&&!blocked(nx,nz,step)){
          position[axis]+=delta;position.y=step;vertical=0;
        }
      }
    }
    const jump=keys.has('Space');
    if(jump&&!jumpHeld&&grounded){vertical=7.2;grounded=false;}
    jumpHeld=jump;
    const oldFoot=position.y;vertical-=20*dt;position.y+=vertical*dt;
    if(vertical>0){
      for(const x of [-.23,.23])for(const z of [-.23,.23]){
        const ceiling=Math.round(position.y+HEIGHT);
        if(get(Math.round(position.x+x),ceiling,Math.round(position.z+z))){position.y=Math.min(position.y,ceiling-.5-HEIGHT);vertical=0;}
      }
    }
    const floor=ground(position.x,position.z,Math.max(oldFoot,position.y));
    if(position.y<=floor&&vertical<=0){position.y=floor;vertical=0;grounded=true;}else grounded=false;
    let rescued=false;
    if(position.y<-18){respawn();rescued=true;}
    const traveled=Math.hypot(position.x-beforeX,position.z-beforeZ),moving=traveled>.0002;
    if(moving){
      const facing=Math.atan2(-(position.x-beforeX),-(position.z-beforeZ));
      bodyYaw+=Math.atan2(Math.sin(facing-bodyYaw),Math.cos(facing-bodyYaw))*(1-Math.exp(-dt*14));
      phase+=traveled*(running?6:7.5);
    }
    const swing=moving&&grounded?Math.sin(phase)*(running?.9:.65):Math.sin(phase)*Math.exp(-dt*20)*.05;
    legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
    arms[0].rotation.x=-swing*.8;arms[1].rotation.x=swing*.8;
    if(!grounded){arms[0].rotation.z=-.18;arms[1].rotation.z=.18;}else{arms[0].rotation.z=0;arms[1].rotation.z=0;}
    torso.position.y=.7+(moving&&grounded?Math.abs(Math.sin(phase))*.035:Math.sin(performance.now()*.0018)*.012);
    avatar.position.copy(position);if(swimming)avatar.position.y-=.45;avatar.rotation.y=bodyYaw;
    head.rotation.y=clamp(Math.atan2(Math.sin(yaw-bodyYaw),Math.cos(yaw-bodyYaw)),-.6,.6);
    ripple.visible=swimming;ripple.position.set(position.x,3.31,position.z);
    ripple.scale.setScalar(.9+Math.sin(performance.now()*.004)*.14);
    return {rescued,moving,swimming};
  }
  function clipCamera(eye,point){
    offset.copy(point).sub(eye);const len=offset.length();offset.normalize();
    for(let t=.35;t<len;t+=.16){
      candidate.copy(eye).addScaledVector(offset,t);
      if(get(Math.round(candidate.x),Math.round(candidate.y),Math.round(candidate.z)))return point.copy(eye).addScaledVector(offset,Math.max(.3,t-.28));
    }
    return point;
  }
  function updateCamera(camera,dt,snap=false){
    if(view==='first'){
      avatar.visible=false;camera.position.copy(position).add(new THREE.Vector3(0,1.6,0));
      camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);return;
    }
    target.copy(position);target.y+=1.3;
    desired.set(Math.sin(yaw)*Math.cos(pitch)*distance,-Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance).add(target);
    clipCamera(target,desired);
    if(snap)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-dt*15));
    clipCamera(target,camera.position);camera.lookAt(target);
    avatar.visible=camera.position.distanceTo(target)>1.05;
  }
  return {
    avatar,position,respawn,restore,update,updateCamera,
    look(dx,dy){yaw-=dx*.003;pitch=clamp(pitch-dy*.003,view==='third'?-1.25:-1.48,view==='third'?1.05:1.48);},
    zoom(amount){distance=clamp(distance+amount*.007,2.5,8);},
    setView(value){const next=value==='first'?'first':'third';if(next!==view)pitch=next==='first'?0:-.42;view=next;},
    get view(){return view;},get yaw(){return yaw;},get grounded(){return grounded;},
  };
}
