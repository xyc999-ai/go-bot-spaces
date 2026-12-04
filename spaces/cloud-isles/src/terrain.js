import * as THREE from 'three';

export const blocks = new Map();
export const heights = new Map();
export const key = (x,y,z) => `${x},${y},${z}`;
export const get = (x,y,z) => blocks.get(key(x,y,z));
export const put = (x,y,z,type) => blocks.set(key(x,y,z),type);
export const random = (x,z=0,y=0) => { const v=Math.sin(x*127.1+z*311.7+y*74.7+816)*43758.5453123; return v-Math.floor(v); };
export const riverX = z => 2.5+Math.sin(z*.12)*4;
export const riverWidth = z => 2.3+Math.exp(-(((z-12)/7)**2))*3;
export const heightAt = (x,z) => heights.get(`${Math.round(x)},${Math.round(z)}`) ?? -20;
export const palette = ['grass','side','dirt','stone','wood','log','leaves','sand','roof','brick','glow','snow','plaster','soil','ore','moss'];
const tileIndex=Object.fromEntries(palette.map((p,i)=>[p,i]));

export function generateTerrain() {
  for(let x=-28;x<=28;x++)for(let z=-27;z<=27;z++){
    const radial=(Math.abs(x)/28)**4+(Math.abs(z)/27)**4;
    if(radial>1+random(x,z)*.065)continue;
    const ridge=Math.max(0,17-Math.hypot((x+16)*.95,(z+15)*1.25))*1.05;
    const hill=Math.max(0,12-Math.hypot((x-17)*1.1,(z+17)*1.2));
    let h=Math.floor(4.4+ridge+hill+Math.sin(x*.22)*1.1+Math.cos(z*.25)*.7+random(x,z)*.7);
    const dist=Math.abs(x-riverX(z));
    if(dist<riverWidth(z))h=1;
    else if(dist<riverWidth(z)+1.3)h=3;
    else if(dist<riverWidth(z)+2.2)h=Math.min(h,4);
    if(x>=-16&&x<=-7&&z>=-1&&z<=8)h=6;
    if(x>=13&&x<=19&&z>=-11&&z<=-5)h=9;
    // A stepped, inverted rock shelf with a broad, blunt lower face. Every
    // layer is still made of editable voxels; the surface world is unchanged.
    const taper=Math.max(Math.abs((x+1.8)/30),Math.abs((z-.8)/28.8));
    const strata=Math.sin(x*.33+z*.17)*.55+Math.sin(z*.31-x*.13)*.45;
    const bottom=Math.max(-15,Math.floor(-27+27*Math.pow(taper,.92)+strata));
    heights.set(`${x},${z}`,h);
    for(let y=bottom;y<=h;y++){
      let type='stone';
      if(y===h)type=h>19?'snow':h>16?'stone':h<=3?'sand':'grass';
      else if(y>h-3)type='dirt';
      else if(random(x,z,y)>.984&&y<0)type='ore';
      else if(random(x,z,y)>.94&&y<2)type='moss';
      put(x,y,z,type);
    }
  }
  // A meandering footpath connects the cabin, bridge, and windmill.
  for(let x=-20;x<22;x++){
    const z=Math.round(5+Math.sin(x*.2)*2);
    for(let dz=-1;dz<=1;dz++){
      const y=heightAt(x,z+dz);
      if(y>3&&y<10)put(x,y,z+dz,'sand');
    }
  }
}

export function makeAtlas() {
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');
  const colors=['#809f45','#816244','#876342','#868780','#b58a51','#6c4c32','#4f783f','#d4c490','#a65f3c','#79817a','#ffda88','#e3e7d6','#e0d3a4','#67503a','#777e7b','#68795c'];
  palette.forEach((type,idx)=>{
    const tx=(idx%4)*16,tz=Math.floor(idx/4)*16,base=new THREE.Color(colors[idx]);
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const c=base.clone().multiplyScalar(.83+random(x+idx*39,y)*.3);
      ctx.fillStyle='#'+c.getHexString();ctx.fillRect(tx+x,tz+y,1,1);
    }
    if(type==='side'){
      for(let x=0;x<16;x++){ctx.fillStyle=x%3===0?'#759445':'#819e49';ctx.fillRect(tx+x,tz,1,3+Math.floor(random(x)*3));}
    }
    if(type==='wood'||type==='roof'){
      ctx.fillStyle=type==='wood'?'#89613b':'#804a34';
      for(let y=4;y<16;y+=5){ctx.fillRect(tx,tz+y,16,1);ctx.fillRect(tx+(y%2?5:11),tz+y-4,1,4);}
    }
    if(type==='log'){
      ctx.fillStyle='#513a29';for(let x=2;x<16;x+=4)ctx.fillRect(tx+x,tz,1,16);
    }
    if(type==='brick'){ctx.fillStyle='#5b635e';for(let y=3;y<16;y+=5){ctx.fillRect(tx,tz+y,16,1);ctx.fillRect(tx+(y%2?4:10),tz+y-4,1,4);}}
    if(type==='ore'){ctx.fillStyle='#71b9b0';[[2,3],[11,9],[6,13],[8,5]].forEach(([x,y])=>ctx.fillRect(tx+x,tz+y,2,2));}
    if(type==='glow'){ctx.fillStyle='#f6ac52';ctx.fillRect(tx,tz,16,1);ctx.fillRect(tx,tz,1,16);ctx.fillRect(tx+15,tz,1,16);ctx.fillRect(tx,tz+15,16,1);}
    if(type==='leaves'){ctx.fillStyle='#375d35';for(let i=0;i<12;i++)ctx.fillRect(tx+Math.floor(random(i,42)*15),tz+Math.floor(random(i,21)*15),2,2);}
  });
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=4;
  return texture;
}

const faces=[
  {n:[1,0,0],c:[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],s:.82},
  {n:[-1,0,0],c:[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],s:.76},
  {n:[0,1,0],c:[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],s:1},
  {n:[0,-1,0],c:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]],s:.54},
  {n:[0,0,1],c:[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],s:.94},
  {n:[0,0,-1],c:[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]],s:.72}
];
export function meshTerrain(material) {
  const pos=[],normal=[],uv=[],colors=[],indices=[];
  for(const [k,type] of blocks){
    const p=k.split(',').map(Number);
    for(let fi=0;fi<6;fi++){
      const f=faces[fi],n=f.n;
      if(get(p[0]+n[0],p[1]+n[1],p[2]+n[2]))continue;
      const tile=type==='grass'?(fi===2?0:fi===3?2:1):tileIndex[type];
      const tx=tile%4,ty=Math.floor(tile/4),idx=pos.length/3;
      const tex=[[0,0],[1,0],[1,1],[0,1]];
      const axis=[0,1,2].filter(i=>n[i]===0);
      for(let j=0;j<4;j++){
        const c=f.c[j],neighbor=p.map((v,i)=>v+n[i]);
        const a=[...neighbor],b=[...neighbor],d=[...neighbor];
        a[axis[0]]+=Math.sign(c[axis[0]]);b[axis[1]]+=Math.sign(c[axis[1]]);
        d[axis[0]]+=Math.sign(c[axis[0]]);d[axis[1]]+=Math.sign(c[axis[1]]);
        const ao=(get(...a)?1:0)+(get(...b)?1:0)+(get(...d)?1:0);
        const depthShade=1-Math.min(.16,Math.max(0,-p[1])*.008);
        const shade=f.s*(1-ao*.13)*(type==='leaves'?.89+random(...p)*.12:1)*depthShade;
        pos.push(p[0]+c[0],p[1]+c[1],p[2]+c[2]);normal.push(...n);colors.push(shade,shade,shade);
        uv.push((tx+(tex[j][0]*15.8+.1)/16)/4,1-(ty+((1-tex[j][1])*15.8+.1)/16)/4);
      }
      indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='editable-voxel-world';return mesh;
}
