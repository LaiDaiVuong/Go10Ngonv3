


import React, { useState, useEffect } from 'react';
import { LESSONS } from './constants';
import { Lesson, TypingStats } from './types';
import TypingArea from './components/TypingArea';
import ReferencePanel from './components/ReferencePanel';
import TypingGame from './components/TypingGame';
import GameMenu from './components/GameMenu';
import SpaceShooterGame from './components/SpaceShooterGame';
import BubbleGame from './components/BubbleGame';
import DinoGame from './components/DinoGame';
import SpaceExpeditionGame from './components/SpaceExpeditionGame';
import ZombieDefenseGame from './components/ZombieDefenseGame';
import MouseGameMenu, { MouseGameType } from './components/MouseGameMenu';
import CrossbowMasterGame from './components/CrossbowMasterGame';
import PhoenixDragDropGame from './components/PhoenixDragDropGame';
import OceanDiverGame from './components/OceanDiverGame';
import DualBladeGame from './components/DualBladeGame';
import FishFrenzyGame from './components/FishFrenzyGame';
import GuideModal from './components/GuideModal';
import VietnamesePractice from './components/VietnamesePractice';
import { InputMethod } from './utils/vietnameseTyping';

type ViewMode = 'menu' | 'lessons' | 'game' | 'mouse_game' | 'practice';
type GameType = 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie' | null;

const App: React.FC = () => {
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(LESSONS[0]);
  const [mode, setMode] = useState<ViewMode>('menu');
  const [retryCount, setRetryCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [inputMethod, setInputMethod] = useState<InputMethod>('telex');
  
  // Game State
  const [selectedGame, setSelectedGame] = useState<GameType>(null);
  const [selectedMouseGame, setSelectedMouseGame] = useState<MouseGameType | null>(null);

  // Success Modal State
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastStats, setLastStats] = useState<TypingStats | null>(null);

  // Guide Modal State
  const [showGuide, setShowGuide] = useState(false);

  // Group lessons by groupTitle
  const groupedLessons = LESSONS.reduce((acc, lesson) => {
    if (!acc[lesson.groupTitle]) {
      acc[lesson.groupTitle] = [];
    }
    acc[lesson.groupTitle].push(lesson);
    return acc;
  }, {} as Record<string, Lesson[]>);

  const handleLessonSelect = (lesson: Lesson) => {
    setCurrentLesson(lesson);
  };

  const handleLessonComplete = (stats: TypingStats) => {
    setLastStats(stats);
    setShowSuccess(true);
  };

  // Logic to auto-switch to next lesson
  useEffect(() => {
    let timer: number;
    if (showSuccess && currentLesson && lastStats) {
        const isPass = lastStats.accuracy >= 90;
        
        timer = window.setTimeout(() => {
            setShowSuccess(false);
            if (isPass) {
                const currentIndex = LESSONS.findIndex(l => l.id === currentLesson.id);
                if (currentIndex !== -1 && currentIndex < LESSONS.length - 1) {
                    const nextLesson = LESSONS[currentIndex + 1];
                    setCurrentLesson(nextLesson);
                } else {
                    // End of all lessons
                    setMode('menu');
                    setCurrentLesson(null);
                    alert("Chúc mừng! Bạn đã hoàn thành tất cả bài học!");
                }
            } else {
                setRetryCount(prev => prev + 1);
            }
        }, isPass ? 2500 : 3500); // 2.5 seconds delay before switching, 3.5s if failed
    }
    return () => clearTimeout(timer);
  }, [showSuccess, currentLesson, lastStats]);

  const renderMainMenu = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mt-24 px-6 pb-8">
      {/* Card 1: Study */}
      <button 
        onClick={() => {
          setMode('lessons');
          if (!currentLesson) setCurrentLesson(LESSONS[0]);
          setIsSidebarOpen(true);
        }}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-blue-50 hover:to-white border-b-8 border-slate-200 hover:border-blue-400 rounded-[2rem] p-7 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-8xl mb-7 group-hover:scale-110 transition-transform filter drop-shadow-lg">🎓</div>
        <h2 className="text-2xl font-extrabold text-slate-800 group-hover:text-blue-600 mb-3">Luyện Gõ 10 Ngón</h2>
        <p className="text-slate-500 font-medium text-base">Học bài bản từng bước, từ dễ đến khó.</p>
      </button>

      {/* Card 2: Typing Games */}
      <button 
        onClick={() => { setMode('game'); setSelectedGame(null); }}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-green-50 hover:to-white border-b-8 border-slate-200 hover:border-green-400 rounded-[2rem] p-7 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-8xl mb-7 group-hover:scale-110 transition-transform filter drop-shadow-lg">🎮</div>
        <h2 className="text-2xl font-extrabold text-slate-800 group-hover:text-green-600 mb-3">Trò Chơi Luyện Gõ Phím</h2>
        <p className="text-slate-500 font-medium text-base">Vui chơi giải trí với các trò chơi luyện gõ phím.</p>
      </button>

      {/* Card 3: Mouse Training Games */}
      <button 
        onClick={() => { setMode('mouse_game'); setSelectedMouseGame(null); }}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-amber-50 hover:to-white border-b-8 border-slate-200 hover:border-amber-400 rounded-[2rem] p-7 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-8xl mb-7 group-hover:scale-110 transition-transform filter drop-shadow-lg">🎯</div>
        <h2 className="text-2xl font-extrabold text-slate-800 group-hover:text-amber-600 mb-3">Trò Chơi Luyện Chuột</h2>
        <p className="text-slate-500 font-medium text-base">Luyện tốc độ di chuột, ngắm bắn và thao tác nhấp chuẩn xác.</p>
      </button>

      {/* Card 4: Vietnamese Practice */}
      <button 
        onClick={() => setMode('practice')}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-orange-50 hover:to-white border-b-8 border-slate-200 hover:border-orange-400 rounded-[2rem] p-7 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-8xl mb-7 group-hover:scale-110 transition-transform filter drop-shadow-lg">📝</div>
        <h2 className="text-2xl font-extrabold text-slate-800 group-hover:text-orange-600 mb-3">Luyện Gõ Văn Bản</h2>
        <p className="text-slate-500 font-medium text-base">Gõ các đoạn văn mẫu dài, kiểm tra chính tả &amp; tốc độ.</p>
      </button>
    </div>
  );

  const renderLessonsView = () => {
    const activeLesson = currentLesson ?? LESSONS[0];

    return (
      <div className="flex h-screen w-full overflow-hidden bg-slate-50">
        {/* Unified Collapsible Left Sidebar: Expanded shows labels + lesson names; Collapsed shows icons + lesson numbers only */}
        <aside
          className={`${
            isSidebarOpen ? 'w-64' : 'w-14'
          } bg-white border-r border-slate-200 flex flex-col z-20 shrink-0 transition-all duration-200 ease-out overflow-hidden`}
        >
          <div className={`${isSidebarOpen ? 'p-2.5' : 'p-2'} border-b border-slate-100 flex flex-col gap-2 shrink-0`}>
            <button
              type="button"
              onClick={() => setMode('menu')}
              title="Quay lại trang chủ"
              aria-label="Quay lại trang chủ"
              className={`w-full ${
                isSidebarOpen ? 'px-2.5 py-2' : 'h-9 px-0'
              } rounded-lg text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200/80 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              {isSidebarOpen && <span>Quay lại</span>}
            </button>

            <button
              type="button"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              title={isSidebarOpen ? 'Thu gọn danh sách bài học' : 'Mở rộng danh sách bài học'}
              aria-label={isSidebarOpen ? 'Thu gọn danh sách bài học' : 'Mở rộng danh sách bài học'}
              aria-expanded={isSidebarOpen}
              className={`w-full ${
                isSidebarOpen ? 'px-2.5 py-2' : 'h-9 px-0'
              } rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isSidebarOpen
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-950'
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                {isSidebarOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M15 19l-7-7 7-7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
              {isSidebarOpen && <span>Bài học</span>}
            </button>
          </div>

          <div
            className={`flex-1 overflow-y-auto ${
              isSidebarOpen ? 'p-2.5 space-y-4' : 'p-2 space-y-2'
            }`}
          >
            {(Object.entries(groupedLessons) as [string, Lesson[]][]).map(
              ([groupTitle, lessons], groupIdx) => (
                <div
                  key={groupTitle}
                  className={
                    isSidebarOpen
                      ? 'space-y-1'
                      : groupIdx > 0
                      ? 'pt-2 border-t border-slate-100 space-y-1'
                      : 'space-y-1'
                  }
                >
                  {isSidebarOpen && (
                    <div className="px-2 py-0.5 text-[11px] font-bold text-slate-400">
                      {groupTitle}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    {lessons.map((lesson) => {
                      const isSelected = activeLesson.id === lesson.id;
                      const lessonNumMatch = lesson.title.match(/Bài\s*(\d+)/i);
                      const lessonNum =
                        lessonNumMatch?.[1] ?? String(LESSONS.findIndex((l) => l.id === lesson.id) + 1);
                      const rawName = lesson.title.includes(':')
                        ? lesson.title.split(':')[1].trim()
                        : lesson.title;

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => handleLessonSelect(lesson)}
                          title={lesson.title}
                          className={`w-full rounded-lg transition-colors text-xs flex items-center cursor-pointer ${
                            isSidebarOpen
                              ? 'text-left px-2.5 py-1.5 gap-2'
                              : 'justify-center h-8 px-0'
                          } ${
                            isSelected
                              ? 'bg-blue-600 text-white font-bold'
                              : 'text-slate-700 hover:bg-slate-100 font-medium'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-bold tabular-nums shrink-0 ${
                              isSidebarOpen
                                ? `w-5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`
                                : isSelected
                                ? 'text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            {lessonNum}
                          </span>
                          {isSidebarOpen && (
                            <span className="truncate">{rawName || lesson.title}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </div>
        </aside>

        {/* Remaining Area: Virtual Keyboard & Typing Workspace */}
        <div className="flex-1 relative bg-slate-50 flex flex-col overflow-y-auto min-w-0">
          <TypingArea
            key={`${activeLesson.id}-${retryCount}`}
            lesson={activeLesson}
            inputMethod={inputMethod}
            onComplete={handleLessonComplete}
            onExit={() => setMode('menu')}
          />
        </div>
      </div>
    );
  };

  const renderGameView = () => {
    if (selectedGame === 'rain') {
        return <TypingGame onExit={() => setSelectedGame(null)} />;
    }
    if (selectedGame === 'shooter') {
        return <SpaceShooterGame onExit={() => setSelectedGame(null)} />;
    }
    if (selectedGame === 'bubble') {
        return <BubbleGame onExit={() => setSelectedGame(null)} />;
    }
    if (selectedGame === 'dino') {
        return <DinoGame onExit={() => setSelectedGame(null)} />;
    }
    if (selectedGame === 'expedition') {
        return <SpaceExpeditionGame onExit={() => setSelectedGame(null)} />;
    }
    if (selectedGame === 'zombie') {
        return <ZombieDefenseGame onExit={() => setSelectedGame(null)} />;
    }
    return <GameMenu onSelectGame={setSelectedGame} onBack={() => setMode('menu')} />;
  };

  const renderMouseGameView = () => {
    if (selectedMouseGame === 'crossbow_master') {
      return <CrossbowMasterGame onExit={() => setSelectedMouseGame(null)} />;
    }
    if (selectedMouseGame === 'phoenix_drag_drop') {
      return <PhoenixDragDropGame onExit={() => setSelectedMouseGame(null)} />;
    }
    if (selectedMouseGame === 'ocean_diver') {
      return <OceanDiverGame onExit={() => setSelectedMouseGame(null)} />;
    }
    if (selectedMouseGame === 'dual_blade') {
      return <DualBladeGame onExit={() => setSelectedMouseGame(null)} />;
    }
    if (selectedMouseGame === 'fish_frenzy') {
      return <FishFrenzyGame onExit={() => setSelectedMouseGame(null)} />;
    }
    return <MouseGameMenu onSelectGame={setSelectedMouseGame} onBack={() => setMode('menu')} />;
  };

  return (
    <div className="h-full flex flex-col font-sans text-slate-800">
      
      {/* Success Modal Overlay */}
      {showSuccess && (
        <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-300">
             <div className={`bg-white rounded-3xl p-10 shadow-2xl max-w-md w-full text-center border-4 ${lastStats?.accuracy && lastStats.accuracy >= 90 ? 'border-yellow-300' : 'border-orange-400'} transform scale-100 animate-bounce-in`}>
                <div className="text-6xl mb-4">{lastStats?.accuracy && lastStats.accuracy >= 90 ? '🎉' : '🔄'}</div>
                <h2 className={`text-3xl font-extrabold ${lastStats?.accuracy && lastStats.accuracy >= 90 ? 'text-yellow-500' : 'text-orange-500'} mb-2`}>
                   {lastStats?.accuracy && lastStats.accuracy >= 90 ? 'Tuyệt Vời!' : 'Cố gắng hơn nhé!'}
                </h2>
                <p className="text-slate-500 mb-6">
                   {lastStats?.accuracy && lastStats.accuracy >= 90 ? 'Em đã hoàn thành bài học xuất sắc.' : 'Độ chính xác dưới 90%, em cần làm lại bài này!'}
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-blue-50 p-4 rounded-2xl">
                        <div className="text-xs font-bold text-blue-400 uppercase">Tốc độ</div>
                        <div className="text-3xl font-bold text-blue-600">{lastStats?.wpm}</div>
                    </div>
                    <div className={`${lastStats?.accuracy && lastStats.accuracy >= 90 ? 'bg-green-50' : 'bg-red-50'} p-4 rounded-2xl`}>
                        <div className={`text-xs font-bold ${lastStats?.accuracy && lastStats.accuracy >= 90 ? 'text-green-400' : 'text-red-400'} uppercase`}>Chính xác</div>
                        <div className={`text-3xl font-bold ${lastStats?.accuracy && lastStats.accuracy >= 90 ? 'text-green-600' : 'text-red-600'}`}>{lastStats?.accuracy?.toFixed(0) ?? 0}%</div>
                    </div>
                </div>

                <div className="text-slate-400 text-sm font-semibold animate-pulse">
                    {lastStats?.accuracy && lastStats.accuracy >= 90 ? 'Đang chuyển bài tiếp theo... 🚀' : 'Đang chuẩn bị làm lại... 🔄'}
                </div>
             </div>
        </div>
      )}

      {/* Header - Only show on Main Menu */}
      {mode === 'menu' && (
        <header className="fixed top-0 w-full z-40 pointer-events-none">
          <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center pointer-events-auto">
            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setMode('menu')}>
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-lg border-2 border-slate-100 group-hover:scale-110 transition-transform text-blue-600">⌨️</div>
              <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight drop-shadow-sm">
                Go<span className="text-blue-500">10</span>Ngon
              </h1>
            </div>

            {/* Right Side Buttons */}
            <div className="flex gap-3">
                 <button 
                  onClick={() => setShowGuide(true)}
                  className="bg-white hover:bg-yellow-50 text-orange-500 hover:text-orange-600 font-bold px-5 py-2 rounded-full shadow-lg border-2 border-orange-100 flex items-center gap-2 transition-all transform hover:-translate-y-1"
                 >
                    <span className="text-xl">📚</span> Hướng dẫn
                 </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={`flex-1 min-h-0 ${mode !== 'menu' ? 'p-0 overflow-hidden h-full' : ''}`}>
        {mode === 'menu' && renderMainMenu()}
        {mode === 'lessons' && renderLessonsView()}
        {mode === 'game' && <div className="h-full w-full">{renderGameView()}</div>}
        {mode === 'mouse_game' && <div className="h-full w-full">{renderMouseGameView()}</div>}
        {mode === 'practice' && <VietnamesePractice onBack={() => setMode('menu')} />}
      </main>

      {/* Show compact Telex/VNI reference drawer in lessons mode */}
      {mode === 'lessons' && (
        <ReferencePanel mode={inputMethod} onModeChange={setInputMethod} />
      )}
      
      <GuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
};

export default App;
