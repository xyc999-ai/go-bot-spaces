import React from "react";
import water from "./assets/water.png";
import read from "./assets/read.png";
import move from "./assets/move.png";
import mind from "./assets/mind.png";
import sleep from "./assets/sleep.png";
import walk from "./assets/walk.png";
const artwork = {
  Droplets: water,
  BookOpen: read,
  Dumbbell: move,
  Sun: mind,
  Moon: sleep,
  Footprints: walk,
};
export function HabitArtwork({ icon, className = "" }) {
  return (
    <span className={"habit-artwork " + className} aria-hidden="true">
      <img src={artwork[icon] || mind} alt="" draggable="false" />
    </span>
  );
}
