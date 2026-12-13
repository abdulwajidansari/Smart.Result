import {
  DescriptiveEntry,
  EvaluationFormative,
  Gender,
  TermMarks,
} from '../types';
import { REMARKS_DB } from './remarks';

export const FORMATIVE_KEYS = [
  'dailyObs',
  'oral',
  'practical',
  'activity',
  'project',
  'test',
  'homework',
  'other',
] as const;

export const SUMMATIVE_KEYS = ['oral', 'practical', 'written'] as const;

export const DESCRIPTIVE_KEYS: Array<keyof DescriptiveEntry> = [
  'art',
  'workExp',
  'health',
  'specialProgress',
  'interest',
  'improvement',
  'personality',
];

/**
 * Calculates proportional formative obtained marks matching the exact percentage/weightage
 * of the student's summative marks. Only fills formative fields where formativeMax has
 * a positive numeric max-mark entry, leaving blank/dash/zero max fields empty.
 * Uses the Largest Remainder Method so the formative total matches the summative ratio cleanly.
 */
export const computeProportionalFormative = (
  term: TermMarks,
  isSpecial: boolean
): EvaluationFormative | null => {
  if (isSpecial) return null;

  const sMaxRec = term.summativeMax as unknown as Record<string, string>;
  const sObsRec = term.summative as unknown as Record<string, string>;
  const fMaxRec = term.formativeMax as unknown as Record<string, string>;

  let sMaxTotal = 0;
  SUMMATIVE_KEYS.forEach(k => {
    const v = parseFloat(sMaxRec[k]);
    if (!isNaN(v) && v > 0) sMaxTotal += v;
  });
  if (sMaxTotal <= 0) {
    const fallbackMax = parseFloat(term.summativeMax.total);
    if (!isNaN(fallbackMax) && fallbackMax > 0) {
      sMaxTotal = fallbackMax;
    }
  }
  if (sMaxTotal <= 0) return null;

  let hasNumericSummative = false;
  let sObsTotal = 0;
  SUMMATIVE_KEYS.forEach(k => {
    const raw = (sObsRec[k] || '').trim();
    if (raw === '' || raw === '-' || raw.toLowerCase() === 'ab') return;
    const v = parseFloat(raw);
    if (!isNaN(v)) {
      hasNumericSummative = true;
      sObsTotal += Math.max(0, v);
    }
  });

  if (!hasNumericSummative) return null;

  const ratio = Math.min(1, Math.max(0, sObsTotal / sMaxTotal));

  interface ActiveField {
    key: (typeof FORMATIVE_KEYS)[number];
    maxVal: number;
    val: number;
    remainder: number;
  }

  const activeFields: ActiveField[] = [];
  let fMaxTotal = 0;

  FORMATIVE_KEYS.forEach(key => {
    const rawMax = (fMaxRec[key] || '').trim();
    if (!rawMax || rawMax === '-') return;
    const maxVal = parseFloat(rawMax);
    if (isNaN(maxVal) || maxVal <= 0) return;

    fMaxTotal += maxVal;
    const ideal = ratio * maxVal;
    const floorVal = Math.min(Math.floor(maxVal), Math.floor(ideal));
    activeFields.push({
      key,
      maxVal,
      val: floorVal,
      remainder: ideal - floorVal,
    });
  });

  if (activeFields.length === 0 || fMaxTotal <= 0) return null;

  const targetTotal = Math.min(Math.round(fMaxTotal), Math.max(0, Math.round(ratio * fMaxTotal)));
  let currentTotal = activeFields.reduce((acc, f) => acc + f.val, 0);
  let diff = targetTotal - currentTotal;

  if (diff > 0) {
    const byRemDesc = [...activeFields].sort((a, b) => {
      if (Math.abs(b.remainder - a.remainder) > 1e-9) return b.remainder - a.remainder;
      return b.maxVal - a.maxVal;
    });
    let guard = 0;
    while (diff > 0 && guard < 100) {
      let progressed = false;
      for (const item of byRemDesc) {
        if (diff <= 0) break;
        if (item.val + 1 <= item.maxVal) {
          item.val += 1;
          diff -= 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      guard += 1;
    }
  } else if (diff < 0) {
    const byRemAsc = [...activeFields].sort((a, b) => a.remainder - b.remainder);
    let guard = 0;
    while (diff < 0 && guard < 100) {
      let progressed = false;
      for (const item of byRemAsc) {
        if (diff >= 0) break;
        if (item.val - 1 >= 0) {
          item.val -= 1;
          diff += 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      guard += 1;
    }
  }

  const nextFormative: EvaluationFormative = {
    dailyObs: '',
    oral: '',
    practical: '',
    activity: '',
    project: '',
    test: '',
    homework: '',
    other: '',
    total: '',
  };

  let finalSum = 0;
  activeFields.forEach(item => {
    (nextFormative as unknown as Record<string, string>)[item.key] = String(item.val);
    finalSum += item.val;
  });
  nextFormative.total = String(finalSum);

  return nextFormative;
};

export const getRemarkOptionsForField = (
  field: keyof typeof REMARKS_DB,
  gender: Gender
): string[] => {
  const genderKey = gender === Gender.BOY ? 'male' : 'female';
  return REMARKS_DB[field]?.[genderKey] || [];
};

export const pickRandomRemark = (
  field: keyof typeof REMARKS_DB,
  gender: Gender,
  avoidValues: string[] = []
): string => {
  const options = getRemarkOptionsForField(field, gender);
  if (options.length === 0) return '';

  const avoidSet = new Set(avoidValues.filter(Boolean));
  const filtered = options.filter(opt => !avoidSet.has(opt));
  const pool = filtered.length > 0 ? filtered : options;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] || '';
};

export const generateRandomDescriptive = (
  gender: Gender,
  previous?: Partial<DescriptiveEntry>,
  extraAvoid?: Partial<Record<keyof DescriptiveEntry, string[]>>
): DescriptiveEntry => {
  const result = {} as DescriptiveEntry;
  DESCRIPTIVE_KEYS.forEach(key => {
    const avoid: string[] = [];
    if (previous?.[key]) avoid.push(previous[key]!);
    if (extraAvoid?.[key]) avoid.push(...extraAvoid[key]!);
    result[key] = pickRandomRemark(key, gender, avoid);
  });
  return result;
};
