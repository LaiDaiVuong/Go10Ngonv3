export type WordMode = 'vi_no_accent' | 'vi_accent' | 'en';
export type DifficultyLevel = 'very_easy' | 'easy' | 'normal' | 'hard' | 'extreme';

// Curated word pools segmented by mode and length/complexity
// 100% single words (no spaces) for Very Easy & quick targets
const VI_NO_ACCENT_SHORT = [
  'sao', 'bay', 'tia', 'lua', 'gio', 'may', 'troi', 'bien', 'nui', 'dat',
  'anh', 'den', 'xanh', 'vang', 'tim', 'bac', 'kim', 'ngoc', 'song', 'phao',
  'ten', 'ban', 'chay', 'nhanh', 'cao', 'xa', 'sau', 'manh', 'ben', 'vung',
  'khoa', 'muc', 'tieu', 'khi', 'nang', 'luc', 'sieu', 'toc', 'quay', 'xoay',
  'phim', 'ngon', 'go', 'chuan', 'dung', 'diem', 'tang', 'cap', 'khien', 'giap',
  'vong', 'ham', 'cua', 'cong', 'duong', 'tram', 'tau', 'canh', 'duoi', 'dong',
  'hoa', 'la', 'cay', 'song', 'suoi', 'mua', 'nang', 'dem', 'ngay', 'sang',
  'toi', 'lanh', 'am', 'nong', 'mat', 'em', 'vui', 'dep', 'tot', 'hay',
];

const VI_NO_ACCENT_MEDIUM = [
  'vu tru', 'thien ha', 'ngan ha', 'anh sang', 'chien co', 'phi thuyen',
  'sao bang', 'mat troi', 'mat trang', 'hanh tinh', 'tinh van', 'thien thach',
  'nang luong', 'toc do', 'chinh xac', 'phan xa', 'dot pha', 'bao ve',
  'tan cong', 'chien thang', 'khien nang', 'tia laser', 'song xung', 'sieu toc',
  'khong gian', 'ky nguyen', 'tuong lai', 'khoi hanh', 'vuot troi', 'but pha',
  'bao tu', 'dai ngan', 'lo den', 'quy dao', 'tram vu', 'anh kim',
  'canh sat', 'hoa luc', 'dai bac', 'tinh cau', 'nhiet hach', 'phan luc',
  'tam nhin', 'muc tieu', 'tuyen duong', 'duong ham', 'anh chieu', 'tia chop',
];

const VI_NO_ACCENT_HARD = [
  'chien co sieu toc', 'ham anh sang', 'bao thien thach', 'khien nang luong',
  'lo phan ung', 'song xung kich', 'vuot toc do', 'tinh van ruc ro',
  'phi thuyen chien dau', 'trung tam chi huy', 'dai ngan ha', 'quy dao hanh tinh',
  'sieu tan tinh', 'tia plasma xanh', 'cong khong gian', 'nhay buoc luong tu',
  'phan luc hat nhan', 'vanh dai thien thach', 'chien ham khong lo', 'giai phong nang luong',
  'tu truong bao ve', 'radar dinh vi', 'khoa muc tieu', 'bao hoa luc',
];

const VI_ACCENT_SHORT = [
  'sao', 'bay', 'tia', 'lửa', 'gió', 'mây', 'trời', 'biển', 'núi', 'đất',
  'ánh', 'đèn', 'xanh', 'vàng', 'tím', 'bạc', 'ngọc', 'sóng', 'pháo', 'tên',
  'bắn', 'chạy', 'nhanh', 'cao', 'sâu', 'mạnh', 'bền', 'vững', 'khóa', 'khí',
  'lực', 'siêu', 'tốc', 'quay', 'xoay', 'phím', 'ngón', 'gõ', 'chuẩn', 'đúng',
  'điểm', 'tăng', 'cấp', 'khiên', 'giáp', 'vòng', 'hầm', 'cổng', 'đường', 'trạm',
  'tàu', 'cánh', 'đuôi', 'đỉnh', 'sấm', 'chớp', 'đêm', 'sáng', 'rực', 'cháy',
];

const VI_ACCENT_MEDIUM = [
  'vũ trụ', 'thiên hà', 'ngân hà', 'ánh sáng', 'chiến cơ', 'phi thuyền',
  'sao băng', 'mặt trời', 'mặt trăng', 'hành tinh', 'tinh vân', 'thiên thạch',
  'năng lượng', 'tốc độ', 'chính xác', 'phản xạ', 'đột phá', 'bảo vệ',
  'tấn công', 'chiến thắng', 'tia chớp', 'xung kích', 'siêu tốc', 'không gian',
  'kỷ nguyên', 'tương lai', 'khởi hành', 'vượt trội', 'bứt phá', 'bão từ',
  'hố đen', 'quỹ đạo', 'tinh cầu', 'nhiệt hạch', 'phản lực', 'tầm nhìn',
  'mục tiêu', 'đường hầm', 'phượng hoàng', 'hỏa lực', 'điện trường', 'lõi sáng',
  'khai hỏa', 'tăng tốc', 'bảo hộ', 'vành đai', 'chuyển động', 'kích nổ',
];

const VI_ACCENT_HARD = [
  'chiến cơ siêu tốc', 'hầm ánh sáng', 'bão thiên thạch', 'khiên năng lượng',
  'lò phản ứng', 'sóng xung kích', 'vượt tốc độ', 'tinh vân rực rỡ',
  'phi thuyền chiến đấu', 'trung tâm chỉ huy', 'dải ngân hà', 'quỹ đạo hành tinh',
  'siêu tân tinh', 'cổng không gian', 'bước nhảy lượng tử', 'phản lực hạt nhân',
  'vành đai thiên thạch', 'chiến hạm khổng lồ', 'giải phóng năng lượng', 'từ trường bảo vệ',
  'định vị mục tiêu', 'bão hỏa lực', 'phá vỡ giáp', 'đánh chặn thiên thạch',
];

const EN_SHORT = [
  'star', 'warp', 'nova', 'beam', 'core', 'flux', 'bolt', 'fire', 'dash', 'glow',
  'void', 'moon', 'mars', 'dust', 'rock', 'wing', 'hull', 'lock', 'zoom', 'fast',
  'rush', 'peak', 'wave', 'ring', 'gate', 'rift', 'burn', 'ion', 'jet', 'ray',
  'arc', 'orb', 'zen', 'sky', 'sun', 'ace', 'aim', 'hit', 'max', 'top',
  'code', 'byte', 'sync', 'grid', 'node', 'link', 'volt', 'edge', 'apex', 'echo',
];

const EN_MEDIUM = [
  'plasma', 'meteor', 'galaxy', 'nebula', 'photon', 'quasar', 'pulsar', 'cosmos',
  'thruster', 'shield', 'cannon', 'target', 'vortex', 'vector', 'cobalt', 'cipher',
  'strike', 'launch', 'ignite', 'cruise', 'rocket', 'planet', 'saturn', 'comet',
  'orbital', 'reactor', 'kinetic', 'quantum', 'horizon', 'eclipse', 'radiant', 'fusion',
  'booster', 'blaster', 'starship', 'velocity', 'altitude', 'spectrum', 'hyperion', 'sentinel',
  'overclock', 'shockwave', 'starlight', 'afterburn', 'deflector', 'titanium', 'vanguard', 'meridian',
];

const EN_HARD = [
  'hyperspace', 'dreadnought', 'supernova', 'antimatter', 'singularity', 'constellation',
  'acceleration', 'interstellar', 'gravitational', 'electromagnetic', 'chronosphere', 'astrophysics',
  'thermonuclear', 'interceptor', 'annihilator', 'overdrive', 'trajectory', 'cybernetics',
  'ionosphere', 'photonic', 'stratosphere', 'telemetry', 'warpdrive', 'exosphere',
  'cataclysm', 'equinox', 'heliosphere', 'magnetosphere', 'pulsarbeam', 'starfighter',
];

export function stripVietnameseDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function normalizeWord(str: string): string {
  return str.normalize('NFC').toLowerCase();
}

export interface WordMatchResult {
  isExactComplete: boolean;
  isValidPrefix: boolean;
  exactPrefixLen: number;
  basePrefixLen: number;
}

/**
 * Evaluates typed input against a target word.
 * - For `vi_no_accent` and `en`: strict case-insensitive prefix match.
 * - For `vi_accent`: supports both exact NFC prefix AND in-progress IME base-letter matching
 *   (e.g., typing "thien" before completing "thiên", or "a" before completing "ánh").
 */
export function evaluateWordMatch(
  typedRaw: string,
  targetRaw: string,
  mode: WordMode
): WordMatchResult {
  const typed = normalizeWord(typedRaw);
  const target = normalizeWord(targetRaw);

  if (typed.length === 0) {
    return {
      isExactComplete: false,
      isValidPrefix: true,
      exactPrefixLen: 0,
      basePrefixLen: 0,
    };
  }

  if (typed === target) {
    return {
      isExactComplete: true,
      isValidPrefix: true,
      exactPrefixLen: target.length,
      basePrefixLen: target.length,
    };
  }

  if (mode !== 'vi_accent') {
    const isPrefix = target.startsWith(typed);
    return {
      isExactComplete: false,
      isValidPrefix: isPrefix,
      exactPrefixLen: isPrefix ? typed.length : 0,
      basePrefixLen: isPrefix ? typed.length : 0,
    };
  }

  // Vietnamese accented mode: allow exact NFC prefix OR in-progress base-character prefix
  // Also allow up to +1 trailing Telex/VNI modifier key during composition if the base matches
  const typedBase = stripVietnameseDiacritics(typed);
  const targetBase = stripVietnameseDiacritics(target);

  if (typed.length <= target.length) {
    let exactLen = 0;
    while (exactLen < typed.length && typed[exactLen] === target[exactLen]) {
      exactLen++;
    }

    if (targetBase.startsWith(typedBase)) {
      return {
        isExactComplete: false,
        isValidPrefix: true,
        exactPrefixLen: exactLen,
        basePrefixLen: typed.length,
      };
    }
  }

  // Handle fleeting Telex/VNI intermediate keystrokes (e.g., "anhs" right before IME converts to "ánh")
  if (typed.length <= target.length + 2) {
    const cleanedTelexProbe = typedBase.replace(/[sfrxjwad123456789]$/i, '');
    if (cleanedTelexProbe.length > 0 && targetBase.startsWith(cleanedTelexProbe)) {
      let exactLen = 0;
      while (exactLen < Math.min(typed.length, target.length) && typed[exactLen] === target[exactLen]) {
        exactLen++;
      }
      return {
        isExactComplete: false,
        isValidPrefix: true,
        exactPrefixLen: exactLen,
        basePrefixLen: Math.min(cleanedTelexProbe.length, target.length),
      };
    }
  }

  return {
    isExactComplete: false,
    isValidPrefix: false,
    exactPrefixLen: 0,
    basePrefixLen: 0,
  };
}

export function pickWordForTarget(
  mode: WordMode,
  difficulty: DifficultyLevel,
  kind: 'asteroid' | 'mine' | 'cruiser' | 'boss',
  activeFirstLetters: Set<string>
): string {
  let pool: string[];

  if (mode === 'vi_no_accent') {
    if (difficulty === 'very_easy' || difficulty === 'easy' || difficulty === 'normal') {
      // Cực dễ, Dễ, Trung bình: 100% single words only (even for boss and cruisers)
      pool = VI_NO_ACCENT_SHORT;
    } else if (kind === 'mine') {
      pool = VI_NO_ACCENT_SHORT;
    } else if (difficulty === 'hard') {
      // Khó (softened): mix of single and short 2-word phrases
      pool =
        kind === 'boss' || kind === 'cruiser'
          ? [...VI_NO_ACCENT_SHORT, ...VI_NO_ACCENT_MEDIUM]
          : [...VI_NO_ACCENT_SHORT, ...VI_NO_ACCENT_SHORT, ...VI_NO_ACCENT_MEDIUM];
    } else {
      // Siêu khó (softened): mostly 2-word phrases, occasional 3-word phrase on boss
      pool =
        kind === 'boss'
          ? [...VI_NO_ACCENT_MEDIUM, ...VI_NO_ACCENT_HARD]
          : kind === 'cruiser'
          ? VI_NO_ACCENT_MEDIUM
          : [...VI_NO_ACCENT_SHORT, ...VI_NO_ACCENT_MEDIUM];
    }
  } else if (mode === 'vi_accent') {
    if (difficulty === 'very_easy' || difficulty === 'easy' || difficulty === 'normal' || kind === 'mine') {
      pool = VI_ACCENT_SHORT;
    } else if (difficulty === 'hard') {
      pool = [...VI_ACCENT_SHORT, ...VI_ACCENT_MEDIUM];
    } else {
      pool = kind === 'boss' ? [...VI_ACCENT_MEDIUM, ...VI_ACCENT_HARD] : VI_ACCENT_MEDIUM;
    }
  } else {
    if (difficulty === 'very_easy' || difficulty === 'easy' || difficulty === 'normal' || kind === 'mine') {
      pool = EN_SHORT;
    } else if (difficulty === 'hard') {
      pool = [...EN_SHORT, ...EN_MEDIUM];
    } else {
      pool = kind === 'boss' ? [...EN_MEDIUM, ...EN_HARD] : EN_MEDIUM;
    }
  }

  // Prefer words whose starting base letter isn't already active on screen to avoid lock-on ambiguity
  const preferred = pool.filter((w) => {
    const firstBase = stripVietnameseDiacritics(w)[0];
    return !activeFirstLetters.has(firstBase);
  });

  const source = preferred.length > 0 ? preferred : pool;
  return source[Math.floor(Math.random() * source.length)];
}

export function pickBossWordSequence(
  mode: WordMode,
  difficulty: DifficultyLevel,
  wave: number
): string[] {
  let count: number;
  if (difficulty === 'very_easy') {
    // Cực dễ: Boss always has 2 HP (2 single words)
    count = 2;
  } else if (difficulty === 'easy' || difficulty === 'normal') {
    // Dễ & Trung bình: Boss always has 3 HP (3 single words)
    count = 3;
  } else if (difficulty === 'hard') {
    // Khó (softened): Boss has 4 HP
    count = 4;
  } else {
    // Siêu khó (softened): Boss has 4-5 HP
    count = Math.min(4 + Math.floor((wave - 1) / 3), 5);
  }

  const words: string[] = [];
  const used = new Set<string>();
  const emptySet = new Set<string>();

  for (let i = 0; i < count; i++) {
    let candidate = pickWordForTarget(mode, difficulty, i === count - 1 ? 'boss' : 'cruiser', emptySet);
    let attempts = 0;
    while (used.has(candidate) && attempts < 10) {
      candidate = pickWordForTarget(mode, difficulty, i === count - 1 ? 'boss' : 'cruiser', emptySet);
      attempts++;
    }
    used.add(candidate);
    words.push(candidate);
  }
  return words;
}

/**
 * Lightweight optional built-in Telex transformer (for players without OS Unikey/EVKey).
 * Only applied when user explicitly enables "Telex tích hợp" in Vietnamese Accented mode.
 */
const TELEX_VOWEL_TABLE: Record<string, string[]> = {
  // index: 0=none, 1=acute(s), 2=grave(f), 3=hook(r), 4=tilde(x), 5=dot(j)
  a: ['a', 'á', 'à', 'ả', 'ã', 'ạ'],
  ă: ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'],
  â: ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'],
  e: ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ'],
  ê: ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ'],
  i: ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị'],
  o: ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ'],
  ô: ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ'],
  ơ: ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
  u: ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ'],
  ư: ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự'],
  y: ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ'],
};

const CHAR_TO_BASE_TONE = new Map<string, { vowel: string; tone: number }>();
for (const [vowel, forms] of Object.entries(TELEX_VOWEL_TABLE)) {
  forms.forEach((ch, idx) => CHAR_TO_BASE_TONE.set(ch, { vowel, tone: idx }));
}

const TONE_KEY_INDEX: Record<string, number> = {
  s: 1,
  f: 2,
  r: 3,
  x: 4,
  j: 5,
};

export function applyBuiltInTelex(currentWord: string, keyChar: string): string {
  const k = keyChar.toLowerCase();
  const segments = currentWord.split(' ');
  const lastIdx = segments.length - 1;
  let w = segments[lastIdx];

  if (!w) {
    return currentWord + keyChar;
  }

  // Handle dd -> đ
  if (k === 'd' && w.endsWith('d')) {
    segments[lastIdx] = w.slice(0, -1) + 'đ';
    return segments.join(' ');
  }

  // Handle circumflex: aa -> â, ee -> ê, oo -> ô
  const circumflexMap: Record<string, string> = { a: 'â', e: 'ê', o: 'ô' };
  if (circumflexMap[k]) {
    for (let i = w.length - 1; i >= 0; i--) {
      const info = CHAR_TO_BASE_TONE.get(w[i]);
      if (info && info.vowel === k) {
        const replacement = TELEX_VOWEL_TABLE[circumflexMap[k]][info.tone];
        segments[lastIdx] = w.slice(0, i) + replacement + w.slice(i + 1);
        return segments.join(' ');
      }
    }
  }

  // Handle horn/breve: aw -> ă, ow -> ơ, uw -> ư
  if (k === 'w') {
    const wMap: Record<string, string> = { a: 'ă', o: 'ơ', u: 'ư' };
    // Check uo -> ươ pair first
    const chars = Array.from(w);
    for (let i = chars.length - 1; i >= 0; i--) {
      const info = CHAR_TO_BASE_TONE.get(chars[i]);
      if (info && wMap[info.vowel]) {
        chars[i] = TELEX_VOWEL_TABLE[wMap[info.vowel]][info.tone];
        // Also convert preceding u to ư when forming ươ
        if (info.vowel === 'o' && i > 0) {
          const prevInfo = CHAR_TO_BASE_TONE.get(chars[i - 1]);
          if (prevInfo && prevInfo.vowel === 'u') {
            chars[i - 1] = TELEX_VOWEL_TABLE['ư'][prevInfo.tone];
          }
        }
        segments[lastIdx] = chars.join('');
        return segments.join(' ');
      }
    }
  }

  // Handle tone keys: s, f, r, x, j
  if (TONE_KEY_INDEX[k] !== undefined) {
    const toneIdx = TONE_KEY_INDEX[k];
    const chars = Array.from(w);
    // Find vowel positions in the current syllable
    const vowelPositions: { idx: number; vowel: string }[] = [];
    chars.forEach((ch, idx) => {
      const info = CHAR_TO_BASE_TONE.get(ch);
      if (info) vowelPositions.push({ idx, vowel: info.vowel });
    });

    if (vowelPositions.length > 0) {
      // Pick accented vowel target (prefer shaped vowels â/ê/ô/ơ/ư/ă, otherwise standard Vietnamese rule)
      let chosen = vowelPositions[vowelPositions.length - 1];
      const shaped = vowelPositions.find((v) => 'ăâêôơư'.includes(v.vowel));
      if (shaped) {
        chosen = shaped;
      } else if (vowelPositions.length === 2) {
        // If syllable ends with consonant, put tone on 2nd vowel; else on 1st vowel (except gi/qu)
        const endsWithConsonant = vowelPositions[1].idx < chars.length - 1;
        const isQuOrGi =
          (vowelPositions[0].vowel === 'u' && chars[vowelPositions[0].idx - 1] === 'q') ||
          (vowelPositions[0].vowel === 'i' && chars[vowelPositions[0].idx - 1] === 'g');
        chosen = endsWithConsonant || isQuOrGi ? vowelPositions[1] : vowelPositions[0];
      } else if (vowelPositions.length >= 3) {
        chosen = vowelPositions[1];
      }

      const targetInfo = CHAR_TO_BASE_TONE.get(chars[chosen.idx]);
      if (targetInfo && targetInfo.tone !== toneIdx) {
        chars[chosen.idx] = TELEX_VOWEL_TABLE[targetInfo.vowel][toneIdx];
        segments[lastIdx] = chars.join('');
        return segments.join(' ');
      }
    }
  }

  return currentWord + keyChar;
}
