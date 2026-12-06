export type InputMethod = 'telex' | 'vni';

type Shape = 'none' | 'circumflex' | 'breve' | 'horn' | 'stroke';
type Tone = 'none' | 'acute' | 'grave' | 'hook' | 'tilde' | 'dot';

interface ViCharInfo {
  base: string;
  shape: Shape;
  tone: Tone;
  isUpper: boolean;
}

export interface TypingStep {
  key: string;
  done: boolean;
  active: boolean;
}

export interface TypingHint {
  targetIndex: number;
  nextKey: string;
  isPendingAccent: boolean;
  viSequence?: {
    targetChar: string;
    steps: TypingStep[];
  };
}

const TONES: Tone[] = ['none', 'acute', 'grave', 'hook', 'tilde', 'dot'];

const VOWEL_FAMILIES: { base: string; shape: Shape; chars: string }[] = [
  { base: 'a', shape: 'none', chars: 'aáàảãạ' },
  { base: 'a', shape: 'breve', chars: 'ăắằẳẵặ' },
  { base: 'a', shape: 'circumflex', chars: 'âấầẩẫậ' },
  { base: 'e', shape: 'none', chars: 'eéèẻẽẹ' },
  { base: 'e', shape: 'circumflex', chars: 'êếềểễệ' },
  { base: 'i', shape: 'none', chars: 'iíìỉĩị' },
  { base: 'o', shape: 'none', chars: 'oóòỏõọ' },
  { base: 'o', shape: 'circumflex', chars: 'ôốồổỗộ' },
  { base: 'o', shape: 'horn', chars: 'ơớờởỡợ' },
  { base: 'u', shape: 'none', chars: 'uúùủũụ' },
  { base: 'u', shape: 'horn', chars: 'ưứừửữự' },
  { base: 'y', shape: 'none', chars: 'yýỳỷỹỵ' },
];

const VI_CHAR_MAP = new Map<string, ViCharInfo>();

for (const family of VOWEL_FAMILIES) {
  const lowerChars = Array.from(family.chars.normalize('NFC'));
  lowerChars.forEach((ch, idx) => {
    const tone = TONES[idx];
    VI_CHAR_MAP.set(ch, { base: family.base, shape: family.shape, tone, isUpper: false });
    const upper = ch.toUpperCase().normalize('NFC');
    VI_CHAR_MAP.set(upper, { base: family.base, shape: family.shape, tone, isUpper: true });
  });
}

VI_CHAR_MAP.set('d', { base: 'd', shape: 'none', tone: 'none', isUpper: false });
VI_CHAR_MAP.set('D', { base: 'd', shape: 'none', tone: 'none', isUpper: true });
VI_CHAR_MAP.set('đ', { base: 'd', shape: 'stroke', tone: 'none', isUpper: false });
VI_CHAR_MAP.set('Đ', { base: 'd', shape: 'stroke', tone: 'none', isUpper: true });

const TELEX_TONE_KEY: Record<Exclude<Tone, 'none'>, string> = {
  acute: 's',
  grave: 'f',
  hook: 'r',
  tilde: 'x',
  dot: 'j',
};

const VNI_TONE_KEY: Record<Exclude<Tone, 'none'>, string> = {
  acute: '1',
  grave: '2',
  hook: '3',
  tilde: '4',
  dot: '5',
};

function getShapeKey(base: string, shape: Exclude<Shape, 'none'>, method: InputMethod): string {
  if (method === 'telex') {
    if (shape === 'circumflex') return base; // a->aa, e->ee, o->oo
    if (shape === 'breve' || shape === 'horn') return 'w'; // aw, ow, uw
    return 'd'; // dd
  }
  // VNI
  if (shape === 'circumflex') return '6';
  if (shape === 'horn') return '7';
  if (shape === 'breve') return '8';
  return '9'; // stroke (đ)
}

function getToneKey(tone: Exclude<Tone, 'none'>, method: InputMethod): string {
  return method === 'telex' ? TELEX_TONE_KEY[tone] : VNI_TONE_KEY[tone];
}

function parseViChar(ch: string): ViCharInfo | undefined {
  return VI_CHAR_MAP.get(ch.normalize('NFC'));
}

function hasVietnameseModifier(info: ViCharInfo): boolean {
  return info.shape !== 'none' || info.tone !== 'none';
}

function getPendingHintForPair(
  typedChar: string,
  targetChar: string,
  targetIndex: number,
  method: InputMethod
): TypingHint | null {
  const normTyped = typedChar.normalize('NFC');
  const normTarget = targetChar.normalize('NFC');
  if (normTyped === normTarget) return null;

  const typedInfo = parseViChar(normTyped);
  const targetInfo = parseViChar(normTarget);
  if (!typedInfo || !targetInfo) return null;
  if (!hasVietnameseModifier(targetInfo)) return null;

  if (typedInfo.base !== targetInfo.base || typedInfo.isUpper !== targetInfo.isUpper) {
    return null;
  }

  // Must not have a conflicting shape or tone
  if (typedInfo.shape !== 'none' && typedInfo.shape !== targetInfo.shape) return null;
  if (typedInfo.tone !== 'none' && typedInfo.tone !== targetInfo.tone) return null;

  const needShape = targetInfo.shape !== 'none' && typedInfo.shape === 'none';
  const needTone = targetInfo.tone !== 'none' && typedInfo.tone === 'none';
  if (!needShape && !needTone) return null;

  const baseKey = targetInfo.isUpper ? targetInfo.base.toUpperCase() : targetInfo.base;
  const shapeKey = targetInfo.shape !== 'none' ? getShapeKey(targetInfo.base, targetInfo.shape, method) : null;
  const toneKey = targetInfo.tone !== 'none' ? getToneKey(targetInfo.tone, method) : null;

  const nextKey = needShape && shapeKey ? shapeKey : (toneKey as string);

  const steps: TypingStep[] = [{ key: baseKey, done: true, active: false }];
  if (shapeKey) {
    steps.push({
      key: shapeKey,
      done: !needShape,
      active: needShape,
    });
  }
  if (toneKey) {
    steps.push({
      key: toneKey,
      done: !needTone,
      active: !needShape && needTone,
    });
  }

  return {
    targetIndex,
    nextKey,
    isPendingAccent: true,
    viSequence: {
      targetChar: normTarget,
      steps,
    },
  };
}

export function getActiveTypingHint(
  input: string,
  targetText: string,
  method: InputMethod
): TypingHint | null {
  // 1. Check if the immediately preceding typed character is mid-accent (e.g., typed 'a' for 'à')
  if (input.length > 0 && input.length <= targetText.length) {
    const lastIdx = input.length - 1;
    const immediatePending = getPendingHintForPair(input[lastIdx], targetText[lastIdx], lastIdx, method);
    if (immediatePending) {
      return immediatePending;
    }

    // 2. If at a word boundary (space, newline, or end of targetText), check the current word
    //    for any letter still missing its Vietnamese accent (supports end-of-word accenting like "cong" -> "công")
    const atWordBoundary =
      input.length === targetText.length ||
      targetText[input.length] === ' ' ||
      targetText[input.length] === '\n';

    if (atWordBoundary) {
      let wordStart = lastIdx;
      while (wordStart > 0 && targetText[wordStart - 1] !== ' ' && targetText[wordStart - 1] !== '\n') {
        wordStart--;
      }
      for (let i = wordStart; i <= lastIdx; i++) {
        const wordPending = getPendingHintForPair(input[i], targetText[i], i, method);
        if (wordPending) {
          return wordPending;
        }
      }
    }
  }

  // 3. Completed all characters
  if (input.length >= targetText.length) {
    return null;
  }

  // 4. Next character to type
  const idx = input.length;
  const nextChar = targetText[idx];
  if (nextChar === '\n') {
    return {
      targetIndex: idx,
      nextKey: 'Enter',
      isPendingAccent: false,
    };
  }

  const info = parseViChar(nextChar);
  if (info && hasVietnameseModifier(info)) {
    const baseKey = info.isUpper ? info.base.toUpperCase() : info.base;
    const steps: TypingStep[] = [{ key: baseKey, done: false, active: true }];
    if (info.shape !== 'none') {
      steps.push({ key: getShapeKey(info.base, info.shape, method), done: false, active: false });
    }
    if (info.tone !== 'none') {
      steps.push({ key: getToneKey(info.tone, method), done: false, active: false });
    }

    return {
      targetIndex: idx,
      nextKey: baseKey,
      isPendingAccent: false,
      viSequence: {
        targetChar: nextChar.normalize('NFC'),
        steps,
      },
    };
  }

  return {
    targetIndex: idx,
    nextKey: nextChar,
    isPendingAccent: false,
  };
}
