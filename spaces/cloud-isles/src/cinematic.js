import * as THREE from 'three';

const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
// A continuous arrival: establish the island, follow its creek, find the
// traveller, then hand over at exactly the playable camera's pose.
export function createArrival(start,target,end,endTarget,startFov,endFov){
  const homeDistance=endTarget.distanceTo(new THREE.Vector3(-8,4.8,18));
  const finalLift=homeDistance<9
    ?new THREE.Vector3(3,14,28)
    :end.clone().add(new THREE.Vector3(7,14,12));
  const approach=end.clone().add(new THREE.Vector3(2.6,2.4,3.2));
  const path=new THREE.CatmullRomCurve3([
    start.clone(),start.clone().lerp(new THREE.Vector3(57,42,65),.38),
    new THREE.Vector3(43,32,47),new THREE.Vector3(24,23,34),
    finalLift,approach,end.clone(),
  ],false,'centripetal');
  const sight=new THREE.CatmullRomCurve3([
    target.clone(),target.clone().lerp(new THREE.Vector3(0,7,1),.4),
    new THREE.Vector3(1,6,5),new THREE.Vector3(-3,7,10),
    endTarget.clone().add(new THREE.Vector3(0,.6,-1.2)),
    endTarget.clone(),endTarget.clone(),
  ],false,'centripetal');
  const duration=10.8;
  return {duration,sample(seconds,finalFov=endFov){
    const t=THREE.MathUtils.clamp(seconds/duration,0,1);
    // The first beat holds the panorama. Both ends have zero velocity and
    // zero acceleration, so the final controller handover has no bump.
    const travel=smooth((t-.075)/.925);
    const fov=startFov+(finalFov-startFov)*smooth((t-.5)/.5);
    return {
      t,position:path.getPointAt(travel),target:sight.getPointAt(travel),fov,
      lensShift:1-smooth(t/.25),
    };
  }};
}
