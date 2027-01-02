import { LESSONS } from '../constants';

export interface LessonProgress {
  passed: string[];
  streak: number;
  lastDay: number;
}

const key = 'go10ngon.lessonProgress.v1';

// Count calendar days in the student's own time zone.
function today() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

export function readProgress(): LessonProgress {
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(data?.passed)) {
      const passed = LESSONS.filter(l => data.passed.includes(l.id)).map(l => l.id);
      const recent = [today(), today() - 1].includes(data.lastDay);
      const streak = recent && Number.isInteger(data.streak) ? data.streak : 0;
      return { passed, streak, lastDay: data.lastDay };
    }
  } catch { /* Storage may be unavailable in a private browser. */ }
  return { passed: [], streak: 0, lastDay: 0 };
}

export function passLesson(progress: LessonProgress, id: string): LessonProgress {
  const lastDay = today();
  const daysSince = lastDay - progress.lastDay;
  return {
    lastDay,
    streak: daysSince === 0 ? progress.streak : daysSince === 1 ? progress.streak + 1 : 1,
    passed: progress.passed.includes(id) ? progress.passed : [...progress.passed, id],
  };
}

export function saveProgress(progress: LessonProgress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch { /* Keep the session playable without persistent storage. */ }
}
