import * as THREE from 'three';
import {heights,heightAt,riverX,random} from './terrain.js';

export function makeWater(scene){
  const uniform={time:{value:0},night:{value:0},warmth:{value:0}};
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uniform,side:THREE.DoubleSide,
    vertexShader:`varying vec3 vWorld;varying vec2 vUv;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`uniform float time;uniform float night;uniform float warmth;varying vec3 vWorld;varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){vec2 p=vWorld.xz;vec2 pixel=floor(p*5.0)/5.0;
      float wave=sin(pixel.x*2.5+pixel.y*1.3-time*1.5)*sin(pixel.y*3.1-time*.9);
      float bands=sin(pixel.y*4.0+sin(pixel.x*3.0)+time*1.5);
      vec3 deep=mix(vec3(.12,.45,.43),vec3(.035,.13,.20),night);
      vec3 light=mix(vec3(.40,.76,.66),vec3(.10,.31,.38),night);
      vec3 color=mix(deep,light,.42+wave*.16);
      vec3 view=normalize(cameraPosition-vWorld);float fresnel=pow(1.-max(view.y,0.),3.);
      color=mix(color,mix(vec3(.70,.85,.75),vec3(.23,.35,.48),night),fresnel*.55);
      float glint=step(.965,hash(floor(pixel*2.0)))*smoothstep(.72,.99,bands);
      color+=glint*mix(vec3(.65,.65,.36),vec3(.18,.26,.28),night);
      color=mix(color,color*vec3(1.2,.87,.68),warmth*.5);
      float foam=1.-smoothstep(.015,.065,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
      gl_FragColor=vec4(color+foam*.025,.88);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const p=[],u=[],idx=[];
  for(const [k,h]of heights){if(h>2)continue;const[x,z]=k.split(',').map(Number),n=p.length/3;
    p.push(x-.5,3.28,z+.5,x+.5,3.28,z+.5,x+.5,3.28,z-.5,x-.5,3.28,z-.5);u.push(0,0,1,0,1,1,0,1);idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));geo.setIndex(idx);
  const water=new THREE.Mesh(geo,material);water.renderOrder=2;scene.add(water);
  const fallMat=new THREE.ShaderMaterial({uniforms:uniform,transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;uniform float night;varying vec2 vUv;void main(){float stripe=sin(floor(vUv.x*35.)*13.7);float flow=fract(vUv.y*5.+time*.9+stripe);float foam=step(.79,flow);vec3 c=mix(vec3(.39,.77,.71),vec3(.80,.93,.83),foam*.6+stripe*.15);c=mix(c,c*vec3(.25,.4,.57),night);float fade=smoothstep(0.,.15,vUv.y);gl_FragColor=vec4(c,.7*fade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const fall=new THREE.Mesh(new THREE.PlaneGeometry(4.7,17),fallMat);fall.position.set(riverX(26.5),-5.1,27.54);scene.add(fall);
  const strips=[];
  for(let i=0;i<28;i++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(.13,.7,.13),new THREE.MeshBasicMaterial({color:'#d3f3dc',transparent:true,opacity:.5,depthWrite:false}));scene.add(m);strips.push({mesh:m,phase:random(i,22),x:riverX(26)+(random(i,7)-.5)*4.4});
  }
  return {uniform,update(t){uniform.time.value=t;for(const s of strips){const a=(s.phase+t*.28)%1;s.mesh.position.set(s.x,-12+a*15,27.7+Math.sin(s.phase*20)*.3);s.mesh.material.opacity=.45*(1-a);}}};
}
