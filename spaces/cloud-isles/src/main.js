import './style.css';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {blocks,get,put,key,random,heightAt,riverX,generateTerrain,meshTerrain,makeAtlas} from './terrain.js';
import {buildProps,animateProps,actors,box} from './props.js';
import {makeWater} from './water.js';
import {createExplorer} from './explorer.js';
import {createArrival} from './cinematic.js';
import {createProgressStore} from './progress.js';
import {landmarks,reachedLandmarks,nearestLandmark} from './discovery.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch=matchMedia('(pointer: coarse)').matches;
const mobileControls=()=>touch||innerWidth<760||(innerWidth<1000&&innerHeight<520);
const state={mode:'orbit',building:false,time:'day',night:0,warmth:0,animate:!reducedMotion,sound:false,selected:'grass',orbit:false};
const icons={
  sound:'<path d="m8 6-4 3H1v6h3l4 3V6Z"/><path d="M12 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  camera:'<rect x="2" y="6" width="20" height="15" rx="2"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  walk:'<circle cx="13" cy="4" r="2"/><path d="m7 21 3-6 1-7 4 1 3 5m-7-6-4 4-3 1m6 2 5 2 1 5"/>',
  sun:'<rect x="8" y="8" width="8" height="8" rx="1"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2"/><path d="m18 3 3 1-1 3"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10L3 7m9 5 9-5m-9 5v10"/>'
};
$$('[data-icon]').forEach(el=>el.outerHTML=`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${icons[el.dataset.icon]}</svg>`);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});}catch(e){$('#loading').hidden=true;$('#error').hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:2));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
$('#world').appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','拖动旋转方块山谷，滚轮缩放');
const scene=new THREE.Scene();scene.background=new THREE.Color('#a8c7bd');scene.fog=new THREE.FogExp2('#a8c7bd',.0037);
const camera=new THREE.PerspectiveCamera(39,innerWidth/innerHeight,.1,600);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=12;controls.maxDistance=260;controls.maxPolarAngle=Math.PI*.62;controls.minPolarAngle=.12;controls.autoRotateSpeed=.38;controls.target.set(0,6,0);
const sun=new THREE.DirectionalLight('#fff0c5',3.1);sun.position.set(-38,65,38);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:170});sun.shadow.normalBias=.045;sun.shadow.bias=-.00015;sun.shadow.radius=2;scene.add(sun);
const hemi=new THREE.HemisphereLight('#c9e4dc','#615642',2.1);scene.add(hemi);
const fill=new THREE.DirectionalLight('#d5e7df',.6);fill.position.set(40,25,-20);scene.add(fill);
const skyUniform={top:{value:new THREE.Color('#78aeb6')},bottom:{value:new THREE.Color('#dce5ca')}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(280,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:skyUniform,
  vertexShader:'varying vec3 vPosition;void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 vPosition;void main(){float h=normalize(vPosition).y;gl_FragColor=vec4(mix(bottom,top,smoothstep(-.08,.75,h)),1.);\n#include <colorspace_fragment>\n}'}));scene.add(sky);
const celestial=box(scene,'#fff0c1',-85,21,-110,9,9,1,true);celestial.castShadow=false;celestial.lookAt(0,0,0);
const starPositions=[];for(let i=0;i<700;i++){const a=random(i,7)*Math.PI*2,h=-.5+random(i,44)*1.45,r=Math.sqrt(1-h*h);starPositions.push(Math.cos(a)*r*230,h*230,Math.sin(a)*r*230);}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:'#e2edda',size:.65,transparent:true,opacity:0,depthWrite:false,fog:false}));scene.add(stars);

generateTerrain();buildProps(scene);
const original=new Map(blocks),edits=new Map(),history=[],found=new Set();
const explorer=createExplorer(scene);let restoring=false,tracked=null,saveTick=0,lastSavedPosition=explorer.position.clone();
const runtime=window.goBotSpace;
const progress=createProgressStore({
  read:async()=>runtime?(await runtime.data.read()).value:JSON.parse(localStorage.getItem('cloud-isles-progress')||'{}'),
  write:async value=>{if(runtime)await runtime.data.write(value);else localStorage.setItem('cloud-isles-progress',JSON.stringify(value));},
  onStatus:status=>{const labels={loading:'正在读取存档…',saved:runtime?'已保存到 Space':'本机预览 · 已保存',dirty:'有新进展，准备保存…',saving:'正在保存…','save-error':'保存失败 · 点击重试','load-error':'存档未加载 · 点击重试'};const button=$('#save-state');button.dataset.status=status;button.textContent=labels[status];button.disabled=['loading','saving'].includes(status);$('#save-hint').textContent=edits.size+' 处搭建改动 · '+labels[status];},
});
const terrainMaterial=new THREE.MeshStandardMaterial({map:makeAtlas(),vertexColors:true,roughness:1});
// Make lamp blocks luminous while preserving a single terrain draw call.
terrainMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\nif(vMapUv.x>.5 && vMapUv.x<.75 && vMapUv.y>.25 && vMapUv.y<.5) totalEmissiveRadiance=diffuseColor.rgb*.65;`);};
let terrain=meshTerrain(terrainMaterial);scene.add(terrain);
const water=makeWater(scene);
// Floating wisps below the island soften the stone silhouette.
const mistMaterial=new THREE.MeshBasicMaterial({color:'#dce5cf',transparent:true,opacity:.15,depthWrite:false});
for(let i=0;i<12;i++){
  const g=new THREE.Mesh(new THREE.BoxGeometry(10+random(i,3)*14,1.2,5+random(i,5)*7),mistMaterial);g.position.set((random(i,9)-.5)*100,-24-random(i,1)*10,(random(i,12)-.5)*65);scene.add(g);
}

const views={home:{position:[70,45,80],target:[0,1,0]},cabin:{position:[8,22,33],target:[-10,10,3]},waterfall:{position:[36,12,51],target:[3,0,19]},overhead:{position:[32,85,38],target:[0,3,0]}};
let tween=null,arrival=null,lastAspect=innerWidth/innerHeight;
function adjustedView(name){const v=views[name];const p=new THREE.Vector3(...v.position),target=new THREE.Vector3(...v.target),aspect=innerWidth/innerHeight;if(name==='home')p.sub(target).multiplyScalar(Math.max(1,1.12/aspect)).add(target);return {p,target};}
function goView(name,instant=false){
  if(state.mode==='walk')exitWalk(false);state.orbit=false;controls.autoRotate=false;$('#orbit').setAttribute('aria-pressed','false');
  const {p,target}=adjustedView(name);
  if(instant||reducedMotion){camera.position.copy(p);controls.target.copy(target);controls.update();}else tween={from:camera.position.clone(),to:p,targetFrom:controls.target.clone(),targetTo:target,start:performance.now(),duration:1300};
  $$('[data-view]').forEach(b=>{const on=b.dataset.view===name;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});
}
function resize(){const w=innerWidth,h=innerHeight,nextAspect=w/h;if(state.mode==='orbit'&&$('[data-view=home]')?.classList.contains('active')){const ratio=Math.max(1,1.12/nextAspect)/Math.max(1,1.12/lastAspect);camera.position.sub(controls.target).multiplyScalar(ratio).add(controls.target);}lastAspect=nextAspect;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=state.mode==='walk'?(explorer.view==='third'?(w/h<.8?72:60):75):39;camera.clearViewOffset();camera.updateProjectionMatrix();if(state.mode==='walk')$('#touch-controls').hidden=!mobileControls();}
resize();goView('home',true);addEventListener('resize',resize);
controls.addEventListener('start',()=>tween=null);
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>goView(b.dataset.view)));
$('#home').addEventListener('click',e=>{e.preventDefault();goView('home');});
$('#orbit').addEventListener('click',()=>{if(state.mode==='walk')exitWalk();state.orbit=!state.orbit;controls.autoRotate=state.orbit;$('#orbit').setAttribute('aria-pressed',state.orbit);});

const themes={
  day:{sky:'#5599b6',horizon:'#c2e0d3',fog:'#a4c8c2',sun:'#fff2d4',sunIntensity:2.7,hemi:1.55,fill:.65,exposure:1.08,night:0,warmth:0,pos:[-38,65,38]},
  sunset:{sky:'#8e9ca6',horizon:'#eeb993',fog:'#d0aa8f',sun:'#ffb56d',sunIntensity:3.5,hemi:1.45,fill:.45,exposure:1.16,night:0,warmth:1,pos:[-55,24,30]},
  night:{sky:'#10253e',horizon:'#4a6673',fog:'#304954',sun:'#b4d3ec',sunIntensity:.75,hemi:.85,fill:.25,exposure:1.05,night:1,warmth:0,pos:[-25,65,-30]}
};
let activeTheme=themes.day;
function setTime(name){state.time=name;activeTheme=themes[name];document.body.classList.toggle('night',name==='night');$$('[data-time]').forEach(b=>{const on=b.dataset.time===name;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});if(!restoring)persist();}
$$('[data-time]').forEach(b=>b.addEventListener('click',()=>setTime(b.dataset.time)));
const colorScratch=new THREE.Color(),sunPosition=new THREE.Vector3();
function updateLighting(dt){const p=1-Math.exp(-dt*2.1),v=activeTheme;state.night=THREE.MathUtils.lerp(state.night,v.night,p);state.warmth=THREE.MathUtils.lerp(state.warmth,v.warmth,p);
  skyUniform.top.value.lerp(colorScratch.set(v.sky),p);skyUniform.bottom.value.lerp(colorScratch.set(v.horizon),p);scene.fog.color.lerp(colorScratch.set(v.fog),p);scene.background.copy(scene.fog.color);
  sun.color.lerp(colorScratch.set(v.sun),p);sun.intensity=THREE.MathUtils.lerp(sun.intensity,v.sunIntensity,p);sun.position.lerp(sunPosition.set(...v.pos),p);
  hemi.intensity=THREE.MathUtils.lerp(hemi.intensity,v.hemi,p);fill.intensity=THREE.MathUtils.lerp(fill.intensity,v.fill,p);renderer.toneMappingExposure=THREE.MathUtils.lerp(renderer.toneMappingExposure,v.exposure,p);
  water.uniform.night.value=state.night;water.uniform.warmth.value=state.warmth;stars.material.opacity=state.night*.9;
  celestial.material.color.lerp(colorScratch.set(state.time==='night'?'#d1e3d9':'#fff0c1'),p);celestial.material.emissive.copy(celestial.material.color);
  actors.lamps.forEach(l=>l.intensity=.7+state.night*8+state.warmth*2);mistMaterial.color.copy(scene.fog.color);
}

const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(0,0);let pointerInside=false,down=null;
const highlight=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012,1.012,1.012)),new THREE.LineBasicMaterial({color:'#fff4bc',transparent:true,opacity:.85,depthTest:true}));highlight.visible=false;scene.add(highlight);
function pick(){raycaster.setFromCamera(state.mode==='walk'?new THREE.Vector2(0,0):pointer,camera);const hit=raycaster.intersectObject(terrain)[0];if(state.mode==='walk'&&hit&&hit.point.distanceTo(explorer.position)>9)return null;return hit;}
function blockPosition(hit,place){const p=hit.point.clone().addScaledVector(hit.face.normal,place?.501:-.001);return [Math.round(p.x),Math.round(p.y),Math.round(p.z)];}
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2800);}
function persist(){if(!restoring)progress.queue({edits:[...edits],found:[...found],player:explorer.position.toArray(),view:explorer.view,time:state.time});}
function rebuild(){scene.remove(terrain);terrain.geometry.dispose();terrain=meshTerrain(terrainMaterial);scene.add(terrain);}
function editBlock(remove=false){const hit=pick();if(!hit)return;const p=blockPosition(hit,!remove),k=key(...p);if(Math.abs(p[0])>32||Math.abs(p[2])>32||p[1]<-10||p[1]>36){toast('在岛屿附近搭建吧，高度范围是 −10 至 36。');return;}
  if(edits.size>=2500&&!edits.has(k)){toast('已达到 2500 处改动，可以撤销或恢复原始方块。');return;}
  if(!progress.ready)return;if(state.mode==='walk'&&!remove&&Math.hypot(p[0]-explorer.position.x,p[2]-explorer.position.z)<.8&&p[1]<explorer.position.y+1.9&&p[1]>explorer.position.y-.3){toast('脚下留一点空间，再往旁边搭。');return;}
  const before=blocks.get(k)||null,after=remove?null:state.selected;history.push([k,before]);if(after===null)blocks.delete(k);else blocks.set(k,after);if(original.get(k)===(after||undefined))edits.delete(k);else edits.set(k,after);rebuild();persist();clickSound(remove?180:400);
}
function undo(){const item=history.pop();if(!item){toast('还没有可以撤销的改动。');return;}const[k,v]=item;if(v===null)blocks.delete(k);else blocks.set(k,v);if(original.get(k)===(v||undefined))edits.delete(k);else edits.set(k,v);rebuild();persist();}
$('#undo').addEventListener('click',undo);
function toggleBuild(){state.building=!state.building;document.body.classList.toggle('building',state.building);$('#build-tray').hidden=!state.building;$('#build').setAttribute('aria-pressed',state.building);$('#quick-build').setAttribute('aria-pressed',state.building);updatePerspective();highlight.visible=false;$('#touch-place').hidden=!state.building;$('#touch-remove').hidden=!state.building;if(state.building){state.orbit=false;controls.autoRotate=false;$('#orbit').setAttribute('aria-pressed','false');toast('选择材料，点击表面放一块；Shift + 点击移除。');}}
$('#build').addEventListener('click',toggleBuild);
function selectBlock(type){state.selected=type;$$('[data-block]').forEach(b=>{const on=b.dataset.block===type;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});}
$$('[data-block]').forEach(b=>b.addEventListener('click',()=>selectBlock(b.dataset.block)));
renderer.domElement.addEventListener('pointermove',e=>{
  pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);pointerInside=true;
  if(state.mode==='walk'){
    if(document.pointerLockElement===renderer.domElement)explorer.look(e.movementX,e.movementY);
    else if(down?.id===e.pointerId){explorer.look(e.clientX-down.lastX,e.clientY-down.lastY);down.lastX=e.clientX;down.lastY=e.clientY;}
  }
});
renderer.domElement.addEventListener('pointerleave',()=>pointerInside=false);
renderer.domElement.addEventListener('pointerdown',e=>{
  if(down&&down.id!==e.pointerId)return;
  down={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,time:performance.now(),button:e.button};
  pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);pointerInside=true;
  if(state.mode==='walk'&&!document.pointerLockElement)renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointerup',e=>{
  if(down?.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<5&&performance.now()-down.time<450&&state.building)editBlock(e.shiftKey||e.button===2);
  down=null;
});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
for(const type of ['pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{if(down?.id===e.pointerId)down=null;});
renderer.domElement.addEventListener('wheel',e=>{if(state.mode==='walk'&&explorer.view==='third'){e.preventDefault();explorer.zoom(e.deltaY);}},{passive:false});
const keys=new Set();
function updatePerspective(){
  $('#perspective').textContent=explorer.view==='third'?'第一人称':'第三人称';$('#perspective').setAttribute('aria-label',explorer.view==='third'?'切换第一人称':'切换第三人称');
  $('#crosshair').hidden=state.mode!=='walk'||!state.building&&explorer.view==='third';
  document.body.classList.toggle('first-person',explorer.view==='first');
  if(state.mode==='walk'){resize();explorer.updateCamera(camera,.016,true);}
}
function beginPlay(){
  if(!progress.ready)return;
  state.mode='walk';tween=null;keys.clear();controls.enabled=false;controls.autoRotate=false;state.orbit=false;$('#orbit').setAttribute('aria-pressed','false');
  document.body.classList.add('walking');$('.world-info').inert=true;$('.views').inert=true;$('#walk-hint').hidden=false;$('#touch-controls').hidden=!mobileControls();$('#adventure-hud').hidden=false;
  resize();updatePerspective();renderJournal();toast(mobileControls()?'左手移动，右手拖动转向。横屏，慢慢逛。':'WASD 移动 · 拖动转向 · Space 跳跃');
}
function finishArrival(){
  arrival=null;$('#intro-overlay').hidden=true;document.body.classList.remove('entering');
  beginPlay();
}
function enterWalk(){
  if(!progress.ready||state.mode==='intro')return;
  if(reducedMotion){beginPlay();return;}
  if(state.building)toggleBuild();
  keys.clear();down=null;tween=null;controls.enabled=false;controls.autoRotate=false;
  const playable=camera.clone();explorer.updateCamera(playable,.016,true);
  const firstPerson=explorer.view==='first';
  const endTarget=firstPerson?playable.position.clone().add(playable.getWorldDirection(new THREE.Vector3()).multiplyScalar(5)):explorer.position.clone().add(new THREE.Vector3(0,1.3,0));
  const endFov=firstPerson?75:innerWidth/innerHeight<.8?72:60;
  arrival={shot:createArrival(camera.position,controls.target,playable.position,endTarget,camera.fov,endFov),elapsed:0,startShift:camera.view?.enabled?camera.view.offsetX/innerWidth:0,firstPerson};
  state.mode='intro';document.body.classList.add('entering');$('.world-info').inert=true;$('.views').inert=true;
  $('#intro-overlay').hidden=false;$('#intro-overlay').style.opacity='1';$('#intro-overlay').dataset.stage='wide';
  explorer.avatar.visible=true;
}
function updateArrival(dt){
  if(!arrival)return;
  arrival.elapsed+=dt;const frame=arrival.shot.sample(arrival.elapsed,arrival.firstPerson?75:innerWidth/innerHeight<.8?72:60);
  camera.position.copy(frame.position);camera.lookAt(frame.target);camera.fov=frame.fov;
  if(frame.lensShift>.001&&arrival.startShift)camera.setViewOffset(innerWidth,innerHeight,arrival.startShift*frame.lensShift*innerWidth,0,innerWidth,innerHeight);else camera.clearViewOffset();
  camera.updateProjectionMatrix();$('#intro-overlay').dataset.stage=frame.t<.27?'wide':frame.t<.64?'approach':'arrival';
  if(arrival.firstPerson)explorer.avatar.visible=camera.position.distanceTo(explorer.position.clone().add(new THREE.Vector3(0,1.3,0)))>1.05;
  $('#intro-overlay').style.opacity=String(1-THREE.MathUtils.smoothstep(frame.t,.94,1));
  if(frame.t>=1)finishArrival();
}
$('#skip-intro').addEventListener('click',finishArrival);
function exitWalk(reset=true){
  persist();state.mode='orbit';document.exitPointerLock?.();keys.clear();down=null;controls.enabled=true;explorer.avatar.visible=true;
  document.body.classList.remove('walking','immersive');$('#hud-toggle').textContent='收起界面';$('.world-info').inert=false;$('.views').inert=false;$('#walk-hint').hidden=true;$('#crosshair').hidden=true;$('#touch-controls').hidden=true;$('#adventure-hud').hidden=true;$('#journal-panel').hidden=true;resize();if(reset)goView('home');
}
function changePerspective(){explorer.setView(explorer.view==='third'?'first':'third');updatePerspective();persist();}
function returnCamp(){keys.clear();explorer.respawn();if(state.mode==='walk')explorer.updateCamera(camera,.016,true);persist();toast('已回到营地旁的小径，重新出发。');}
$('#explore').addEventListener('click',enterWalk);$('#exit-explore').addEventListener('click',()=>exitWalk());
$('#perspective').addEventListener('click',changePerspective);
$('#quick-build').addEventListener('click',toggleBuild);
$('#hud-toggle').addEventListener('click',()=>{const on=document.body.classList.toggle('immersive');$('#hud-toggle').textContent=on?'显示界面':'收起界面';$('#journal-panel').hidden=true;keys.clear();});$('#return-camp').addEventListener('click',returnCamp);
$('#lock-view').addEventListener('click',()=>{try{const pending=renderer.domElement.requestPointerLock?.();pending?.catch(()=>toast('当前环境支持拖动转向，请按住画面拖动。'));}catch{toast('按住画面拖动即可转向。');}});
$('#touch-place').addEventListener('click',()=>editBlock(false));$('#touch-remove').addEventListener('click',()=>editBlock(true));
document.addEventListener('pointerlockerror',()=>toast('按住画面拖动即可转向。'));
function updateWalk(dt){
  const active=keys;const result=explorer.update(dt,active);explorer.updateCamera(camera,dt);
  if(result.rescued){persist();toast('云海接住了你，已送回安全的小径。');}
  const reached=reachedLandmarks(explorer.position,found);
  if(reached.length){for(const landmark of reached)found.add(landmark.id);renderJournal();persist();toast(found.size===landmarks.length?'五段山野回响已集齐。现在，整座岛都是你的旅程。':'发现 '+reached[0].name+' · '+found.size+' / '+landmarks.length);clickSound(660);}
  saveTick+=dt;if(saveTick>3){saveTick=0;if(explorer.position.distanceTo(lastSavedPosition)>.4){lastSavedPosition.copy(explorer.position);persist();}}
}
function renderJournal(){
  $('#discovery-count').textContent=found.size+' / '+landmarks.length;
  $('#journey-fill').style.width=(found.size/landmarks.length*100)+'%';
  $('#landmark-list').replaceChildren(...landmarks.map((p,i)=>{
    const row=document.createElement('button');row.className='landmark'+(found.has(p.id)?' discovered':'');row.dataset.landmark=p.id;
    const number=document.createElement('span');number.className='landmark-number';number.textContent=found.has(p.id)?'✓':String(i+1).padStart(2,'0');
    const content=document.createElement('span'),name=document.createElement('b'),hint=document.createElement('small');name.textContent=p.name;hint.textContent=found.has(p.id)?p.tag+' · 已抵达':p.hint;content.append(name,hint);row.append(number,content);
    row.addEventListener('click',()=>{tracked=p.id;$('#journal-panel').hidden=true;toast(found.has(p.id)?'这一段风景已留在手记里。':'已标记 '+p.name+'，跟随方向提示寻找。');});return row;
  }));
}
$('#journal-toggle').addEventListener('click',()=>{keys.clear();document.exitPointerLock?.();$('#journal-panel').hidden=!$('#journal-panel').hidden;});
function navigationLabel(){
  const point=nearestLandmark(explorer.position,found,tracked);
  if(!point)return '五处风景已发现 · 继续写自己的故事';
  const dx=point.x-explorer.position.x,dz=point.z-explorer.position.z;
  const angle=Math.atan2(-dx,-dz)-explorer.yaw;
  const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  const arrow=Math.abs(bearing)<.4?'↑':Math.abs(bearing)>2.6?'↓':bearing>0?'←':'→';
  return arrow+' '+point.name+' · '+Math.round(Math.hypot(dx,dz))+' 米';
}
$$('[data-move]').forEach(button=>{
  let pointerId=null;
  button.addEventListener('pointerdown',e=>{e.preventDefault();if(pointerId!==null)return;pointerId=e.pointerId;keys.add(button.dataset.move);button.setPointerCapture(e.pointerId);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{if(e.pointerId===pointerId){keys.delete(button.dataset.move);pointerId=null;}});
});
const joystick=$('#joystick'),stick=$('#joystick-stick');let joystickPointer=null;
function clearJoystick(){for(const code of ['KeyW','KeyA','KeyS','KeyD'])keys.delete(code);stick.style.transform='translate(0px,0px)';joystickPointer=null;}
function moveJoystick(e){
  if(e.pointerId!==joystickPointer)return;
  const bounds=joystick.getBoundingClientRect(),x=e.clientX-bounds.left-bounds.width/2,y=e.clientY-bounds.top-bounds.height/2,length=Math.hypot(x,y),scale=Math.min(1,38/(length||1));
  const dx=x*scale,dy=y*scale;stick.style.transform='translate('+dx+'px,'+dy+'px)';
  for(const [code,on]of [['KeyW',dy<-9],['KeyS',dy>9],['KeyA',dx<-9],['KeyD',dx>9]])on?keys.add(code):keys.delete(code);
}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();if(joystickPointer!==null)return;joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoystick(e);});
joystick.addEventListener('pointermove',moveJoystick);
for(const type of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(type,e=>{if(e.pointerId===joystickPointer)clearJoystick();});
async function loadProgress(){
  $('#explore').disabled=true;$('#build').disabled=true;
  try{
    const saved=await progress.load();restoring=true;blocks.clear();for(const [k,v]of original)blocks.set(k,v);edits.clear();
    for(const [k,v]of saved.edits){edits.set(k,v);if(v===null)blocks.delete(k);else blocks.set(k,v);}
    found.clear();for(const id of saved.found)if(landmarks.some(p=>p.id===id))found.add(id);
    explorer.restore(saved.player);explorer.setView(saved.view);setTime(saved.time);rebuild();renderJournal();updatePerspective();restoring=false;
    $('#explore').disabled=false;$('#build').disabled=false;
  }catch(error){restoring=false;console.warn('Progress load failed:',error);toast('暂时无法读取存档。点击左下角重试，已有存档不会被覆盖。');}
}
$('#save-state').addEventListener('click',()=>{if(!progress.ready)loadProgress();else progress.retry();});
loadProgress();

let audioCtx=null,master=null,birdTimer=null;
function setupSound(){
  if(audioCtx)return;audioCtx=new (window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=0;master.connect(audioCtx.destination);
  const buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*4,audioCtx.sampleRate),data=buffer.getChannelData(0);let prev=0;
  for(let i=0;i<data.length;i++){prev=(prev+(Math.random()*2-1)*.02)/1.02;data[i]=prev*3.5;}
  const noise=audioCtx.createBufferSource();noise.buffer=buffer;noise.loop=true;const low=audioCtx.createBiquadFilter();low.type='lowpass';low.frequency.value=800;noise.connect(low);low.connect(master);noise.start();
  birdTimer=setInterval(()=>{if(!state.sound||document.hidden)return;const t=audioCtx.currentTime;for(let i=0;i<3;i++){const o=audioCtx.createOscillator(),gain=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(1800+i*220,t+i*.15);o.frequency.exponentialRampToValueAtTime(2900+i*90,t+i*.15+.07);gain.gain.setValueAtTime(0,t+i*.15);gain.gain.linearRampToValueAtTime(.018,t+i*.15+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+i*.15+.14);o.connect(gain);gain.connect(master);o.start(t+i*.15);o.stop(t+i*.15+.15);}},5300);
}
async function toggleSound(){try{setupSound();await audioCtx.resume();state.sound=!state.sound;master.gain.setTargetAtTime(state.sound?Number($('#volume').value)/100:0,audioCtx.currentTime,.4);$('#sound').setAttribute('aria-pressed',state.sound);$('#sound').setAttribute('aria-label',state.sound?'关闭自然声音':'开启自然声音');toast(state.sound?'溪流与鸟鸣，已开启。':'自然声音已关闭。');}catch{toast('当前浏览器暂时无法播放声音。');}}
function clickSound(freq){if(!state.sound||!audioCtx)return;const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.5,t+.08);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(master);o.start();o.stop(t+.1);}
$('#sound').addEventListener('click',toggleSound);$('#volume').addEventListener('input',()=>{if(audioCtx&&state.sound)master.gain.setTargetAtTime(Number($('#volume').value)/100,audioCtx.currentTime,.1);});
function capture(){const visible=highlight.visible;highlight.visible=false;renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{highlight.visible=visible;if(!blob){toast('截图未成功，请再试一次。');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`云屿漫游-${state.time}-${Date.now()}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('风景已保存，带走这一刻。');},'image/png');}
$('#capture').addEventListener('click',capture);
$('#settings-toggle').addEventListener('click',()=>$('#settings-panel').hidden=!$('#settings-panel').hidden);
$$('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).hidden=true));
$('#help-toggle').addEventListener('click',()=>{document.exitPointerLock?.();$('#help-dialog').showModal();keys.clear();});$('#help-close').addEventListener('click',()=>$('#help-dialog').close());
$('#help-dialog').addEventListener('click',e=>{if(e.target===$('#help-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#quality').addEventListener('change',()=>{const high=$('#quality').value==='high';renderer.setPixelRatio(Math.min(devicePixelRatio,high?(touch?1.5:2):1));renderer.shadowMap.enabled=high;terrainMaterial.needsUpdate=true;resize();toast(high?'精细画面已开启。':'流畅模式已开启。');});
$('#animate').checked=state.animate;$('#animate').addEventListener('change',()=>state.animate=$('#animate').checked);
let resetArmed=false;
$('#reset-world').addEventListener('click',()=>{if(edits.size===0){toast('山谷还是最初的模样。');return;}if(!resetArmed){resetArmed=true;$('#reset-world').textContent='再次点击，清除全部搭建改动';setTimeout(()=>{resetArmed=false;$('#reset-world').textContent='恢复原始方块';},4000);return;}blocks.clear();for(const[k,v]of original)blocks.set(k,v);edits.clear();history.length=0;rebuild();persist();resetArmed=false;$('#reset-world').textContent='恢复原始方块';toast('山谷恢复了最初的模样。');});
addEventListener('keydown',e=>{if(state.mode==='intro'){if(e.code==='Escape'){e.preventDefault();finishArrival();}return;}if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||$('#help-dialog').open)return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight'].includes(e.code)){if(state.mode==='walk')e.preventDefault();keys.add(e.code);}
  if(e.repeat)return;if((e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){e.preventDefault();undo();return;}if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'){if(!$('#journal-panel').hidden)$('#journal-panel').hidden=true;else if(state.mode==='walk')exitWalk();else if(state.building)toggleBuild();$('#settings-panel').hidden=true;}
  if(e.code==='KeyV')changePerspective();if(e.code==='KeyH')returnCamp();if(e.code==='KeyJ'&&state.mode==='walk')$('#journal-toggle').click();if(e.code==='KeyM')toggleSound();if(e.code==='KeyP')capture();if(e.code==='KeyR')goView('home');if(e.code==='KeyB')toggleBuild();
  if(state.building&&/^Digit[1-5]$/.test(e.code))selectBlock(['grass','wood','stone','leaves','glow'][Number(e.code.slice(-1))-1]);
});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();clearJoystick();down=null;});
document.addEventListener('visibilitychange',()=>{keys.clear();clearJoystick();if(progress.ready){persist();progress.flush();}if(audioCtx&&master)master.gain.setTargetAtTime(document.hidden?0:state.sound?Number($('#volume').value)/100:0,audioCtx.currentTime,.3);});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('图形上下文中断，请刷新页面恢复场景。');});

const clock=new THREE.Clock();let worldTime=0,lastStats=0,frames=0,lastStamp=performance.now();
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);if(document.hidden)return;if(state.animate)worldTime+=dt;
  updateLighting(dt);animateProps(worldTime,dt,state.night);water.update(worldTime);
  if(state.mode==='intro')updateArrival(dt);
  else if(state.mode==='walk'&&!$('#help-dialog').open&&$('#journal-panel').hidden&&$('#settings-panel').hidden)updateWalk(dt);
  else if(state.mode==='orbit'){
    if(tween){const p=Math.min(1,(performance.now()-tween.start)/tween.duration),ease=p*p*(3-2*p);camera.position.lerpVectors(tween.from,tween.to,ease);controls.target.lerpVectors(tween.targetFrom,tween.targetTo,ease);if(p===1)tween=null;}
    controls.update();
  }
  highlight.visible=false;if(state.building&&(pointerInside||state.mode==='walk')){const hit=pick();if(hit){highlight.position.set(...blockPosition(hit,false));highlight.visible=true;}}
  $('#compass-needle').style.transform=`rotate(${-THREE.MathUtils.radToDeg(Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z))}deg)`;
  renderer.render(scene,camera);frames++;const now=performance.now();if(now-lastStats>1000){const fps=Math.round(frames*1000/(now-lastStamp));$('#render-status').textContent=state.mode==='walk'?`XYZ ${explorer.position.toArray().map(v=>v.toFixed(1)).join(' / ')}  ·  ${fps} FPS`:`${blocks.size.toLocaleString('en-US')} BLOCKS  /  ${fps} FPS`;lastStats=now;lastStamp=now;frames=0;if(state.mode==='walk')$('#navigation-hint').textContent=navigationLabel();}
}
frame();$('#loading').hidden=true;
addEventListener('pagehide',()=>{if(progress.ready){persist();progress.flush();}keys.clear();});
// Read-only developer diagnostics. Gameplay stays driven by real input.
window.cloudIsles={get state(){return {...state,view:explorer.view,player:explorer.position.toArray(),grounded:explorer.grounded,found:[...found],blocks:blocks.size,edits:edits.size,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,camera:camera.position.toArray()};}};
