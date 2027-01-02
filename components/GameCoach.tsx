import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {KeyboardGuide, FingerMessage} from './HandGuide';
import MouseGuide, {MouseTask} from './MouseGuide';
import './GameCoach.css';

type Target = {word: string; typedIndex: number; label?: string};
export type KeyFeedback = (key: string, correct: boolean) => void;
type KeyboardProps = {
  readTarget: () => Target | undefined;
  feedback: React.MutableRefObject<KeyFeedback | null>;
  difficulty: string;
  idle?: string;
};
type Mode = 'large' | 'hands' | 'keys' | 'finger' | 'off';
const defaults: Record<string,Mode> = {
  super_easy:'large', very_easy:'large', easy:'hands', normal:'keys',
  hard:'finger', super_hard:'off', extreme:'off'
};

function TypingDock({readTarget,feedback,idle,mode,paused,controls}: KeyboardProps & {
  mode:Mode; paused:boolean; controls:React.ReactNode;
}) {
  const read = useRef(readTarget);
  const [target,setTarget] = useState<Target>();
  const [flash,setFlash] = useState<{key:string;correct:boolean}>();
  // Copy the fields we display. The games mutate their objects in place between frames.
  const previous = useRef<Target>();
  function refresh() {
    const current = read.current();
    const old = previous.current;
    if (old?.word === current?.word && old?.typedIndex === current?.typedIndex && old?.label === current?.label) return;
    previous.current = current && {word:current.word, typedIndex:current.typedIndex, label:current.label};
    setTarget(previous.current);
  }
  useLayoutEffect(()=>{read.current=readTarget; refresh()},[readTarget]);
  useEffect(()=>{
    if (paused) return;
    let timer:number;
    feedback.current=(key,correct)=>{
      setFlash({key:key.toLowerCase(),correct});
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>setFlash(undefined),correct?125:270);
      queueMicrotask(refresh);
    };
    const sample=window.setInterval(refresh,60);
    return ()=>{feedback.current=null; window.clearInterval(sample);window.clearTimeout(timer);setFlash(undefined)};
  },[paused,feedback]);

  const {word='',typedIndex:index=0,label='Gõ theo mục tiêu'}=target??{};
  const next=word[index]??'';
  const shifted=next && '!@#$%^&*()'.includes(next);
  const key=shifted ? '1234567890'['!@#$%^&*()'.indexOf(next)] : next;
  return <div className="gc-dock gc-typing" data-mode={mode}>
    <div className="gc-word">
      <small>{next ? label : 'Sẵn sàng'}</small>
      {next ? <strong><span>{word.slice(0,index)}</span><mark>{next===' '?'␣':next}</mark>{word.slice(index+1)}</strong>
        : <b>{idle ?? 'Đặt ngón trỏ lên F và J'}</b>}
    </div>
    {mode!=='finger' && <div className="gc-center">
      <KeyboardGuide target={key} pressed={flash?.correct?flash.key:undefined} paused={paused}
        wrongKey={flash&&!flash.correct?flash.key:undefined} hideMessage keysOnly={mode==='keys'}/>
    </div>}
    <div className="gc-info">
      {next && <div className="gc-hint">{shifted && 'Shift + '}<FingerMessage target={key}/></div>}
      {controls}
    </div>
  </div>;
}

type Props = {phase:string;children:React.ReactNode} & (KeyboardProps | {
  mouse: MouseTask; step?: string; invert?:boolean;
});

export default function GameCoach(props:Props) {
  const {phase,children}=props;
  const view=useRef<HTMLDivElement>(null);
  const [override,setOverride]=useState<Mode>();
  const mouse='mouse' in props;
  const mode=override ?? (mouse?'hands':defaults[props.difficulty]??'hands');
  const active=phase==='playing'||phase==='paused';
  const full=mode==='large'||mode==='hands';
  useEffect(()=>{if (!active) setOverride(undefined)},[active]);
  const toggle=<button className="gc-toggle" type="button" aria-pressed={full}
    onMouseDown={e=>e.preventDefault()}
    onClick={e=>{
      e.currentTarget.blur();
      setOverride(full?'off':!mouse&&defaults[props.difficulty]==='large'?'large':'hands');
    }}>{full?'Ẩn tay':mouse?'Hiện tay':'Hiện tay 3D'}</button>;
  return <div className="gc-shell">
    <div className="gc-view" ref={view}>{children}</div>
    {active && (mode==='off'?toggle:mouse?
      <MouseGuide task={props.mouse} step={props.step} invert={props.invert} view={view} paused={phase==='paused'}>{toggle}</MouseGuide>:
      <TypingDock {...props} mode={mode} paused={phase==='paused'} controls={toggle}/>)}
  </div>;
}
