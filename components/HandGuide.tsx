import React,{useState,useEffect,useRef,useLayoutEffect} from 'react';
import {KEYBOARD_ROWS} from '../constants';
import {Finger} from '../types';
import {buildHands} from '../utils/handModel';
import {bendFinger,digits,HOME_KEYS, HAND_ORIGIN,HAND_CAMERA_TOP,fingerTarget,fingerColors,fingerName,fingerOf,keyName} from '../utils/fingerGuide';
import StarBurst from './StarBurst';
import './hands.css';

type GuideProps={target:string;pressed?:string|null;paused:boolean;full?:boolean};
function Hands({target,pressed,paused,full=false}:GuideProps){
 const canvas=useRef<HTMLCanvasElement>(null);
 const scene=useRef<ReturnType<typeof buildHands>|null>(null);
 const [flat,setFlat]=useState(false);
 const active=fingerOf(target), down=fingerOf(pressed);
 const point=full?fingerTarget(target):null;
 useLayoutEffect(()=>{
   if(flat||!canvas.current)return;
   const c=canvas.current;
   const fallback=()=>setFlat(true);
   c.addEventListener('webglcontextlost',fallback);
   try{scene.current=buildHands(c,full)}catch{fallback()}
   return ()=>{c.removeEventListener('webglcontextlost',fallback);scene.current?.dispose();scene.current=null};
 },[full,flat]);
 useLayoutEffect(()=>scene.current?.update({active,pressed:down?[down]:[],still:paused,targetKey:target}),[active,down,paused,target]);
 if(!flat)return <canvas ref={canvas} className="sv-hands" data-finger={active} aria-hidden/>;
 return <svg className="sv-hands" data-finger={active} viewBox={full?'0 0 150 74':'0 0 100 52.3'} aria-hidden>
   <defs><linearGradient id="skin" x2="0" y2="1"><stop stopColor="#ffc398"/><stop offset="1" stopColor="#df8559"/></linearGradient></defs>
   {[true,false].map(left=>{
    return <g key={String(left)} transform={'translate('+10*(full?HAND_ORIGIN:5)+' '+10*(full?HAND_CAMERA_TOP:0)+') scale('+(left?-1:1)+' 1)'}>
      <rect x="13" y="18" width="35" height="31" rx="13" fill="url(#skin)"/>
      <rect x="18" y="45" width="26" height="12" rx="2" fill="#3556bc"/>
       {[0,1,2,3,4].sort((a,b)=>{
       const isActive=(i:number)=>i!==4 && active===fingerOf(HOME_KEYS[left?3-i:4+i]);
       return Number(isActive(a))-Number(isActive(b));
      }).map(i=>{
       const f=i===4?Finger.Thumb:fingerOf(HOME_KEYS[left?3-i:4+i])!;
       const reach=point?.finger===f && i!==4 ? point : null;
       if(full && i!==4){
         const d=digits[i];
         const x=reach?.x??d.restX, y=reach?.y??d.restY;
         const shape=bendFinger(d,x,y);
         const joints=[0];
         d.bones.forEach((len,n)=>joints.push(joints[n]+len*Math.cos(shape.angles[n])));
         const color=fingerColors[f];
         return <g key={i} data-digit={f} transform={'translate('+x*10+' '+y*10+') rotate('+shape.turn*180/Math.PI+')'}>
           <g transform={'translate(0 '+shape.distance*10+')'}>
             {d.bones.map((_,n)=><line key={n} y1={-10*joints[n]} y2={-10*joints[n+1]}
               stroke={['#ec986c','#fca979','#ffbf8f'][n]} strokeLinecap="round" strokeWidth={d.radius*(20-n)}/>)}
             <ellipse cy={-10*shape.reach} rx="2.1" ry="1.65" fill="#ffe1c7"/>
             <rect x="-4" y={-5*(joints[1]+joints[2])-1} width="8" height="2" rx="1" fill={color}/>
             {reach&&shape.dots.map((v,n)=><circle key={n} cy={-10*v} r=".72" fill={color}/>)}
           </g>
           {reach&&<circle r="4.35" stroke={color} strokeWidth="1.04" fill="none"/>}
         </g>
       }
       const x=[15,25,35,45,6][i];
       const y=[7,5,6,9,23][i];
       const dx=[19.1,26.8,34.5,41.4,19.7][i]-x;
       const dy=[25.2,24.2,24.9,26.5,35.5][i]-y;
       const rotation=-Math.atan2(dx,dy)*180/Math.PI;
       return <g key={i} data-digit={f} transform={'translate('+x+' '+y+') rotate('+rotation+')'}>
        <rect x="-4" y="-4" width="8" height={Math.hypot(dx,dy)+8} rx="4" fill="#ffb17e"/>
        <rect x="-2.5" y="-3" width="5" height="5" rx="2" fill="#ffd3ae"/>
        <rect x="-4.3" y="3" width="8.6" height="2" rx="1" fill={fingerColors[f]}/>
        {(active===f||(!full&&down===f))&&<circle r="4.7" stroke={fingerColors[f]} strokeWidth="1.2" fill="none"/>}
       </g>
      })}
    </g>
   })}
 </svg>
}
export function FingerMessage({target}:{target:string}){
 const f=fingerOf(target);
 return <span className="sv-hand-message"><b>{keyName(target)}</b> {f?fingerName(f):''}{f==='T'?' trái hoặc phải':''}</span>
}
export function KeyboardGuide(props:GuideProps & {keysOnly?:boolean;hideMessage?:boolean;wrongKey?:string}){
 const target=props.target===' '?'Space':props.target==='\n'?'Enter':props.target;
 return <>{!props.hideMessage&&<FingerMessage target={props.target}/>}<div className="sv-key-hands">
 <div className="sv-board">{KEYBOARD_ROWS.map((row,i)=><div key={i}>{row.map((k,j)=>{
 const active=k.char.toLowerCase()===target.toLowerCase()||k.shiftChar===target||k.code===target;
 const value=k.char==='Space'?' ':k.char.toLowerCase();
 const wrong=value===props.wrongKey;
 const tapped=value===props.pressed;
 return <span key={j} className={[active?'lit':'',wrong?'miss':'',tapped?'tap':''].join(' ').trim()} style={{width:((k.width||1)*100/15)+'%',backgroundColor:active?'#1654ee':fingerColors[k.finger]+'38'}}>
 {k.shiftChar&&<small>{k.shiftChar}</small>}{active?<i className="sv-key-label">{keyName(k.char)}</i>:keyName(k.char)}</span>
 })}</div>)}</div>
 {!props.keysOnly&&<Hands {...props} full/>}
 </div></>
}

const sequence='fjdksla; ';
export function HandDemo({paused,blocked}:{paused:boolean;blocked:boolean}){
 const [page,show]=useState<'home'|'play'|'done'>('home');
 const [score,update]=useState({ok:0,bad:0});
 const [time,tick]=useState(30);
 const [practiced,mark]=useState<string[]>([]);
 const [target,point]=useState('f');
 const [pressed,press]=useState('');
 const modal=useRef<HTMLDialogElement>(null);
 const open=page!=='home', playing=page==='play';
 const current=playing?sequence[score.ok%sequence.length]:target;
 function start(){update({ok:0,bad:0});tick(30);show('play')}
 useEffect(()=>{if(open)modal.current?.showModal();else modal.current?.close()},[open]);
 useEffect(()=>{
   if(!playing)return;
   const end=Date.now()+30000;
   const interval=setInterval(()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));tick(left);if(!left)show('done')},150);
   return ()=>clearInterval(interval);
 },[playing]);
 function hit(k:string){
   press(k);
   if(playing)update(s=>sequence[s.ok%sequence.length]===k?{...s,ok:s.ok+1}:{...s,bad:s.bad+1});
   else { point(k); if(k!==' ')mark(prev=>prev.includes(k)?prev:[...prev,k]) }
 }
 useEffect(()=>{
  if(blocked||page==='done')return;
  const down=(e:KeyboardEvent)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing)return;
   if(e.key===' '&&e.target instanceof HTMLButtonElement&&!playing&&e.target.matches(':focus-visible'))return;
   const k=e.key.toLowerCase();
   if(!sequence.includes(k))return;
   e.preventDefault();hit(k)
  };
  const up=()=>press('');
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',up);
  return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',up)}
 },[blocked,page]);
 function board(){
  return <div className="sv-hand-demo">
    <div className="sv-demo-head"><FingerMessage target={current}/>
    {playing?<b>{score.ok} đúng · {score.bad} nhầm</b>:<button className="sv-warm-button" onClick={start}>◷ Tập đặt tay · 30 giây</button>}</div>
    <div className="sv-hand-zone">
     {!playing&&<output>{practiced.length}/8 ★</output>}
     {[...HOME_KEYS,' '].map((key,i)=>{
       const k=key.toLowerCase();
       return <button key={key} className={(k===current?'lit ':'')+(!playing&&practiced.includes(k)?'earned':'')} style={{left:(i===8?38:i<4?i*10:i*10+20)+'%',backgroundColor:fingerColors[fingerOf(k)!]}} onClick={()=>{hit(k);press('')}}>{keyName(k)}</button>
     })}
     <Hands target={current} pressed={pressed} paused={paused}/>
    </div>
  </div>
 }
 return <>{!open&&board()}<dialog ref={modal} className="sv-warm-dialog" aria-label="Tập đặt tay" onCancel={()=>show('home')}>
  <div className="sv-demo-head"><h2>Tập đặt tay</h2><button aria-label="Đóng" onClick={()=>show('home')}>×</button></div>
  {playing?<><div className="sv-intro"><img src={import.meta.env.BASE_URL + 'home/pilot.png'} alt=""/><div>Gõ theo phím sáng<small>Gõ xong, đưa ngón về hàng cơ sở.</small></div><strong>{time}s</strong></div>{board()}</>:open&&<div className="sv-result">
  {score.ok>0&&!paused&&<StarBurst/>}<h2>{score.ok} đúng · {score.bad} nhầm</h2><button className="sv-start" onClick={start}>Tập lại</button></div>}
 </dialog></>
}
