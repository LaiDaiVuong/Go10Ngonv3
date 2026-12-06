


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
import GuideModal from './components/GuideModal';
import VietnamesePractice from './components/VietnamesePractice';
import { InputMethod } from './utils/vietnameseTyping';

type ViewMode = 'menu' | 'lessons' | 'game' | 'practice';
type GameType = 'rain' | 'shooter' | 'bubble' | 'dino' | 'expedition' | 'zombie' | null;

const App: React.FC = () => {
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [mode, setMode] = useState<ViewMode>('menu');
  const [retryCount, setRetryCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [inputMethod, setInputMethod] = useState<InputMethod>('telex');
  
  // Game State
  const [selectedGame, setSelectedGame] = useState<GameType>(null);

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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto mt-24 px-6 pb-8">
      {/* Card 1: Study */}
      <button 
        onClick={() => setMode('lessons')}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-blue-50 hover:to-white border-b-8 border-slate-200 hover:border-blue-400 rounded-[2rem] p-8 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-9xl mb-8 group-hover:scale-110 transition-transform filter drop-shadow-lg">🎓</div>
        <h2 className="text-3xl font-extrabold text-slate-800 group-hover:text-blue-600 mb-3">Luyện Gõ 10 Ngón</h2>
        <p className="text-slate-500 font-medium text-lg">Học bài bản từng bước, từ dễ đến khó.</p>
      </button>

      {/* Card 2: Game */}
      <button 
        onClick={() => { setMode('game'); setSelectedGame(null); }}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-green-50 hover:to-white border-b-8 border-slate-200 hover:border-green-400 rounded-[2rem] p-8 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-9xl mb-8 group-hover:scale-110 transition-transform filter drop-shadow-lg">🎮</div>
        <h2 className="text-3xl font-extrabold text-slate-800 group-hover:text-green-600 mb-3">Trò Chơi</h2>
        <p className="text-slate-500 font-medium text-lg">Vui chơi giải trí với các trò chơi luyện gõ.</p>
      </button>

      {/* Card 3: Vietnamese Practice (Replaced AI) */}
      <button 
        onClick={() => setMode('practice')}
        className="group relative bg-white hover:bg-gradient-to-br hover:from-orange-50 hover:to-white border-b-8 border-slate-200 hover:border-orange-400 rounded-[2rem] p-8 shadow-xl transition-all duration-300 transform hover:-translate-y-2 flex flex-col items-center text-center h-96 justify-center"
      >
        <div className="text-9xl mb-8 group-hover:scale-110 transition-transform filter drop-shadow-lg">📝</div>
        <h2 className="text-3xl font-extrabold text-slate-800 group-hover:text-orange-600 mb-3">Luyện Gõ Văn Bản</h2>
        <p className="text-slate-500 font-medium text-lg">Gõ các đoạn văn mẫu dài, kiểm tra chính tả & tốc độ.</p>
      </button>
    </div>
  );

  const renderLessonsView = () => (
    <div className={`flex ${currentLesson ? 'h-screen w-full rounded-none m-0 border-0' : 'h-[calc(100vh-6rem)] rounded-2xl mx-2 mt-20 border border-slate-200/80'} overflow-hidden bg-slate-50 shadow-xl transition-all duration-200 relative`}>
      {/* Sidebar List - Compact, Streamlined & Collapsible */}
      <div 
        className={`${
          isSidebarOpen ? 'w-64 border-r border-slate-200 opacity-100' : 'w-0 border-none opacity-0 pointer-events-none'
        } bg-white flex flex-col z-20 shrink-0 transition-all duration-300 ease-in-out overflow-hidden relative shadow-sm`}
      >
        <div className="p-2.5 border-b border-slate-100 bg-slate-50/50 min-w-[16rem]">
           <div className="flex items-center justify-between gap-2">
             <button 
               onClick={() => {setMode('menu'); setCurrentLesson(null);}} 
               className="text-slate-600 hover:text-blue-600 flex items-center gap-1 font-semibold text-xs bg-white hover:bg-blue-50 px-2 py-1 rounded-md border border-slate-200 transition-colors"
             >
               ⬅ Trang chủ
             </button>
             <div className="flex items-center gap-1.5">
               <span className="text-[11px] font-bold text-slate-400 bg-slate-200/60 px-1.5 py-0.5 rounded-full">
                 {LESSONS.length} bài
               </span>
               <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 bg-white border border-slate-200 hover:border-blue-300 rounded-lg text-xs transition-all flex items-center justify-center shadow-2xs group"
                  title="Thu gọn danh sách bài học"
                >
                  <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 text-slate-600 group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                </button>
             </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-2.5 custom-scrollbar min-w-[16rem]">
          {Object.entries(groupedLessons).map(([groupTitle, lessons]) => (
            <div key={groupTitle} className="space-y-1">
              <div className="px-1.5 py-0.5 text-[11px] font-bold text-blue-600 uppercase tracking-wide border-l-2 border-blue-500 bg-blue-50/40 rounded-r">
                {groupTitle}
              </div>
              <div className="space-y-0.5">
                {lessons.map(lesson => {
                  const isSelected = currentLesson?.id === lesson.id;
                  const lessonNumMatch = lesson.title.match(/Bài\s*(\d+)/i);
                  const lessonNum = lessonNumMatch ? lessonNumMatch[1] : '';
                  const rawName = lesson.title.includes(':') ? lesson.title.split(':')[1].trim() : lesson.title;

                  return (
                    <button
                      key={lesson.id}
                      onClick={() => handleLessonSelect(lesson)}
                      className={`w-full text-left px-2 py-1.5 rounded-md transition-all text-xs flex items-center justify-between gap-1.5 group ${
                        isSelected 
                          ? 'bg-blue-600 text-white font-bold shadow-xs' 
                          : 'bg-white hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        {lessonNum && (
                          <span className={`w-5 h-4 text-[10px] font-bold rounded flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-700'
                          }`}>
                            {lessonNum}
                          </span>
                        )}
                        <span className="truncate">
                          {rawName || lesson.title}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="text-[10px] text-white shrink-0">▶</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative bg-slate-50/60 flex flex-col overflow-y-auto min-w-0">
        {/* Toggle Button to reopen sidebar when collapsed */}
        {!isSidebarOpen && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            title="Mở danh sách bài học"
            className="absolute top-3 left-3 z-30 p-2 bg-white/95 hover:bg-blue-50 text-slate-600 hover:text-blue-600 border border-slate-200 shadow-md hover:shadow-lg rounded-lg transition-all backdrop-blur-md group"
          >
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        )}
        {currentLesson ? (
          <TypingArea 
            key={`${currentLesson.id}-${retryCount}`}
            lesson={currentLesson}
            inputMethod={inputMethod}
            onComplete={handleLessonComplete} 
            onExit={() => setCurrentLesson(null)}
          />
        ) : (
          /* Minimal Lesson Overview Grid */
          <div className="p-3 sm:p-4 max-w-6xl mx-auto w-full space-y-2.5">
            {Object.entries(groupedLessons).map(([groupTitle, lessons]) => (
              <div key={groupTitle} className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                <h3 className="text-xs font-extrabold text-blue-600 uppercase tracking-wider flex items-center gap-1.5 mb-2 pb-1 border-b border-slate-100">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  {groupTitle}
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
                  {lessons.map(lesson => {
                    const lessonNumMatch = lesson.title.match(/Bài\s*(\d+)/i);
                    const lessonNum = lessonNumMatch ? lessonNumMatch[1] : '';
                    const rawName = lesson.title.includes(':') ? lesson.title.split(':')[1].trim() : lesson.title;

                    return (
                      <button
                        key={lesson.id}
                        onClick={() => handleLessonSelect(lesson)}
                        title={lesson.title}
                        className="px-2.5 py-2 rounded-lg border border-slate-200/90 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/70 transition-all text-left group flex items-center gap-2 min-w-0"
                      >
                        <span className="w-5 h-5 text-[10px] font-extrabold text-blue-600 bg-blue-100/70 group-hover:bg-blue-600 group-hover:text-white rounded flex items-center justify-center shrink-0 transition-colors">
                          {lessonNum || lesson.id}
                        </span>
                        <span className="font-bold text-xs text-slate-700 group-hover:text-blue-700 truncate">
                          {rawName || lesson.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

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

      {/* Header - Only show in Menu or if needed globally, but hidden in game, practice mode, and active lesson mode if desire full screen focus */}
      {mode !== 'game' && mode !== 'practice' && !(mode === 'lessons' && currentLesson) && (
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

      {/* Main Content: Remove top padding in game/practice/lesson mode to prevent white gap */}
      <main className={`flex-1 ${mode === 'game' || mode === 'practice' || (mode === 'lessons' && currentLesson) ? 'p-0' : ''}`}>
        {mode === 'menu' && renderMainMenu()}
        {mode === 'lessons' && renderLessonsView()}
        {mode === 'game' && <div className="h-full">{renderGameView()}</div>}
        {mode === 'practice' && <VietnamesePractice onBack={() => setMode('menu')} />}
      </main>

      {/* Hide reference panel in game and practice mode */}
      {mode !== 'game' && mode !== 'practice' && (
        <ReferencePanel mode={inputMethod} onModeChange={setInputMethod} />
      )}
      
      <GuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
};

export default App;
