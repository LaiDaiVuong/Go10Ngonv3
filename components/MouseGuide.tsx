import React, {useEffect, useState} from 'react';

export type MouseTask = 'aim' | 'drag' | 'scroll' | 'blade' | 'fish';
type Action = 'left' | 'right' | 'up' | 'down';
type Props = {
  task: MouseTask; view: React.RefObject<HTMLDivElement>; step?:string;
  paused:boolean; invert?:boolean; children:React.ReactNode;
};

function MouseHand({action,left,right,wheel}: {action?:Action;left:boolean;right:boolean;wheel:boolean}) {
  const tint=(active:boolean,side:'left'|'right')=>action===side?'#fff':active?(side==='left'?'#33dcff':'#ffb447'):'#8299bb';
  return <svg className="gc-mouse" viewBox="0 0 164 128" aria-hidden="true" data-action={action}>
    <defs>
      <linearGradient id="gc-skin" x1=".2" y1="0" x2=".6" y2="1">
        <stop stopColor="#ffe0b9"/><stop offset=".35" stopColor="#ffb47c"/><stop offset="1" stopColor="#dd7750"/>
      </linearGradient>
      <linearGradient id="gc-case" x1="0" y1="0" x2="1" y2=".4">
        <stop stopColor="#f5fbff"/><stop offset="1" stopColor="#88a5d8"/>
      </linearGradient>
    </defs>
    <rect x="32" y="4" width="96" height="118" rx="42" fill="url(#gc-case)" stroke="#5579ac" strokeWidth="3"/>
    {(['left','right'] as const).map((side,i)=><g key={side} transform={i?'translate(160 0) scale(-1 1)':undefined}>
      <path d="M36 48Q35 7 76 7V48Z" fill={tint(i?right:left,side)}/>
    </g>)}
    <rect x="72" y="10" width="16" height="40" rx="8" fill="#132646"/>
    <rect x="75" y="15" width="10" height="28" rx="5" fill={wheel?'#7cfccd':'#adc4e8'}/>
    <path d="M77 22h6m-6 6h6m-6 6h6" stroke="#193765" strokeWidth="2"/>
    <g fill="url(#gc-skin)" stroke="#c66f4a" strokeWidth="1">
      <path d="M57 118Q30 104 25 79Q22 62 33 61Q41 60 45 75L56 86Z"/>
      <path d="M48 94Q43 60 66 58L103 55Q135 54 137 82Q139 104 126 117L125 128H66Z"/>
      {[{x:123,y:52,r:13},{x:107,y:40,r:11},{x:89,y:20,r:6},wheel ? {x:61,y:action==='up'?19:action==='down'?32:26,r:16} : {x:48,y:24,r:-5}].map(({x,y,r},i)=>{
        const side=i===3?'left':'right';
        const selected=i===3?left:i===2&&right;
        const band=wheel&&i===3?'#5cf5c1':i<2?'#a7b8de':tint(selected,side);
        return <g key={i} transform={'translate('+x+' '+(y+(i>=2&&action===side?4:0))+') rotate('+r+' 10 32)'}>
          <rect width="20" height={86-y} rx="10"/>
          <rect x="4" y="3" width="12" height="13" rx="6" fill="#ffe2c5" stroke="none"/>
          <path d="M0 22Q10 18 20 22" fill="none" stroke={band} strokeWidth="5"/>
          {selected&&<circle cx="10" cy="9" r="14" fill="none" stroke={band} strokeWidth="3"/>}
        </g>
      })}
      <path d="M48 78Q88 68 135 81Q141 95 125 120L67 121Q48 104 48 78" stroke="none"/>
      <rect x="60" y="115" width="72" height="20" rx="6" fill="#3063dc" stroke="#81b6ff" strokeWidth="3"/>
    </g>
    {wheel&&<path d="M9 39V10m-6 6 6-7 6 7" fill="none" stroke={action==='down'?'#53829b':'#71ffd6'} strokeWidth="4" strokeLinecap="round"/>}
    {wheel&&<path d="M9 51v29m-6-6 6 7 6-7" fill="none" stroke={action==='up'?'#53829b':'#71ffd6'} strokeWidth="4" strokeLinecap="round"/>}
  </svg>
}

export default function MouseGuide({task,view,step='',paused,invert,children}:Props) {
  const [action,setAction]=useState<Action>();
  useEffect(()=>{
    const el=view.current;
    if(!el||paused)return;
    let timer:number;
    function release(){
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>setAction(undefined),160);
    }
    function press(e:PointerEvent){
      if(task==='scroll'||(e.button!==0&&e.button!==2))return;
      window.clearTimeout(timer);
      setAction(e.button===0?'left':'right');
    }
    function wheel(e:WheelEvent){
      if(task!=='scroll'||!e.deltaY)return;
      setAction(e.deltaY<0?'up':'down');
      release();
    }
    el.addEventListener('pointerdown',press,true);
    el.addEventListener('wheel',wheel,{passive:true,capture:true});
    window.addEventListener('pointerup',release,true);
    window.addEventListener('pointercancel',release,true);
    window.addEventListener('blur',release);
    return ()=>{
      el.removeEventListener('pointerdown',press,true);
      el.removeEventListener('wheel',wheel,true);
      window.removeEventListener('pointerup',release,true);
      window.removeEventListener('pointercancel',release,true);
      window.removeEventListener('blur',release);
      window.clearTimeout(timer);
      setAction(undefined);
    }
  },[view,paused,task]);
  const wheel=task==='scroll';
  const both=task==='blade'||task==='fish';
  const moving=step==='move_eat'||step==='hover';
  const left=!wheel&&!moving&&!step.endsWith('right');
  const right=both&&!moving&&!step.endsWith('left');
  const text={
    aim:['Ngắm vào mục tiêu','Bấm trái để bắn'],
    drag:['Giữ nút trái và kéo','Đến đích thì thả tay'],
    scroll:['Ngón trỏ lăn bánh xe',invert?'Cuộn ↑ để lặn · ↓ để nổi':'Cuộn ↑ để nổi · ↓ để lặn'],
    blade:['Chém bên trái','Chém bên phải'],
    fish:['Lao đớp','Lướt né']
  }[task];
  return <div className="gc-dock gc-pointer">
    <div className="gc-instruction" data-lit={action==='left'||action==='up'}><small>{wheel?'Con lăn':moving?'Di chuột':'Ngón trỏ · Nút trái'}</small>
      <b>{moving?(task==='fish'?'Tới gần cá nhỏ':task==='drag'?'Tới chỗ hiệp sĩ':text[0]):text[0]}</b></div>
    <MouseHand action={action} left={left} right={right} wheel={wheel}/>
    <div className="gc-instruction" data-lit={action==='right'||action==='down'}>
      <small>{step==='move_eat'?'Ăn cá nhỏ':both?'Ngón giữa · Nút phải':wheel?'Hướng di chuyển':task==='drag'?'Thả chuột':'Bấm chuột'}</small>
      <b>{step==='move_eat'?'Bơi chạm vào cá':text[1]}</b></div>
    {children}
  </div>
}
