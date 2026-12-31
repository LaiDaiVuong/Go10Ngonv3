import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PRACTICE_TEXTS } from '../constants';
import { PracticeText } from '../types';

interface VietnamesePracticeProps {
  onBack: () => void;
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Vừa',
  hard: 'Khó',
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

  const categories = useMemo(() => {
    const cats = Array.from(new Set(PRACTICE_TEXTS.map((t) => t.category)));
    return ['all', ...cats];
  }, []);

  const filteredTexts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRACTICE_TEXTS.filter((t) => {
      const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
      const matchSearch =
        q === '' ||
        t.title.toLowerCase().includes(q) ||
        (t.author && t.author.toLowerCase().includes(q)) ||
        t.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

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
        setTimeElapsed((t) => t + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isFinished]);

  useEffect(() => {
    if (activeCharRef.current && scrollRef.current) {
      activeCharRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }
  }, [input.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;

    if (!isRunning && val.length === 1 && !isFinished) {
      setIsRunning(true);
    }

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
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  };

  const handleSelectText = (text: PracticeText) => {
    setSelectedText(text);
    resetPractice();
  };

  const handleNextText = () => {
    const currentIndex = PRACTICE_TEXTS.findIndex((t) => t.id === selectedText.id);
    const nextIndex = (currentIndex + 1) % PRACTICE_TEXTS.length;
    handleSelectText(PRACTICE_TEXTS[nextIndex]);
  };

  const handlePrevText = () => {
    const currentIndex = PRACTICE_TEXTS.findIndex((t) => t.id === selectedText.id);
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
    xlarge: 'text-3xl leading-loose',
  }[fontSize];

  const groupedEntries = Object.entries(groupedTexts) as [string, PracticeText[]][];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-800 relative select-none">
      {/* Compact Collapsible Sidebar */}
      <aside
        className={`${
          isSidebarOpen
            ? 'w-72 border-r border-slate-200 opacity-100'
            : 'w-0 border-none opacity-0 pointer-events-none'
        } bg-white flex flex-col z-20 shrink-0 transition-all duration-200 ease-out overflow-hidden`}
      >
        <div className="p-3 border-b border-slate-100 min-w-[18rem] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 transition-colors whitespace-nowrap cursor-pointer"
            >
              ← Trang chủ
            </button>

            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Thu gọn danh sách"
              aria-label="Thu gọn danh sách bài văn"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>

          <div className="relative">
            <svg
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
              />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài văn..."
              className="w-full text-xs bg-slate-50 pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:bg-white focus:border-orange-400 text-slate-700 placeholder:text-slate-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-0.5 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              const label = cat === 'all' ? 'Tất cả' : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-4 min-w-[18rem]">
          {groupedEntries.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs font-medium">
              Không tìm thấy bài văn phù hợp.
            </div>
          ) : (
            groupedEntries.map(([category, texts]) => (
              <div key={category} className="space-y-1">
                <div className="px-2 py-0.5 text-[11px] font-bold text-slate-400 flex items-center justify-between">
                  <span className="truncate">{category}</span>
                  <span className="tabular-nums shrink-0">{texts.length}</span>
                </div>

                <div className="space-y-0.5">
                  {texts.map((text) => {
                    const isSelected = selectedText.id === text.id;
                    const diffLabel = DIFFICULTY_LABELS[text.difficulty || 'medium'];
                    const words = text.content.trim().split(/\s+/).filter(Boolean).length;

                    return (
                      <button
                        key={text.id}
                        type="button"
                        onClick={() => handleSelectText(text)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex flex-col gap-0.5 cursor-pointer ${
                          isSelected
                            ? 'bg-orange-500 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-bold text-xs leading-snug truncate">
                          {text.title}
                        </div>
                        <div
                          className={`text-[11px] flex items-center gap-1.5 tabular-nums ${
                            isSelected ? 'text-orange-100' : 'text-slate-400'
                          }`}
                        >
                          <span>{words} từ</span>
                          <span aria-hidden="true">·</span>
                          <span>{diffLabel}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Typing Workspace */}
      <div className="flex-1 relative flex flex-col h-full overflow-hidden min-w-0">
        {/* Clean Single-Row Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                title="Mở danh sách bài văn"
                aria-label="Mở danh sách bài văn"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}

            <div className="min-w-0">
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base truncate leading-tight">
                {selectedText.title}
              </h2>
              <div className="text-[11px] text-slate-400 font-medium truncate">
                {selectedText.category}
                {selectedText.author ? ` · ${selectedText.author}` : ''}
                {` · ${wordCount} từ`}
              </div>
            </div>
          </div>

          {/* Unboxed Inline Live Metrics */}
          <div className="hidden md:flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
            <div className="flex items-baseline gap-1">
              <span className="text-slate-400 font-sans font-medium">Thời gian</span>
              <span className="text-slate-800 font-bold text-sm">{formatTime(timeElapsed)}</span>
            </div>
            <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className="text-blue-600 font-bold text-sm">{wpmVal}</span>
              <span className="text-slate-400 font-sans text-[11px]">WPM</span>
            </div>
            <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className={`font-bold text-sm ${accuracyVal < 90 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {accuracyVal}%
              </span>
              <span className="text-slate-400 font-sans text-[11px]">đúng</span>
            </div>
            <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className="text-orange-600 font-bold text-sm">{progressVal}%</span>
            </div>
          </div>

          {/* Compact Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden lg:flex items-center bg-slate-100 rounded-lg p-0.5">
              {(['normal', 'large', 'xlarge'] as const).map((sz, idx) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    fontSize === sz
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={idx === 0 ? 'Cỡ chữ vừa' : idx === 1 ? 'Cỡ chữ lớn' : 'Cỡ chữ rất lớn'}
                >
                  {idx === 0 ? 'A' : idx === 1 ? 'A+' : 'A++'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetPractice}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-lg font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
              title="Làm lại bài này"
            >
              ↺ <span className="hidden sm:inline">Làm lại</span>
            </button>

            <button
              type="button"
              onClick={handlePrevText}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-lg font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
              title="Bài trước"
              aria-label="Bài trước"
            >
              ◀
            </button>

            <button
              type="button"
              onClick={handleNextText}
              className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
              title="Bài tiếp theo"
            >
              Tiếp ▶
            </button>
          </div>
        </header>

        {/* Thin Progress Indicator */}
        <div className="w-full bg-slate-200/70 h-1 shrink-0">
          <div
            className="bg-orange-500 h-1 transition-all duration-200 ease-out"
            style={{ width: `${progressVal}%` }}
          />
        </div>

        {/* Clean Split Typing Canvas */}
        <div className="flex flex-1 flex-col md:flex-row overflow-hidden p-4 gap-4 max-w-7xl mx-auto w-full">
          {/* Left: Sample Text */}
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-5 py-2.5 border-b border-slate-100 flex justify-between items-center shrink-0">
              <span className="text-xs font-bold text-slate-500">Văn bản mẫu</span>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {input.length}/{selectedText.content.length}
              </span>
            </div>

            <div
              ref={scrollRef}
              className={`flex-1 p-5 sm:p-6 overflow-y-auto font-mono whitespace-pre-wrap select-none font-semibold ${fontClasses}`}
            >
              {selectedText.content.split('').map((char, idx) => {
                const isTyped = idx < input.length;
                const isCorrect = isTyped && input[idx] === char;
                const isCurrent = idx === input.length;

                let style = 'text-slate-400';
                if (isTyped) {
                  style = isCorrect
                    ? 'text-slate-900 bg-emerald-50/70'
                    : 'bg-rose-100 text-rose-700 rounded';
                } else if (isCurrent) {
                  style = 'bg-orange-500 text-white rounded px-0.5';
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

          {/* Right: Typing Input */}
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 focus-within:border-orange-400 flex flex-col overflow-hidden relative transition-colors">
            <div className="px-5 py-2.5 border-b border-slate-100 flex justify-between items-center shrink-0">
              <span className="text-xs font-bold text-slate-500">Khu vực gõ</span>
              <span className="text-xs font-medium text-slate-400">
                {isFinished ? 'Hoàn thành' : isRunning ? 'Đang gõ' : 'Sẵn sàng'}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              className={`flex-1 w-full h-full p-5 sm:p-6 font-mono resize-none outline-none text-slate-900 bg-white placeholder:text-slate-300 font-medium ${fontClasses}`}
              placeholder="Nhấp vào đây và bắt đầu gõ..."
              autoFocus
              spellCheck="false"
              autoComplete="off"
              disabled={isFinished}
            />

            {/* Clean Completion Overlay */}
            {isFinished && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex items-center justify-center flex-col z-20 p-6 text-center">
                <h3 className="text-2xl font-extrabold text-slate-900 mb-1">
                  Hoàn Thành Bài Văn
                </h3>
                <p className="text-slate-500 font-medium text-sm mb-6">
                  {selectedText.title}
                </p>

                <div className="flex items-center justify-center gap-6 mb-7 font-mono tabular-nums">
                  <div>
                    <div className="text-xs text-slate-400 font-sans">Tốc độ</div>
                    <div className="text-2xl font-extrabold text-blue-600">
                      {wpmVal} <span className="text-xs font-sans">WPM</span>
                    </div>
                  </div>
                  <span className="h-8 w-px bg-slate-200" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-slate-400 font-sans">Chính xác</div>
                    <div className="text-2xl font-extrabold text-emerald-600">{accuracyVal}%</div>
                  </div>
                  <span className="h-8 w-px bg-slate-200" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-slate-400 font-sans">Thời gian</div>
                    <div className="text-2xl font-extrabold text-slate-800">
                      {formatTime(timeElapsed)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={resetPractice}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                  >
                    ↺ Làm lại
                  </button>
                  <button
                    type="button"
                    onClick={handleNextText}
                    className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-sm transition-colors cursor-pointer"
                  >
                    Bài tiếp theo →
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
