export const landmarks=[
  {id:'cabin',name:'林间小屋',tag:'一缕炊烟',hint:'沿小径向北，走上木台阶，看看窗里的暖光。',x:-10,z:10,radius:3.1,minY:5},
  {id:'bridge',name:'跨溪木桥',tag:'流水之间',hint:'顺着溪水寻找木桥，穿过岛屿的两岸。',x:5,z:6,radius:3.3,minY:4.2},
  {id:'mill',name:'麦田风车',tag:'听见风的方向',hint:'越过木桥，向东北的麦田和风车走去。',x:14,z:-4,radius:4,minY:5},
  {id:'falls',name:'云边瀑布',tag:'世界的边缘',hint:'沿溪流往南走，在东岸看水流入云海。',x:10,z:23,radius:4.2,minY:3},
  {id:'summit',name:'云杉山顶',tag:'离天空近一点',hint:'绕过小屋，向西北山坡攀登。跳跃能帮你越过石阶。',x:-16,z:-15,radius:4,minY:17},
];
export function reachedLandmarks(position,found){
  return landmarks.filter(p=>!found.has(p.id)&&Math.hypot(position.x-p.x,position.z-p.z)<p.radius&&position.y>=p.minY);
}
export function nearestLandmark(position,found,selected){
  const chosen=landmarks.find(p=>p.id===selected&&!found.has(p.id));
  if(chosen)return chosen;
  return landmarks.filter(p=>!found.has(p.id)).sort((a,b)=>Math.hypot(position.x-a.x,position.z-a.z)-Math.hypot(position.x-b.x,position.z-b.z))[0]||null;
}
