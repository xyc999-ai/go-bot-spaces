import {get,heightAt,riverX} from './terrain.js';

export function groundAt(x,z,foot){
  const xx=Math.round(x),zz=Math.round(z);let y=-20;
  // A support surface must already be below the feet. Looking a block above
  // them silently hoists the body onto walls before collision can stop it.
  for(let yy=Math.min(38,Math.floor(foot-.42));yy>=-12;yy--)if(get(xx,yy,zz)){y=yy+.5;break;}
  if(heightAt(x,z)<=2&&heightAt(x,z)>-20)y=Math.max(y,3.3);
  const c=Math.round(riverX(6)),bridge=4.85+Math.sin((x-c+6)/12*Math.PI)*.85;
  if(Math.abs(z-6)<1.65&&Math.abs(x-c)<6.5&&bridge<=foot+.08)y=Math.max(y,bridge);
  return y;
}
export function supportAt(x,z,foot){
  let ground=groundAt(x,z,foot);
  for(const dx of [-.24,.24])for(const dz of [-.24,.24])ground=Math.max(ground,groundAt(x+dx,z+dz,foot));
  return ground;
}
export function blocked(x,z,foot){
  const bottom=Math.floor(foot+.535),top=Math.floor(foot+1.85+.465);
  for(const dx of [-.24,.24])for(const dz of [-.24,.24])for(let y=bottom;y<=top;y++)if(get(Math.round(x+dx),y,Math.round(z+dz)))return true;
  return false;
}
