import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PRACTICE_TEXTS } from '../constants';
import { PracticeText } from '../types';

interface VietnamesePracticeProps {
  onBack: () => void;
}

const DIFFICULTY_MAP: Record<string, { label: string; bg: string; text: string }> = {
  easy: { label: 'Dễ', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'text-emerald-600' },
  medium: { label: 'Vừa', bg: 'bg-blue-50 text-blue-700 border-blue-200', text: 'text-blue-600' },
  hard: { label: 'Khó', bg: 'bg-amber-50 text-amber-700 border-amber-200', text: 'text-amber-600' }
};

const VietnamesePractice: React.FC<VietnamesePracticeProps> = ({ onBack }) => {
  const [selectedText, setSelectedText] = useState<PracticeText>(PRACTICE_TEXTS[0]);
  const [input, setInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0); // in seconds
  const [isFinished, setIsFinished] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');
  
  const timerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeCharRef = useRef<HTMLSpanElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Extract unique categories
  const categories = useMemo(() => {
    const cats = Array.from(new Set(PRACTICE_TEXTS.map(t => t.category)));
    return ['all', ...cats];
  }, []);

  // Filter texts based on category and search query
  const filteredTexts = useMemo(() => {
    return PRACTICE_TEXTS.filter(t => {
      const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
      const matchSearch = searchQuery.trim() === '' || 
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.author && t.author.toLowerCase().includes(searchQuery.toLowerCase())) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Group filtered texts by category
  const groupedTexts = useMemo(() => {
    return filteredTexts.reduce((acc, text) => {
      if (!acc[text.category]) {
        acc[text.category] = [];
      }
      acc[text.category].push(text);
      return acc;
    }, {} as Record<string, PracticeText[]>);
  }, [filteredTexts]);

  useEffect(() => {
    if (isRunning && !isFinished) {
        timerRef.current = window.setInterval(() => {
            setTimeElapsed(t => t + 1);
        }, 1000);
    }
    return () => {
        if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isFinished]);

  // Auto-scroll sample text view to keep active typing point visible
  useEffect(() => {
    if (activeCharRef.current && scrollRef.current) {
      activeCharRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest'
      });
    }
  }, [input.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      
      // Start timer on first typed character
      if (!isRunning && val.length === 1 && !isFinished) {
          setIsRunning(true);
      }

      // Check completion
      if (val.length >= selectedText.content.length) {
          setIsFinished(true);
          setIsRunning(false);
          setInput(val.substring(0, selectedText.content.length));
          if (timerRef.current) clearInterval(timerRef.current);
          return;
      }

      setInput(val);
  };

  const calculateWPM = () => {
      if (timeElapsed === 0 || input.length === 0) return 0;
      const words = input.trim().split(/\s+/).filter(Boolean).length;
      return Math.round((words / timeElapsed) * 60);
  };

  const calculateAccuracy = () => {
      if (input.length === 0) return 100;
      let errors = 0;
      for (let i = 0; i < input.length; i++) {
          if (input[i] !== selectedText.content[i]) errors++;
      }
      return Math.max(0, Math.round(100 - (errors / input.length) * 100));
  };

  const calculateProgress = () => {
      if (!selectedText.content.length) return 0;
      return Math.min(100, Math.round((input.length / selectedText.content.length) * 100));
  };

  const resetPractice = () => {
      setInput('');
      setTimeElapsed(0);
      setIsRunning(false);
      setIsFinished(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
  };

  const handleSelectText = (text: PracticeText) => {
      setSelectedText(text);
      resetPractice();
  };

  const handleNextText = () => {
      const currentIndex = PRACTICE_TEXTS.findIndex(t => t.id === selectedText.id);
      const nextIndex = (currentIndex + 1) % PRACTICE_TEXTS.length;
      handleSelectText(PRACTICE_TEXTS[nextIndex]);
  };

  const handlePrevText = () => {
      const currentIndex = PRACTICE_TEXTS.findIndex(t => t.id === selectedText.id);
      const prevIndex = (currentIndex - 1 + PRACTICE_TEXTS.length) % PRACTICE_TEXTS.length;
      handleSelectText(PRACTICE_TEXTS[prevIndex]);
  };

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const accuracyVal = calculateAccuracy();
  const wpmVal = calculateWPM();
  const progressVal = calculateProgress();
  const wordCount = selectedText.content.trim().split(/\s+/).filter(Boolean).length;

  const fontClasses = {
    normal: 'text-lg leading-relaxed',
    large: 'text-2xl leading-loose',
    xlarge: 'text-3xl leading-loose'
  }[fontSize];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100 text-slate-800 relative select-none">
        
        {/* --- SIDEBAR: PRACTICE TEXT LIST (COLLAPSIBLE) --- */}
        <div 
          className={`${
            isSidebarOpen ? 'w-72 sm:w-80 border-r border-slate-200/90 opacity-100' : 'w-0 border-none opacity-0 pointer-events-none'
          } bg-white flex flex-col z-20 shrink-0 transition-all duration-300 ease-in-out overflow-hidden relative shadow-md`}
        >
          {/* Sidebar Top Header */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/80 min-w-[18rem] shrink-0">
             <div className="flex items-center justify-between gap-2 mb-2.5">
               <button 
                 onClick={onBack} 
                 className="text-slate-600 hover:text-orange-600 flex items-center gap-1.5 font-bold text-xs bg-white hover:bg-orange-50 px-2.5 py-1.5 rounded-lg border border-slate-200 transition-colors shadow-2xs"
               >
                 <span>⬅</span> Menu chính
               </button>
               
               <div className="flex items-center gap-1.5">
                 <span className="text-[11px] font-extrabold text-orange-600 bg-orange-100/70 px-2 py-0.5 rounded-full border border-orange-200/60">
                   {PRACTICE_TEXTS.length} bài văn
                 </span>
                 <button
                    onClick={() => setIsSidebarOpen(false)}
                    className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-orange-50 bg-white border border-slate-200 hover:border-orange-300 rounded-lg text-xs transition-all flex items-center justify-center shadow-2xs group"
                    title="Thu gọn danh sách"
                  >
                    <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 text-slate-600 group-hover:text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                    </svg>
                  </button>
               </div>
             </div>

             {/* Search Box */}
             <div className="relative">
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm bài văn, tác giả..."
                  className="w-full text-xs bg-white pl-7 pr-7 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 text-slate-700 placeholder:text-slate-400 transition-all"
                />
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-0.5"
                  >
                    ✕
                  </button>
                )}
             </div>

             {/* Category Filter Pills */}
             <div className="flex gap-1 overflow-x-auto mt-2 pb-0.5 custom-scrollbar">
                {categories.map(cat => {
                  const isCatSelected = selectedCategory === cat;
                  const label = cat === 'all' ? 'Tất cả' : cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap transition-all ${
                        isCatSelected 
                          ? 'bg-orange-500 text-white shadow-2xs' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
             </div>
          </div>

          {/* Text List Grouped */}
          <div className="flex-1 overflow-y-auto p-2 space-y-3 custom-scrollbar min-w-[18rem]">
            {Object.keys(groupedTexts).length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium">
                Không tìm thấy bài văn phù hợp.
              </div>
            ) : (
              Object.entries(groupedTexts).map(([category, texts]) => (
                <div key={category} className="space-y-1">
                  <div className="px-2 py-1 text-[11px] font-extrabold text-orange-600 uppercase tracking-wide flex items-center justify-between border-l-2 border-orange-500 bg-orange-50/50 rounded-r">
                    <span className="truncate">{category}</span>
                    <span className="text-[10px] text-slate-400 font-semibold shrink-0">({texts.length})</span>
                  </div>

                  <div className="space-y-1">
                    {texts.map(text => {
                      const isSelected = selectedText.id === text.id;
                      const diffInfo = DIFFICULTY_MAP[text.difficulty || 'medium'];
                      const words = text.content.trim().split(/\s+/).filter(Boolean).length;

                      return (
                        <button
                          key={text.id}
                          onClick={() => handleSelectText(text)}
                          className={`w-full text-left p-2.5 rounded-xl transition-all flex flex-col gap-1 border group relative ${
                            isSelected 
                              ? 'bg-orange-500 text-white border-orange-600 shadow-sm' 
                              : 'bg-white hover:bg-orange-50/70 text-slate-700 border-slate-100 hover:border-orange-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="font-bold text-xs leading-snug line-clamp-1 flex-1">
                              {text.title}
                            </div>
                            {isSelected ? (
                              <span className="text-[10px] bg-white/20 text-white font-bold px-1 rounded shrink-0">
                                Đang chọn ▶
                              </span>
                            ) : (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${diffInfo.bg}`}>
                                {diffInfo.label}
                              </span>
                            )}
                          </div>

                          <div className={`text-[10px] flex items-center justify-between gap-1 ${isSelected ? 'text-orange-100' : 'text-slate-400'}`}>
                            <span className="truncate">{text.author ? `Tác giả: ${text.author}` : text.category}</span>
                            <span className="font-mono shrink-0">{words} từ</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* --- MAIN WORKSPACE AREA --- */}
        <div className="flex-1 relative flex flex-col h-full overflow-hidden min-w-0 bg-slate-50/90">
            
            {/* Top Toolbar / Stats Header */}
            <div className="bg-white border-b border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs z-10">
                 {/* Left: Open Sidebar Button & Current Text Title */}
                 <div className="flex items-center gap-2.5 min-w-0">
                     {!isSidebarOpen && (
                       <button
                         onClick={() => setIsSidebarOpen(true)}
                         className="p-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-2xs"
                         title="Mở danh sách bài văn"
                       >
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                         </svg>
                         <span className="hidden sm:inline text-[11px]">Danh sách ({PRACTICE_TEXTS.length})</span>
                       </button>
                     )}

                     <div className="min-w-0">
                         <div className="flex items-center gap-2">
                             <h2 className="font-extrabold text-slate-800 text-base sm:text-lg truncate">
                                {selectedText.title}
                             </h2>
                             {selectedText.author && (
                               <span className="hidden md:inline-block text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                                 {selectedText.author}
                                </span>
                             )}
                         </div>
                         <div className="text-[10px] text-slate-400 font-medium truncate">
                            {selectedText.category} • {wordCount} từ ({selectedText.content.length} ký tự)
                         </div>
                     </div>
                 </div>

                 {/* Center: Live Performance Metrics */}
                 <div className="flex items-center gap-2 sm:gap-4 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80 font-mono shadow-2xs">
                     {/* Time */}
                     <div className="flex flex-col items-center px-1.5">
                         <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Thời gian</span>
                         <span className="text-slate-800 font-bold text-sm sm:text-base">{formatTime(timeElapsed)}</span>
                     </div>
                     <div className="h-6 w-px bg-slate-200"></div>

                     {/* Speed */}
                     <div className="flex flex-col items-center px-1.5">
                         <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Tốc độ</span>
                         <span className="text-blue-600 font-bold text-sm sm:text-base">{wpmVal} <span className="text-[10px] font-sans">WPM</span></span>
                     </div>
                     <div className="h-6 w-px bg-slate-200"></div>

                     {/* Accuracy */}
                     <div className="flex flex-col items-center px-1.5">
                         <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Chính xác</span>
                         <span className={`font-bold text-sm sm:text-base ${accuracyVal < 90 ? 'text-red-500' : 'text-emerald-600'}`}>
                           {accuracyVal}%
                         </span>
                     </div>
                     <div className="h-6 w-px bg-slate-200"></div>

                     {/* Progress */}
                     <div className="flex flex-col items-center px-1.5 min-w-[3.5rem]">
                         <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Tiến độ</span>
                         <span className="text-orange-500 font-bold text-sm sm:text-base">{progressVal}%</span>
                     </div>
                 </div>

                 {/* Right: Quick Action Controls */}
                 <div className="flex items-center gap-1.5">
                     {/* Font Size Selector */}
                     <div className="hidden lg:flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                        <button 
                          onClick={() => setFontSize('normal')} 
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${fontSize === 'normal' ? 'bg-white shadow-2xs text-slate-800' : 'text-slate-500'}`}
                          title="Cỡ chữ vừa"
                        >
                          A
                        </button>
                        <button 
                          onClick={() => setFontSize('large')} 
                          className={`px-1.5 py-0.5 rounded text-xs font-bold ${fontSize === 'large' ? 'bg-white shadow-2xs text-slate-800' : 'text-slate-500'}`}
                          title="Cỡ chữ lớn"
                        >
                          A+
                        </button>
                        <button 
                          onClick={() => setFontSize('xlarge')} 
                          className={`px-1.5 py-0.5 rounded text-sm font-bold ${fontSize === 'xlarge' ? 'bg-white shadow-2xs text-slate-800' : 'text-slate-500'}`}
                          title="Cỡ chữ rất lớn"
                        >
                          A++
                        </button>
                     </div>

                     <button 
                       onClick={resetPractice} 
                       className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs transition-colors flex items-center gap-1 shadow-2xs border border-slate-200" 
                       title="Làm lại bài này"
                     >
                        <span>↺</span> <span className="hidden sm:inline">Làm lại</span>
                     </button>
                     
                     <button 
                       onClick={handlePrevText} 
                       className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs transition-colors flex items-center gap-1 shadow-2xs border border-slate-200" 
                       title="Bài trước"
                     >
                        <span>◀</span> <span className="hidden md:inline">Trước</span>
                     </button>

                     <button 
                       onClick={handleNextText} 
                       className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-xs transition-all flex items-center gap-1 shadow-xs" 
                       title="Chuyển bài tiếp theo"
                     >
                        <span>Tiếp</span> <span>▶</span>
                     </button>
                 </div>
            </div>

            {/* Progress Bar Line */}
            <div className="w-full bg-slate-200 h-1">
                <div 
                  className="bg-orange-500 h-1 transition-all duration-200 ease-out"
                  style={{ width: `${progressVal}%` }}
                />
            </div>
            
            {/* Split Screen Workspace */}
            <div className="flex flex-1 flex-col md:flex-row overflow-hidden p-3 sm:p-4 gap-3 sm:gap-4 max-w-[100rem] mx-auto w-full">
                
                {/* Left Panel: Target Sample Text */}
                <div className="flex-1 bg-white rounded-2xl shadow-sm border-2 border-slate-200 flex flex-col overflow-hidden relative">
                    <div className="bg-slate-50/90 px-4 py-2 border-b border-slate-200 flex justify-between items-center shrink-0">
                        <div className="flex items-center gap-2">
                           <span className="text-sm">📄</span>
                           <span className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">Văn bản mẫu</span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 font-semibold">
                           {input.length} / {selectedText.content.length} ký tự
                        </span>
                    </div>
                    
                    <div 
                      ref={scrollRef}
                      className={`flex-1 p-5 sm:p-6 overflow-y-auto font-mono whitespace-pre-wrap select-none font-semibold ${fontClasses} custom-scrollbar`}
                    >
                        {selectedText.content.split('').map((char, idx) => {
                            const isTyped = idx < input.length;
                            const isCorrect = isTyped && input[idx] === char;
                            const isCurrent = idx === input.length;

                            let style = "text-slate-400";
                            if (isTyped) {
                                style = isCorrect ? "text-slate-900 bg-emerald-50/60" : "bg-red-200 text-red-700 rounded-xs";
                            } else if (isCurrent) {
                                style = "bg-orange-500 text-white animate-pulse rounded px-0.5 shadow-sm ring-2 ring-orange-300";
                            }

                            return (
                                <span 
                                    key={idx} 
                                    ref={isCurrent ? activeCharRef : null}
                                    className={`${style} transition-colors duration-75`}
                                >
                                    {char}
                                </span>
                            );
                        })}
                    </div>
                </div>

                {/* Right Panel: Typing Input Area */}
                <div className="flex-1 bg-white rounded-2xl shadow-sm border-2 border-orange-200/90 flex flex-col overflow-hidden relative focus-within:border-orange-400 transition-colors">
                     <div className="bg-orange-50/80 px-4 py-2 border-b border-orange-100 flex justify-between items-center shrink-0">
                        <div className="flex items-center gap-2">
                           <span className="text-sm">⌨️</span>
                           <span className="font-extrabold text-xs text-orange-800 uppercase tracking-wider">Khu vực gõ phím</span>
                        </div>
                        <span className="text-[10px] text-orange-600 font-semibold bg-orange-100/60 px-2 py-0.5 rounded-full">
                           {isFinished ? 'Đã hoàn thành' : isRunning ? 'Đang gõ...' : 'Sẵn sàng'}
                        </span>
                    </div>
                    <textarea 
                        ref={textareaRef}
                        value={input}
                        onChange={handleInputChange}
                        className={`flex-1 w-full h-full p-5 sm:p-6 font-mono resize-none outline-none text-slate-900 bg-white placeholder:text-slate-300 font-medium ${fontClasses} custom-scrollbar`}
                        placeholder="Nhấp vào đây và bắt đầu gõ văn bản..."
                        autoFocus
                        spellCheck="false"
                        autoComplete="off"
                        disabled={isFinished}
                    />
                    
                    {/* Completion Modal Overlay */}
                    {isFinished && (
                        <div className="absolute inset-0 bg-white/95 backdrop-blur-md flex items-center justify-center flex-col z-20 animate-in fade-in p-6 text-center">
                            <div className="text-6xl mb-3 animate-bounce">🎉</div>
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-1">Xuất Sắc! Hoàn Thành Bài Văn!</h3>
                            <p className="text-slate-500 font-medium text-xs sm:text-sm mb-5">
                                Em đã hoàn thành bài <span className="font-bold text-orange-600">"{selectedText.title}"</span>.
                            </p>

                            {/* Performance Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg w-full mb-6 font-mono">
                                <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                                    <div className="text-[10px] font-bold text-blue-500 uppercase">Tốc độ</div>
                                    <div className="text-2xl font-bold text-blue-700">{wpmVal} <span className="text-xs">WPM</span></div>
                                </div>
                                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                                    <div className="text-[10px] font-bold text-emerald-500 uppercase">Chính xác</div>
                                    <div className="text-2xl font-bold text-emerald-700">{accuracyVal}%</div>
                                </div>
                                <div className="bg-orange-50 p-3 rounded-xl border border-orange-100">
                                    <div className="text-[10px] font-bold text-orange-500 uppercase">Thời gian</div>
                                    <div className="text-2xl font-bold text-orange-700">{formatTime(timeElapsed)}</div>
                                </div>
                                <div className="bg-purple-50 p-3 rounded-xl border border-purple-100">
                                    <div className="text-[10px] font-bold text-purple-500 uppercase">Số từ</div>
                                    <div className="text-2xl font-bold text-purple-700">{wordCount}</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <button 
                                  onClick={resetPractice} 
                                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm shadow-sm transition-transform hover:scale-105"
                                >
                                    ↺ Luyện tập lại
                                </button>
                                <button 
                                  onClick={handleNextText} 
                                  className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-sm shadow-md transition-transform hover:scale-105 flex items-center gap-1.5"
                                >
                                    Bài tiếp theo ➔
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    </div>
  );
};

export default VietnamesePractice;
