import {HandDemo} from './HandGuide';
import type {LessonProgress} from '../utils/lessonProgress';
import './LandingPage.css';
import HomeFooter from './HomeFooter';
import React, { useEffect, useState } from 'react';
import { LESSONS } from '../constants';
import { Lesson } from '../types';
import { InputMethod } from '../utils/vietnameseTyping';
import { MouseGameType } from './MouseGameMenu';

import starfighterCover from '../src/assets/images/typing_starfighter_ingame_1798703714487.jpg';
import earthDefenseCover from '../src/assets/images/typing_earth_defense_ingame_1798703713671.jpg';
import bubbleLagoonCover from '../src/assets/images/typing_bubble_lagoon_ingame_1798703714795.jpg';
import mechPatrolCover from '../src/assets/images/typing_mech_patrol_ingame_1798703717408.jpg';
import spaceExpeditionCover from '../src/assets/images/typing_space_expedition_ingame_1798703717731.jpg';
import zombieDefenseCover from '../src/assets/images/typing_zombie_defense_ingame_1798703720152.jpg';

import crossbowCover from '../src/assets/images/mouse_crossbow_ingame_1798703157125.jpg';
import knightCover from '../src/assets/images/mouse_knight_ingame_1798703158825.jpg';
import oceanDiverCover from '../src/assets/images/mouse_ocean_diver_ingame_1798703160794.jpg';
import dualBladeCover from '../src/assets/images/mouse_dual_blade_ingame_1798703159471.jpg';
import fishFrenzyCover from '../src/assets/images/mouse_fish_frenzy_single_1798703185164.jpg';

const albumPhotos = (import.meta.env.ALBUM_PHOTOS as string[]).map(path => import.meta.env.BASE_URL + path);

export type TypingGameId = 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie';

interface LandingPageProps {
  guideOpen:boolean; paused:boolean; onToggleMotion:()=>void; progress:LessonProgress;
  currentLesson: Lesson | null;
  inputMethod: InputMethod;
  onInputMethodChange: (method: InputMethod) => void;
  onStartLessons: (lesson?: Lesson) => void;
  onOpenTypingGames: () => void;
  onOpenMouseGames: () => void;
  onOpenPractice: () => void;
  onLaunchTypingGame: (game: TypingGameId) => void;
  onLaunchMouseGame: (game: MouseGameType) => void;
  onOpenGuide: () => void;
}

interface ShowcaseGame {
  key: string;
  category: 'typing' | 'mouse';
  title: string;
  tag: string;
  cover: string;
  onPlay: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({
  guideOpen, paused, progress,
  inputMethod,
  onInputMethodChange,
  onStartLessons,
  onOpenTypingGames,
  onOpenMouseGames,
  onOpenPractice,
  onLaunchTypingGame,
  onLaunchMouseGame,
  onOpenGuide,
}) => {
  const [gameFilter, setGameFilter] = useState<'all' | 'typing' | 'mouse'>('all');
  const showcaseGames: ShowcaseGame[] = [
    {
      key: 'rain',
      category: 'typing',
      title: 'Chiến Cơ Không Gian',
      tag: 'Gõ phím 3D',
      cover: starfighterCover,
      onPlay: () => onLaunchTypingGame('rain'),
    },
    {
      key: 'expedition',
      category: 'typing',
      title: 'Thám Hiểm Vũ Trụ',
      tag: 'Gõ phím',
      cover: spaceExpeditionCover,
      onPlay: () => onLaunchTypingGame('expedition'),
    },
    {
      key: 'zombie',
      category: 'typing',
      title: 'Pháo Thủ Diệt Zombie',
      tag: 'Gõ tốc độ',
      cover: zombieDefenseCover,
      onPlay: () => onLaunchTypingGame('zombie'),
    },
    {
      key: 'shooter',
      category: 'typing',
      title: 'Bảo Vệ Trái Đất',
      tag: 'Gõ phím',
      cover: earthDefenseCover,
      onPlay: () => onLaunchTypingGame('shooter'),
    },
    {
      key: 'bubble',
      category: 'typing',
      title: 'Bong Bóng Đại Dương',
      tag: 'Gõ phím',
      cover: bubbleLagoonCover,
      onPlay: () => onLaunchTypingGame('bubble'),
    },
    {
      key: 'dino',
      category: 'typing',
      title: 'Chiến Binh Mech',
      tag: 'Gõ phím',
      cover: mechPatrolCover,
      onPlay: () => onLaunchTypingGame('dino'),
    },
    {
      key: 'crossbow_master',
      category: 'mouse',
      title: 'Nỏ Xạ Thủ',
      tag: 'Ngắm bắn chuột',
      cover: crossbowCover,
      onPlay: () => onLaunchMouseGame('crossbow_master'),
    },
    {
      key: 'phoenix_drag_drop',
      category: 'mouse',
      title: 'Hành Trình Hiệp Sĩ',
      tag: 'Kéo thả chuột',
      cover: knightCover,
      onPlay: () => onLaunchMouseGame('phoenix_drag_drop'),
    },
    {
      key: 'ocean_diver',
      category: 'mouse',
      title: 'Thợ Lặn Đại Dương',
      tag: 'Luyện chuột',
      cover: oceanDiverCover,
      onPlay: () => onLaunchMouseGame('ocean_diver'),
    },
    {
      key: 'dual_blade',
      category: 'mouse',
      title: 'Song Kiếm Hộ Thành',
      tag: 'Phản xạ chuột',
      cover: dualBladeCover,
      onPlay: () => onLaunchMouseGame('dual_blade'),
    },
    {
      key: 'fish_frenzy',
      category: 'mouse',
      title: 'Cá Lớn Nuốt Cá Bé',
      tag: 'Di chuột',
      cover: fishFrenzyCover,
      onPlay: () => onLaunchMouseGame('fish_frenzy'),
    },
  ];

  const visibleGames =
    gameFilter === 'all'
      ? showcaseGames
      : showcaseGames.filter((g) => g.category === gameFilter);

  const [night,setNight]=useState(()=>{try{return localStorage.getItem('go10ngon.homeTheme')==='dark'}catch{return false}});
  const [photo,select]=useState<number|null>(null);
  const modal=React.useRef<HTMLDialogElement>(null);
  const album=React.useRef<HTMLElement>(null);
  const [seen,setSeen]=useState(false);
  const [files,ready]=useState(false);
  useEffect(()=>{
    if (!albumPhotos.length) return;
    let live=true;
    Promise.all(albumPhotos.map(src=>{const pic=new Image();pic.src=src;return pic.decode()}))
      .then(()=>{if(live)ready(true)}).catch(()=>{});
    return ()=>{live=false}
  },[]);
  useEffect(()=>{
    if(!files)return;
    const observer=new IntersectionObserver(([entry])=>setSeen(entry.isIntersecting));
    observer.observe(album.current!);return ()=>observer.disconnect()
  },[files]);
  useEffect(()=>{if(photo!==null)modal.current?.showModal();else modal.current?.close()},[photo]);
  const folders=Array.from(new Set(LESSONS.map(l=>l.groupId))).map(id=>LESSONS.filter(l=>l.groupId===id));
  const passed=(l:Lesson)=>progress.passed.includes(l.id);
  const jump=(id:string)=>{
    const section=document.getElementById(id);
    if(!section)return;
    section.focus({preventScroll:true});
    const reduce=paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({behavior:reduce?'instant':'smooth'});
  };
  const modes=[
    ['Gõ 10 ngón','70 bài học',()=>jump('islands')],
    ['Game luyện phím','6 trò chơi',onOpenTypingGames],
    ['Game luyện chuột','5 trò chơi',onOpenMouseGames],
    ['Gõ văn bản','27 văn bản',onOpenPractice]
  ] as const;
  const captions=['Giờ thực hành cùng thầy','Gõ từng dòng lệnh','Tự tay thiết kế','Cùng học ở phòng máy'];
  const picture=(i:number)=><img className="sv-photo" src={albumPhotos[i]} alt={captions[i]}/>;
  return <div className="sv-home" data-night={night} data-paused={paused}>
    <header className="sv-header"><div className="sv-wrap">
      <button className="sv-brand" onClick={()=>jump('top-sv')}><img src={import.meta.env.BASE_URL + 'logo-saoviet.png'} alt="Sao Việt"/>Go<em>10</em>Ngon</button>
      <nav><button onClick={()=>jump('islands')}>Bài học</button><button onClick={()=>jump('games-section')}>Trò chơi</button><button onClick={onOpenPractice}>Gõ văn bản</button><button onClick={onOpenGuide}>Hướng dẫn</button></nav>
      <div className="sv-tools"><div className="sv-switch">{(['telex','vni'] as const).map(m=><button key={m} aria-pressed={inputMethod===m} onClick={()=>onInputMethodChange(m)}>{m.toUpperCase()}</button>)}</div>
      <button className="sv-theme" aria-label="Đổi sáng tối" onClick={()=>{setNight(!night);try{localStorage.setItem('go10ngon.homeTheme',night?'light':'dark')}catch{}}}>{night?'☀':'☾'}</button></div>
    </div></header>
    <main>
    <section className="sv-hero" id="top-sv" tabIndex={-1}><div className="sv-wrap">
      <div className="sv-copy"><h1>Luyện gõ 10 ngón<br/><em>Vui từng phím!</em></h1>
      <p>70 bài học và 11 trò chơi luyện phím, luyện chuột.</p>
      <div className="sv-actions"><button className="sv-start" onClick={()=>onStartLessons()}>Bắt đầu học ➜</button><button className="sv-play" onClick={()=>jump('games-section')}>🎮 Chơi game</button></div>
      <HandDemo paused={paused} blocked={guideOpen||photo!==null}/></div>
      <img className="sv-pilot" src={import.meta.env.BASE_URL + 'home/pilot.png'} alt="Robot Sao Việt lướt trên bàn phím"/>
    </div></section>
    <section className="sv-wrap sv-block"><h2>Hôm nay bạn muốn học gì?</h2><div className="sv-modes">{modes.map(([t,n,f],i)=><button key={t} onClick={f}><i style={{backgroundPosition:(i%2)*100+'% '+Math.floor(i/2)*100+'%'}}/>{t}<small>{n}</small></button>)}</div></section>
    <section id="islands" tabIndex={-1}><div className="sv-wrap sv-block"><div className="sv-title"><h2>Hành trình 7 hòn đảo</h2>
    <div className="sv-record"><b>⭐ {progress.passed.length}/70 bài</b><b>🏅 {folders.filter(g=>g.every(passed)).length}/7 huy chương</b><b>🔥 {progress.streak} ngày liên tiếp</b></div></div>
    <p>Gõ đúng từ 90% để nhận một sao. Thu thập đủ 10 sao trên mỗi đảo để giành huy chương!</p>
    <div className="sv-islands">{folders.map((group,i)=><button key={group[0].id} onClick={()=>onStartLessons(group.find(l=>!passed(l))??group[0])}><i style={{backgroundPosition:(i%4)*100/3+'% '+Math.floor(i/4)*100+'%'}}/><b>{group.every(passed)?'🏅':i+1}</b>{group[0].groupTitle.replace(/^\d+\.\s*/,'')}<small>{group.filter(passed).length}/{group.length} bài</small></button>)}</div></div></section>
    <section id="games-section" tabIndex={-1} className="sv-wrap sv-block"><div className="sv-title"><h2>Kho trò chơi</h2>
    <div className="sv-switch">{(['all','typing','mouse'] as const).map((cat,i)=><button key={cat} aria-pressed={cat===gameFilter} onClick={()=>setGameFilter(cat)}>{['Tất cả (11)','Luyện phím (6)','Luyện chuột (5)'][i]}</button>)}</div></div>
    <div className="sv-games">{visibleGames.map(g=><button key={g.key} onClick={g.onPlay}><img src={g.cover} alt=""/><div><b>▶</b><small>{g.tag}</small>{g.title}</div></button>)}</div></section>
    {files&&<section id="lop-hoc" ref={album}><div className="sv-wrap sv-block">
    <img src={import.meta.env.BASE_URL + 'home/pilot.png'} alt=""/><h2>Một buổi học ở <em>Sao Việt</em></h2><p>Cùng xem các bạn nhỏ gõ phím, viết mã và tự tay thiết kế nhé!</p>
    <div className="sv-track"><div className="sv-photo-grid" style={{animationPlayState:seen&&photo===null?'running':'paused'}}>
      {[0,1,2,3,0,1,2,3].map((i,j)=><button key={j} aria-hidden={j>=4} tabIndex={j>=4?-1:0} onClick={()=>select(i)}>{picture(i)}<strong>{captions[i]}</strong></button>)}
    </div></div></div>
    <dialog ref={modal} aria-label="Ảnh lớp học" onCancel={()=>select(null)} onClick={()=>select(null)} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')select(((photo??0)+(e.key==='ArrowRight'?1:3))%4)}}>
      {photo!==null&&<><button aria-label="Đóng ảnh">×</button>{picture(photo)}{captions[photo]} · {photo+1} / 4</>}
    </dialog></section>}
    </main>
    <HomeFooter
      onLessons={()=>jump('islands')}
      onPractice={onOpenPractice}
      onTyping={onOpenTypingGames}
      onMouse={onOpenMouseGames}
      onGuide={onOpenGuide}
      onTop={()=>jump('top-sv')}
    />
  </div>
}
export default LandingPage;
