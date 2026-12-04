import React, {Suspense,useEffect,useRef,useState} from 'react';
import {Canvas,useFrame,extend} from '@react-three/fiber';
import * as THREE from 'three/webgpu';
import day from './scene/index';
import {SettingsProvider,SettingsStore} from './engine/settings';
import {QualityProvider,scenePhase} from './engine/quality';
import {Post} from './engine/Post';
import {DEFAULT_LOOK} from './engine/types';
import {usePromptDone} from './engine/prompt';
import {sound,useSoundOn} from './engine/sound';
import './style.css';
extend(THREE as any);
const look={...DEFAULT_LOOK,...day.look};
class Boundary extends React.Component<any,any>{state={error:null};static getDerivedStateFromError(error:any){return {error};}render(){return this.state.error?<div className="fault" style={{zIndex:38}}><h2>场景未能启动</h2><p>请使用支持 WebGL 2 的浏览器打开，或重新载入场景。</p><button onClick={()=>this.props.retry()}>重试</button><details><summary>错误详情</summary>{String(this.state.error)}</details></div>:this.props.children;}}
function World({ready}:{ready:()=>void}){const once=useRef(false);useFrame(()=>{if(!once.current){once.current=true;ready();}});const Scene=day.Scene;return <><Scene/><Post look={look} quality="low" hasHaze={false} {...day.passes} phase={scenePhase} toneMapping={THREE.ACESFilmicToneMapping}/></>;}
export default function App(){
 const [store]=useState(()=>new SettingsStore(day.settings!));
 const [panel,setPanel]=useState(false),[help,setHelp]=useState(false),[ready,setReady]=useState(false),[key,setKey]=useState(0);
 const [room,setRoom]=useState('hall'),[edge,setEdge]=useState('ember');
 const done=usePromptDone();const on=useSoundOn(); const Overlay=day.Overlay!;
 useEffect(()=>{scenePhase.current='live';return ()=>{sound.setMuted(true);};},[]);
 const choice=(k:string,v:string)=>{store.set(k,v);k==='room'?setRoom(v):setEdge(v);};
 return <SettingsProvider value={store}><main className="portal-app cv-hud">
 <Boundary key={key} retry={()=>{setKey(key+1);setReady(false);}}><div className="cv-canvas"><Canvas shadows dpr={[1,1.25]} camera={{position:[0,1.62,6.5],fov:70,near:.03,far:300}} gl={async (props:any)=>{const renderer=new THREE.WebGPURenderer({...props,antialias:false,forceWebGL:true});renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;await renderer.init();return renderer as any;}}><QualityProvider value={{tier:'low',isWebGPU:false}}><Suspense fallback={null}><World ready={()=>setReady(true)}/></Suspense></QualityProvider></Canvas></div></Boundary>
 <header className="top"><div className="brand"><span>SPACE / 传送门</span><h1>Portal</h1></div><nav aria-label="场景控制"><button aria-label={on?'关闭声音':'打开声音'} onClick={()=>sound.toggle()}>{on?'♫':'♪'}</button><button aria-label="操作说明" onClick={()=>setHelp(!help)}>?</button><button aria-label="场景设置" aria-expanded={panel} onClick={()=>setPanel(!panel)}>⋯</button></nav></header>
 {!ready&&<div className="loading" role="status"><span className="spinner"/><h2>Opening a portal</h2><p>正在构建房间与光影…</p></div>}
 {ready&&<Overlay/>}
 {ready&&!done&&!help&&<section className="prompt"><h2>Throw down two portals to start</h2><p className="desktop-note">按 Q 召唤传送门，瞄准墙面后点击投掷<br/>再次按 Q 召唤另一扇门</p><p className="phone-note">点「Portal」召唤 · 拖动屏幕瞄准 · 点「Throw」投掷<br/>再次召唤另一扇门，即可穿越</p></section>}
 {panel&&<aside className="settings"><div className="panel-heading"><h2>Portal</h2><button aria-label="关闭设置" onClick={()=>setPanel(false)}>×</button></div><label>Room · 房间<select value={room} onChange={e=>choice('room',e.target.value)}>{(day.settings!.room as any).options.map((o:any)=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label><label>Edge · 边缘<select value={edge} onChange={e=>choice('edge',e.target.value)}>{(day.settings!.edge as any).options.map((o:any)=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label><button className="wide" onClick={()=>{store.trigger('new');setPanel(false);}}>New portal · 召唤</button><button className="wide" onClick={()=>{store.trigger('clear');setPanel(false);}}>Close them all · 清空</button><p>保留原作四间房间与五种边缘效果。</p></aside>}
 {help&&<aside className="help settings"><div className="panel-heading"><h2>How to play</h2><button aria-label="关闭说明" onClick={()=>setHelp(false)}>×</button></div><p>召唤两扇门，分别投向墙面、地板或天花板。走进一扇门，就会从另一扇门出来，速度和方向随之转换。</p><p><b>手机</b><br/>左侧摇杆移动，右侧空白区域拖动视角。Portal 召唤，Throw 投掷，Jump 跳跃；− / + 调整大小，Peel 收回，Shut 关闭。</p><p><b>电脑</b><br/>WASD 移动 · 拖动观察 · 空格跳跃<br/>Q 召唤 · 点击投掷 · 右键放开<br/>滚轮 / ↑↓ 调整 · E 收回 · X 关闭 · C 清空</p><small>原作 acher249 / Codevember 2026 · MIT<br/>房间扫描贴图：Poly Haven / ambientCG，CC0。原站专用录音不包含在本移植中，使用开源合成音效。</small></aside>}
 <footer><span className="desktop-note">Drag to look · WASD to walk · Q new portal · click to throw</span><span className="phone-note">左摇杆移动 · 拖动观察 · Portal 召唤</span><span>29 / 30</span></footer>
 </main></SettingsProvider>;
}
