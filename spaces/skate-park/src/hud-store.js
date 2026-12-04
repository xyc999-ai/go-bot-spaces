import { u as e } from "./engine/react-runtime.js";
import {
  Wr as ThreeQuaternion,
  no as ThreeVector3,
} from "./engine/three-core.js";
var r = e({
    hud: () => i,
  }),
  i = new (class {
    riderPosition = new ThreeVector3();
    riderQuaternion = new ThreeQuaternion();
    rider = null;
    sim = null;
    data = {
      speed: 0,
      grounded: !1,
      airborne: !1,
      casper: !1,
      grinding: !1,
      launching: !1,
      launchWay: new ThreeVector3(0, 0, -1),
      launchLeft: 1 / 0,
      landIn: 1 / 0,
      switch: !1,
    };
    publish(e) {
      ((this.sim = e), e.hud(this.data));
    }
  })();
export { r as n, i as t };
