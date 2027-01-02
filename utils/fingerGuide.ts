import { Finger } from '../types';
import { KEYBOARD_ROWS, FINGER_NAMES_VI } from '../constants';

export const HOME_KEYS = ['A','S','D','F','J','K','L',';'] as const;
export const KEYBOARD_WIDTH = 15;
export const HAND_ORIGIN = KEYBOARD_ROWS[2][0].width! + 5;
export const HAND_TOP = 2.12;
export const GUIDE_HEIGHT = 7.4;

// Coordinates use one key pitch. Both hands share a fixed origin and mirror X.
export const HAND_CAMERA_TOP = HAND_TOP + .18;
const targets = new Map<string, {finger: Finger; x: number; y: number}>();
KEYBOARD_ROWS.forEach((row, index) => {
  let offset = (KEYBOARD_WIDTH - row.reduce((sum, k) => sum + (k.width || 1), 0)) / 2;
  for (const key of row) {
    const width = key.width || 1;
    const side = key.finger.startsWith('L') ? -1 : 1;
    const point = {
      finger: key.finger,
      x: (offset + width / 2 - HAND_ORIGIN) * side,
      y: index + .61 - HAND_CAMERA_TOP
    };
    for (const name of [key.char, key.shiftChar, key.code]) {
      if (name && !targets.has(name.toLowerCase())) targets.set(name.toLowerCase(), point);
    }
    offset += width;
  }
});
export function fingerTarget(key = '') {
  return targets.get(key === '\n' ? 'enter' : key === ' ' ? 'space' : key.toLowerCase());
}
// Knuckle and resting pad coordinates are in key pitches, measured downwards.
// Bone lengths never depend on the requested key. Both renderers use this pose.
export const digits = [
  {x:1.91, y:2.52, restX:1.5, restY:.45, radius:.401, bones:[1.32,1.01,.72]},
  {x:2.68, y:2.42, restX:2.5, restY:.35, radius:.409, bones:[1.37,1.07,.76]},
  {x:3.45, y:2.49, restX:3.5, restY:.48, radius:.382, bones:[1.30,1.00,.72]},
  {x:4.14, y:2.55, restX:4.5, restY:.55, radius:.345, bones:[1.22,.94,.67]}
] as const;

export function bendFinger(d: typeof digits[number], x:number, y:number, lift=0) {
  const [a,b,c] = d.bones;
  const dx=x-d.x, dy=d.y-y;
  const distance=Math.hypot(dx,dy);
  const turn=Math.atan2(dx,dy);
  const dz=lift-.18;
  const length=a+b+c;
  const reach=Math.min(distance, Math.sqrt((length-.025)**2-dz**2));
  const chord=Math.hypot(reach,dz);
  const acos=(n:number)=>Math.acos(Math.max(-1,Math.min(1,n)));
  // Couple the last joint to the curl, then solve the triangle formed by
  // the first bone, the two distal bones together and the pad-to-base line.
  const curl=.87*acos(chord/length);
  const distal=Math.sqrt(b*b+c*c+2*b*c*Math.cos(curl));
  const axis=Math.atan2(dz,reach);
  const first=axis+acos((a*a+chord*chord-distal*distal)/(2*a*chord));
  const second=axis-acos((distal*distal+chord*chord-a*a)/(2*distal*chord))
    +Math.atan2(c*Math.sin(curl),b+c*Math.cos(curl));
  const angles=[first,second,second-curl];
  const gap=distance-reach;
  const count=gap>.85 ? Math.min(5,Math.ceil((gap-.82)/.29)) : 0;
  const dots=Array.from({length:count},(_,i)=>reach+.36+(gap-.79)*(i+1)/(count+1));
  return {turn,angles,reach,distance,dots};
}

export const fingerColors: Record<Finger,string> = {
  LP:'#ff629c', RP:'#ff629c', LR:'#ffbf26', RR:'#ffbf26',
  LM:'#24d994', RM:'#24d994', LI:'#12c8fa', RI:'#12c8fa', T:'#a16bff'
};
export function fingerOf(char?: string | null): Finger | null {
  return fingerTarget(char ?? '')?.finger ?? null;
}
export function fingerName(finger: Finger) {
  if (finger === Finger.Thumb) return 'Ngón cái';
  return FINGER_NAMES_VI[finger].replace(/^Ngón (.+)/, (_, name) => 'Ngón ' + name.toLowerCase()) +
    (finger.startsWith('L') ? ' trái' : ' phải');
}
export function keyName(key: string) {
  if (key === ' ' || key === 'Space') return 'Cách';
  if (key === '\n') return 'Enter';
  if (key.startsWith('Shift')) return 'Shift';
  return key.length === 1 ? key.toUpperCase() : key;
}
