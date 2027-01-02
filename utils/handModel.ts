import * as THREE from 'three';
import { Finger } from '../types';
import { bendFinger, digits, fingerColors, GUIDE_HEIGHT, HAND_ORIGIN, HAND_CAMERA_TOP, fingerTarget, KEYBOARD_WIDTH } from './fingerGuide';

// A unit is one key pitch. Looking at the backs of the hands, fingertips point up.
type Section = [number, number, number, number?, number?]; // y, half-width, depth, x, z
function loft(rows: Section[]) {
  const slices = 36;
  const xyz: number[] = [], faces: number[] = [];
  rows.forEach(([y, w, d, x=0, z=0], row) => {
    for (let i=0; i<slices; ++i) {
      const a = 2 * Math.PI * i / slices;
      xyz.push(x + w * Math.cos(a), y, z + d * Math.sin(a));
      if (row) {
        const k = row*slices+i, next = row*slices+(i+1)%slices;
        faces.push(k-slices,k,next,next,next-slices,k-slices);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

export interface Pose { active: Finger | null; pressed: Finger[]; still: boolean; targetKey?:string }

export function buildHands(canvas: HTMLCanvasElement, full:boolean) {
  const gl = canvas.getContext('webgl2', {alpha:true,antialias:true,premultipliedAlpha:true});
  if (!gl) throw new Error('WebGL 2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context:gl, antialias:true, alpha:true });
  const scene = new THREE.Scene();
  const top=full?HAND_CAMERA_TOP:.18;
  const leftEdge=full?-HAND_ORIGIN:-5;
  const width=full?KEYBOARD_WIDTH:10, height=full?GUIDE_HEIGHT:5.23;
  const camera = new THREE.OrthographicCamera(leftEdge,leftEdge+width,top,top-height,.1,40);
  camera.position.z = 12;
  scene.add(new THREE.HemisphereLight(0xfff9f2,0xffd6be,1.62));
  const sunlight = new THREE.DirectionalLight(0xfff4e7,2.05);
  sunlight.position.set(-4,8,7);
  const rim = new THREE.DirectionalLight(0xe0f4ff,2.25);
  rim.position.set(4,3,-2);
  scene.add(sunlight,rim);
  if (full) {
    const fill = new THREE.DirectionalLight(0xffe3d3,.85);
    fill.position.set(1,-6,2);
    scene.add(fill);
  }

  const skin = new THREE.MeshStandardMaterial({color:0xffb485,roughness:.61});
  const nail = new THREE.MeshStandardMaterial({color:0xffd2bb,roughness:.31});
  const cuff = new THREE.MeshStandardMaterial({color:0x1752da,roughness:.48});
  const stripe = new THREE.MeshStandardMaterial({color:0xf5fcff});
  const ball = new THREE.SphereGeometry(1,28,18);
  const mesh = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const m = new THREE.Mesh(geometry,material);
    parent.add(m);
    return m;
  };

  const palm = loft([
    [-4.88,.01,.01],[-4.76,.87,.45],[-4.32,.97,.5],[-4.1,1.13,.54],
    [-3.82,1.37,.61],[-3.48,1.52,.67],[-3.04,1.62,.7],[-2.64,1.64,.69],
    [-2.37,1.59,.62],[-2.17,1.45,.52],[-2.02,1.23,.4],[-1.92,.94,.26],[-1.86,.01,.01]
  ]);
  const sleeve = loft([[-7.3,1.17,.6],[-4.65,1.16,.64],[-4.48,1.21,.65],[-4.28,1.21,.65],
    [-4.21,1.15,.62],[-4.18,1.04,.54],[-4.17,.01,.01]]);
  const band = loft([[-4.59,1.186,.66],[-4.53,1.214,.68],[-4.47,1.224,.68]]);
  const rigs: Array<(pose: Pose, target: ReturnType<typeof fingerTarget>, factor: number, time:number) => boolean> = [];

  // Four articulated fingers for each full keyboard. Each bone has immutable
  // geometry, with rounded ends overlapping at the two moving joints.
  function articulated(hand:THREE.Group, id:Finger, d:typeof digits[number]) {
    const joint = new THREE.Group();
    joint.position.set(d.x,-d.y,.28);
    hand.add(joint);
    const color = fingerColors[id];
    const accent = new THREE.MeshBasicMaterial({color});
    const ring = new THREE.MeshStandardMaterial({color,emissive:color,roughness:.34});
    const bones = d.bones.map((length, i) => {
      const r = d.radius * [1.03,.97,.9][i];
      const sections:Section[] = [
        [-r,.001,.001],[-r*.86,r*.5,r*.5],[-r*.55,r*.85,r*.85],
        [0,r,r],[length*.42,r*.97,r*.97],[length,r*.97,r*.97],
        [length+r*.52,r*.82,r*.82],[length+r*.84,r*.49,r*.49],[length+r*.96,.001,.001]
      ];
      return mesh(joint,loft(sections),skin);
    });
    // Soften the lighting seam where the knuckle emerges from the palm.
    // Only shading normals change here. Bone positions and radii stay fixed.
    const base = bones[0].geometry;
    const normals = base.getAttribute('normal');
    const original = normals.clone();
    const blend = Array.from({length:normals.count},(_,i)=>
      1-THREE.MathUtils.smoothstep(base.getAttribute('position').getY(i),0,d.bones[0]*.85));
    const normal = new THREE.Vector3(), up = new THREE.Vector3();
    const r = d.radius;
    const bandMesh = mesh(bones[1],loft([[-.11,r*.95,r*.95],[-.085,r*1.05,r*1.05],
      [.085,r*1.05,r*1.05],[.11,r*.95,r*.95]]),ring);
    bandMesh.position.y=d.bones[1]*.48;
    const tip=mesh(bones[2],ball,nail);
    tip.position.set(0,d.bones[2]-.065,r*.86);
    tip.scale.set(r*.57,r*.64,.055);
    tip.rotation.x=-.12;
    const dots=Array.from({length:5},()=>mesh(joint,ball,accent));
    for (const dot of dots) { dot.scale.setScalar(.072); dot.visible=false; }
    const halo=mesh(joint,new THREE.TorusGeometry(.435,.052,10,40),accent);

    let x:number=d.restX, y:number=d.restY, fromX=x, fromY=y, toX=x, toY=y;
    let start=0, duration=0, wasActive=true;
    rigs.push((pose,target,_,time)=>{
      const active=pose.active===id && target?.finger===id;
      const goalX=active?target.x:d.restX;
      const goalY=active?target.y:d.restY;
      if (goalX!==toX || goalY!==toY) {
        fromX=x; fromY=y; toX=goalX; toY=goalY;
        start=time;
        duration=110+Math.min(65,Math.hypot(toX-x,toY-y)*30);
      }
      if(pose.still) duration=0;
      if(!active && !wasActive && x===toX && y===toY && !duration) return false;
      wasActive=active;
      const t=duration ? Math.min(1,(time-start)/duration) : 1;
      const eased=t*t*(3-2*t);
      x=fromX+(toX-fromX)*eased;
      y=fromY+(toY-fromY)*eased;
      const lift=.32*Math.sin(t*Math.PI);
      const shape=bendFinger(d,x,y,lift);
      joint.rotation.z=-shape.turn;
      let along=0, height=0;
      bones.forEach((bone,i)=>{
        bone.position.set(0,along,height);
        bone.rotation.x=shape.angles[i];
        along+=d.bones[i]*Math.cos(shape.angles[i]);
        height+=d.bones[i]*Math.sin(shape.angles[i]);
      });
      up.set(0,Math.sin(shape.angles[0]),Math.cos(shape.angles[0]));
      for(let i=0;i<blend.length;i++){
        if (!blend[i]) continue;
        normal.fromBufferAttribute(original,i).lerp(up,.8*blend[i]).normalize();
        normals.setXYZ(i,normal.x,normal.y,normal.z);
      }
      normals.needsUpdate=true;
      ring.emissiveIntensity=active ? .44 : .035;
      // Keep the marker on the requested key even beyond comfortable reach.
      const a=Math.sin(shape.turn), b=Math.cos(shape.turn);
      const dx=goalX-d.x, dy=d.y-goalY;
      halo.position.set(dx*b-dy*a,dx*a+dy*b,2.6);
      halo.visible=active;
      dots.forEach((dot,i)=>{
        dot.visible=active && t>.85 && i<shape.dots.length;
        if(dot.visible) dot.position.set(0,shape.dots[i],2.55);
      });
      if(t===1){
        x=toX; y=toY; duration=0;
      }
      return t<1;
    });
  }

  function digit(hand:THREE.Group, id:Finger, x:number, y:number, tx:number, ty:number, radius:number) {
    const thumb = id === Finger.Thumb;
    const joint = new THREE.Group();
    const startZ = thumb ? -.06 : .075;
    joint.position.set(x,y,startZ);
    const angle = -Math.atan2(tx-x,ty-y);
    joint.rotation.order='ZXY';
    joint.rotation.z=angle;
    hand.add(joint);
    const len = Math.hypot(tx-x,ty-y);
    // Arched proximal segment, rounded knuckle and a slightly bent distal segment.
    const profile:Section[] = [
      [-.32,0,0,0,-.04],[0,1.14,1.03,0,.045],[.2,1.07,1.04,0,.122],
      [.39,1,1,0,.19],[.52,1.01,1.01,0,.2],[.68,.93,.92,0,.15],
      [.8,.92,.93,0,.085],[.9,.85,.84,0,.03],[.96,.64,.65,0,-.006],
      [.99,.36,.36,0,-.02],[1,.01,.01,0,-.022]
    ];
    const digitShape = loft(profile.map(([t,w,d,ox,z]) => [t*len,w*radius,d*radius,ox,z]));
    // Blend lighting at the base into the rounded back of the hand.
    const positions = digitShape.getAttribute('position');
    const normals = digitShape.getAttribute('normal');
    const normal = new THREE.Vector3();
    const palmNormal = new THREE.Vector3();
    for (let i=0; i<positions.count; i++) {
      const along = positions.getY(i)/len;
      if (along >= .46 || positions.getZ(i) < 0) continue;
      const across = x + positions.getX(i) - Math.sin(angle)*positions.getY(i);
      palmNormal.set((across - 2.97)*.32,thumb ? -.08 : .22,1).normalize();
      palmNormal.applyAxisAngle(new THREE.Vector3(0,0,1),-angle);
      normal.fromBufferAttribute(normals,i)
        .lerp(palmNormal,1-THREE.MathUtils.smoothstep(along,0,.46)).normalize();
      normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    mesh(joint,digitShape,skin);
    const tip=mesh(joint,ball,nail);
    tip.position.set(0,len*.862,radius*.88+.044);
    tip.rotation.x=-.25;
    tip.scale.set(radius*.57,radius*.64,.052);
    const color = fingerColors[id];
    const ring = new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.04,roughness:.29});
    const bandMesh = mesh(joint,loft([[-.115,.93,.93],[-.095,1.04,1.04],[-.066,1.075,1.075],
      [.066,1.075,1.075],[.095,1.04,1.04],[.115,.93,.93]].map(([v,w,d]) => [v,w*radius,d*radius])),ring);
    bandMesh.position.set(0,len*.671,.15);
    bandMesh.rotation.x=-.205;
    const halo=mesh(joint,new THREE.TorusGeometry(radius*1.32,.056,10,40),new THREE.MeshBasicMaterial({color}));
    halo.position.set(0,len-radius*.7,.55);
    halo.visible=false;
    let tap=0, lift=0;
    rigs.push((pose, _, factor) => {
      const highlighted = pose.active===id || (!full && pose.pressed.includes(id));
      const tapping = !thumb && pose.pressed.includes(id);
      const nextTap = tapping && !pose.still ? 1 : 0;
      const nextLift = highlighted && !tapping && !pose.still ? 1 : 0;
      tap += (nextTap-tap)*factor;
      lift += (nextLift-lift)*factor;
      joint.position.y = full ? y : y + .07*lift + .14*tap;
      joint.position.z = startZ + .12*lift - .08*tap;
      joint.rotation.x = full ? 0 : .16*lift - .28*tap;
      ring.emissiveIntensity = highlighted ? .48 : .035;
      halo.visible = highlighted;
      return Math.abs(tap-nextTap)+Math.abs(lift-nextLift)>.002;
    });
  }

  for (const left of [false,true]) {
    const hand = new THREE.Group();
    hand.scale.x=left?-1:1;
    scene.add(hand);
    mesh(hand,palm,skin).position.x=2.97;
    mesh(hand,sleeve,cuff).position.x=2.97;
    mesh(hand,band,stripe).position.x=2.97;
    const ids=left
      ? [Finger.LeftIndex,Finger.LeftMiddle,Finger.LeftRing,Finger.LeftPinky]
      : [Finger.RightIndex,Finger.RightMiddle,Finger.RightRing,Finger.RightPinky];
    digits.forEach((d,i)=>{
      if(full) articulated(hand,ids[i],d);
      else digit(hand,ids[i],d.x,-d.y,d.restX,[-.19,-.045,-.21,-.30][i],d.radius);
    });
    digit(hand,Finger.Thumb,1.97,-3.55,.34,-1.65,.44);
  }

  let pose:Pose = {active:null,pressed:[],still:true};
  let frame=0, prev=0;
  // Resting hands need no render loop. Repaint only while a joint is moving.
  function paint(time:number) {
    frame=0;
    const factor=pose.still ? 1 : 1-Math.exp(-Math.min(40,time-prev)/36);
    prev=time;
    let moving=false;
    const target = fingerTarget(pose.targetKey);
    for (const update of rigs) {
      if (update(pose, target, factor, time)) moving = true;
    }
    renderer.render(scene,camera);
    if (moving) frame=requestAnimationFrame(paint);
  }
  function invalidate() {
    if (!frame) frame=requestAnimationFrame(paint);
  }
  const resize = new ResizeObserver(() => {
    const pixels=Math.round(canvas.clientWidth*Math.min(2,window.devicePixelRatio));
    if (pixels>0 && pixels!==canvas.width) renderer.setSize(pixels,Math.round(pixels*height/width),false);
    invalidate();
  });
  resize.observe(canvas);
  return {
    update(next:Pose) { pose=next; invalidate(); },
    dispose() {
      resize.disconnect();
      cancelAnimationFrame(frame);
      const resources = new Set<THREE.Material|THREE.BufferGeometry>();
      scene.traverse(obj=>{
        if(obj instanceof THREE.Mesh) {resources.add(obj.geometry);resources.add(obj.material);}
      });
      resources.forEach(obj=>obj.dispose());
      renderer.dispose();
    }
  };
}
