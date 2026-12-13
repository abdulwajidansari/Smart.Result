import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Student, ClassEntity, SubjectEntity, SubjectMark, TermMarks } from '../types';
import {
  getSubjects,
  saveStudentsBatch,
  createDefaultSubjectMark,
  SPECIAL_SUBJECT_IDS,
} from '../services/storage';
import {
  computeProportionalFormative,
  FORMATIVE_KEYS,
  SUMMATIVE_KEYS,
} from '../services/autoFill';
import {
  Save,
  Search,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  UserPlus,
  Plus,
  BookOpenCheck,
  ArrowRight,
  Sparkles,
  LayoutGrid,
} from 'lucide-react';

interface QuickMarksEntryProps {
  students: Student[];
  activeClass: ClassEntity;
  onSave: () => void;
  onCancel?: () => void;
  onAddStudent?: () => void;
  onAddSample?: () => void;
}

const FORMATIVE_FIELDS = [
  { key: 'dailyObs', label: 'دینک', labelEn: 'Daily' },
  { key: 'oral', label: 'زبانی', labelEn: 'Oral' },
  { key: 'practical', label: 'عملی', labelEn: 'Prac' },
  { key: 'activity', label: 'سرگرمی', labelEn: 'Act' },
  { key: 'project', label: 'پروجیکٹ', labelEn: 'Proj' },
  { key: 'test', label: 'ٹیسٹ', labelEn: 'Test' },
  { key: 'homework', label: 'گھر کام', labelEn: 'HW' },
  { key: 'other', label: 'دیگر', labelEn: 'Other' },
] as const;

const SUMMATIVE_FIELDS = [
  { key: 'oral', label: 'زبانی', labelEn: 'Oral' },
  { key: 'practical', label: 'عملی', labelEn: 'Prac' },
  { key: 'written', label: 'تحریری', labelEn: 'Written' },
] as const;

const ALL_SUBJECTS_TAB_ID = '__ALL_SUBJECTS__';

const calculateGrade = (total: number, maxTotal: number): string => {
  const pct = maxTotal > 0 && maxTotal !== 100 ? (total / maxTotal) * 100 : total;
  if (pct >= 91) return 'A-1';
  if (pct >= 81) return 'A-2';
  if (pct >= 71) return 'B-1';
  if (pct >= 61) return 'B-2';
  if (pct >= 51) return 'C-1';
  if (pct >= 41) return 'C-2';
  if (pct >= 33) return 'D';
  if (pct >= 21) return 'E-1';
  return 'E-2';
};

const sumNumericFields = (obj: Record<string, string>, keys: readonly string[]): number =>
  keys.reduce((acc, k) => {
    const num = parseFloat(obj[k]);
    return acc + (isNaN(num) ? 0 : num);
  }, 0);

const hasAnyEntry = (obj: Record<string, string>, keys: readonly string[]): boolean =>
  keys.some(k => {
    const val = (obj[k] || '').trim();
    return val !== '' && val !== '-';
  });

const hasAbsentEntry = (obj: Record<string, string>, keys: readonly string[]): boolean =>
  keys.some(k => (obj[k] || '').trim().toLowerCase() === 'ab');

const updateTermCalculations = (term: TermMarks, isSpecial: boolean): TermMarks => {
  const fRecord = term.formative as unknown as Record<string, string>;
  const sRecord = term.summative as unknown as Record<string, string>;
  const fMaxRecord = term.formativeMax as unknown as Record<string, string>;
  const sMaxRecord = term.summativeMax as unknown as Record<string, string>;

  const totalFormativeObs = sumNumericFields(fRecord, FORMATIVE_KEYS);
  const totalSummativeObs = isSpecial ? 0 : sumNumericFields(sRecord, SUMMATIVE_KEYS);

  const anyF = hasAnyEntry(fRecord, FORMATIVE_KEYS);
  const anyS = !isSpecial && hasAnyEntry(sRecord, SUMMATIVE_KEYS);
  const anyAb = hasAbsentEntry(fRecord, FORMATIVE_KEYS) || (!isSpecial && hasAbsentEntry(sRecord, SUMMATIVE_KEYS));

  const grandTotalObs = totalFormativeObs + totalSummativeObs;

  const fMaxTotal = parseFloat(term.formativeMax.total) || sumNumericFields(fMaxRecord, FORMATIVE_KEYS);
  const sMaxTotal = isSpecial
    ? 0
    : parseFloat(term.summativeMax.total) || sumNumericFields(sMaxRecord, SUMMATIVE_KEYS);
  const combinedMax = fMaxTotal + sMaxTotal;

  let grade = '';
  if (anyF || anyS) {
    if (grandTotalObs === 0 && anyAb) {
      grade = 'Ab';
    } else if (grandTotalObs > 0) {
      grade = calculateGrade(grandTotalObs, combinedMax > 0 ? combinedMax : 100);
    } else if (anyAb) {
      grade = 'Ab';
    } else {
      grade = 'E-2';
    }
  }

  return {
    ...term,
    formative: {
      ...term.formative,
      total: anyF ? String(totalFormativeObs) : '',
    },
    summative: {
      ...term.summative,
      total: anyS ? String(totalSummativeObs) : '',
    },
    grandTotal: anyF || anyS ? String(grandTotalObs) : '',
    grade,
  };
};

const ensureStudentMarks = (
  list: Student[],
  orderedSubjects: SubjectEntity[],
  activeClass: ClassEntity
): Student[] =>
  list.map(student => {
    const existingById = new Map<string, SubjectMark>();
    (student.marks || []).forEach(m => existingById.set(String(m.id), m));

    const mergedMarks: SubjectMark[] = [];
    orderedSubjects.forEach(sub => {
      const existing = existingById.get(String(sub.id));
      if (existing) {
        mergedMarks.push({
          ...existing,
          id: String(sub.id),
          name: existing.name || sub.name,
          nameUrdu: existing.nameUrdu || sub.nameUrdu,
          term1: {
            ...existing.term1,
            formative: { ...existing.term1.formative },
            formativeMax: { ...existing.term1.formativeMax },
            summative: { ...existing.term1.summative },
            summativeMax: { ...existing.term1.summativeMax },
          },
          term2: {
            ...existing.term2,
            formative: { ...existing.term2.formative },
            formativeMax: { ...existing.term2.formativeMax },
            summative: { ...existing.term2.summative },
            summativeMax: { ...existing.term2.summativeMax },
          },
        });
        existingById.delete(String(sub.id));
      } else {
        mergedMarks.push(createDefaultSubjectMark(sub, activeClass));
      }
    });

    existingById.forEach(extra => mergedMarks.push(extra));

    return {
      ...student,
      marks: mergedMarks,
    };
  });

const QuickMarksEntry: React.FC<QuickMarksEntryProps> = ({
  students,
  activeClass,
  onSave,
  onAddStudent,
  onAddSample,
}) => {
  const [includeAllGlobalSubjects, setIncludeAllGlobalSubjects] = useState<boolean>(false);

  const allGlobalSubjects = useMemo<SubjectEntity[]>(() => getSubjects(), [activeClass, students]);

  // Build complete ordered class subject list:
  // 1) Configured subjects in activeClass.subjectConfigs (in order)
  // 2) Any subjects already present on students in this class (prevents hidden subjects on partial configs)
  // 3) All global subjects (if no configs/marks yet, or if user toggles All Subjects)
  const orderedSubjects = useMemo<SubjectEntity[]>(() => {
    const byId = new Map<string, SubjectEntity>();
    allGlobalSubjects.forEach(s => byId.set(String(s.id), s));

    // Also index any subject metadata from existing student marks
    students.forEach(st => {
      (st.marks || []).forEach(m => {
        const key = String(m.id);
        if (!byId.has(key)) {
          byId.set(key, {
            id: key,
            name: m.name || `Subject ${key}`,
            nameUrdu: m.nameUrdu || m.name || `مضمون ${key}`,
            nameMarathi: '',
          });
        }
      });
    });

    const result: SubjectEntity[] = [];
    const seen = new Set<string>();
    const pushUnique = (sub: SubjectEntity | undefined) => {
      if (!sub) return;
      const key = String(sub.id);
      if (seen.has(key)) return;
      seen.add(key);
      result.push(sub);
    };

    if (activeClass.subjectConfigs && activeClass.subjectConfigs.length > 0) {
      activeClass.subjectConfigs.forEach(cfg => {
        const key = String(cfg.subjectId);
        pushUnique(
          byId.get(key) || {
            id: key,
            name: `Subject ${key}`,
            nameUrdu: `مضمون ${key}`,
            nameMarathi: '',
          }
        );
      });
    }

    // Include every subject present on any student in this class
    students.forEach(st => {
      (st.marks || []).forEach(m => {
        pushUnique(byId.get(String(m.id)));
      });
    });

    // If nothing configured/present yet OR user opted to show all global subjects, include all global subjects
    if (result.length === 0 || includeAllGlobalSubjects) {
      allGlobalSubjects.forEach(s => pushUnique(s));
    }

    return result;
  }, [activeClass, students, allGlobalSubjects, includeAllGlobalSubjects]);

  const missingGlobalCount = useMemo(() => {
    const present = new Set(orderedSubjects.map(s => String(s.id)));
    return allGlobalSubjects.filter(s => !present.has(String(s.id))).length;
  }, [orderedSubjects, allGlobalSubjects]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => orderedSubjects[0]?.id || ''
  );
  const [activeTerm, setActiveTerm] = useState<'term1' | 'term2'>('term1');
  const [evaluationType, setEvaluationType] = useState<'formative' | 'summative'>('summative');
  const [autoFillFormative, setAutoFillFormative] = useState<boolean>(true);
  const [draft, setDraft] = useState<Student[]>(() =>
    ensureStudentMarks(students, orderedSubjects, activeClass)
  );
  const [dirtyStudentIds, setDirtyStudentIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    setDraft(ensureStudentMarks(students, orderedSubjects, activeClass));
    setDirtyStudentIds(new Set());
  }, [students, orderedSubjects, activeClass]);

  useEffect(() => {
    if (
      selectedSubjectId !== ALL_SUBJECTS_TAB_ID &&
      orderedSubjects.length > 0 &&
      !orderedSubjects.some(s => String(s.id) === String(selectedSubjectId))
    ) {
      setSelectedSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, selectedSubjectId]);

  const isAllSubjectsView = selectedSubjectId === ALL_SUBJECTS_TAB_ID;
  const isSpecialSubject = !isAllSubjectsView && SPECIAL_SUBJECT_IDS.includes(String(selectedSubjectId));

  // Automatically switch to formative when selecting a special subject (Art/Work Exp/Health)
  useEffect(() => {
    if (isSpecialSubject && evaluationType === 'summative') {
      setEvaluationType('formative');
    }
  }, [isSpecialSubject, evaluationType]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const currentSubjectIdx = orderedSubjects.findIndex(s => String(s.id) === String(selectedSubjectId));
  const currentSubject = currentSubjectIdx >= 0 ? orderedSubjects[currentSubjectIdx] : orderedSubjects[0];

  const activeFields = evaluationType === 'formative' ? FORMATIVE_FIELDS : SUMMATIVE_FIELDS;

  // Completion count per subject for the current term & evaluation type
  const subjectProgressMap = useMemo(() => {
    const map: Record<string, number> = {};

    orderedSubjects.forEach(sub => {
      const subSpecial = SPECIAL_SUBJECT_IDS.includes(String(sub.id));
      let count = 0;
      draft.forEach(student => {
        const m = student.marks.find(x => String(x.id) === String(sub.id));
        const term = m ? m[activeTerm] : null;
        if (!term) return;
        const evalMode = subSpecial ? 'formative' : evaluationType;
        const rec =
          evalMode === 'formative'
            ? (term.formative as unknown as Record<string, string>)
            : (term.summative as unknown as Record<string, string>);
        if (hasAnyEntry(rec, evalMode === 'formative' ? FORMATIVE_KEYS : SUMMATIVE_KEYS)) {
          count += 1;
        }
      });
      map[sub.id] = count;
    });

    return map;
  }, [draft, orderedSubjects, activeTerm, evaluationType]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return draft;
    return draft.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        (s.nameMarathi || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q)
    );
  }, [draft, searchQuery]);

  // Reference max marks for column headers from class config or first student
  const referenceMaxMarks = useMemo(() => {
    const firstStudent = draft[0];
    const mark = firstStudent?.marks.find(m => String(m.id) === String(selectedSubjectId));
    const term = mark ? mark[activeTerm] : null;
    if (!term) return {} as Record<string, string>;
    return evaluationType === 'formative'
      ? (term.formativeMax as unknown as Record<string, string>)
      : (term.summativeMax as unknown as Record<string, string>);
  }, [draft, selectedSubjectId, activeTerm, evaluationType]);

  const handleMarkChange = (studentId: string, field: string, rawValue: string) => {
    const normalized = rawValue.trim().toLowerCase() === 'ab' ? 'Ab' : rawValue;

    setDraft(prev =>
      prev.map(student => {
        if (student.id !== studentId) return student;
        const updatedMarks = student.marks.map(m => {
          if (String(m.id) !== String(selectedSubjectId)) return m;
          let currentTerm: TermMarks = {
            ...m[activeTerm],
            formative: { ...m[activeTerm].formative },
            summative: { ...m[activeTerm].summative },
          };

          if (evaluationType === 'formative') {
            (currentTerm.formative as unknown as Record<string, string>)[field] = normalized;
          } else {
            (currentTerm.summative as unknown as Record<string, string>)[field] = normalized;
            // Automatically compute & fill formative marks on the same weightage when enabled
            if (autoFillFormative && !isSpecialSubject) {
              const autoFormative = computeProportionalFormative(currentTerm, false);
              if (autoFormative) {
                currentTerm = {
                  ...currentTerm,
                  formative: autoFormative,
                };
              }
            }
          }

          const recalculated = updateTermCalculations(currentTerm, isSpecialSubject);
          return { ...m, [activeTerm]: recalculated };
        });

        return { ...student, marks: updatedMarks };
      })
    );

    setDirtyStudentIds(prev => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const handleAutoFillFormativeForSubject = () => {
    if (isSpecialSubject || isAllSubjectsView) return;
    let filledCount = 0;
    const modified = new Set(dirtyStudentIds);

    setDraft(prev =>
      prev.map(student => {
        const updatedMarks = student.marks.map(m => {
          if (String(m.id) !== String(selectedSubjectId)) return m;
          const term = m[activeTerm];
          const autoFormative = computeProportionalFormative(term, false);
          if (!autoFormative) return m;

          filledCount += 1;
          modified.add(student.id);
          const nextTerm = updateTermCalculations(
            {
              ...term,
              formative: autoFormative,
            },
            false
          );
          return { ...m, [activeTerm]: nextTerm };
        });
        return { ...student, marks: updatedMarks };
      })
    );

    if (filledCount > 0) {
      setDirtyStudentIds(modified);
      setFeedbackMessage(
        `Auto-filled Formative marks for ${filledCount} student${filledCount === 1 ? '' : 's'} in ${currentSubject?.nameUrdu || ''} from Summative ratio. You can edit any mark freely.`
      );
    } else {
      setFeedbackMessage(
        'Enter Summative marks first to auto-calculate Formative marks on the same ratio.'
      );
    }
  };

  const handleAutoFillFormativeForAllSubjects = () => {
    let updatedEntries = 0;
    const modified = new Set(dirtyStudentIds);

    setDraft(prev =>
      prev.map(student => {
        const updatedMarks = student.marks.map(m => {
          const special = SPECIAL_SUBJECT_IDS.includes(String(m.id));
          if (special) return m;
          const term = m[activeTerm];
          const autoFormative = computeProportionalFormative(term, false);
          if (!autoFormative) return m;

          updatedEntries += 1;
          modified.add(student.id);
          const nextTerm = updateTermCalculations(
            {
              ...term,
              formative: autoFormative,
            },
            false
          );
          return { ...m, [activeTerm]: nextTerm };
        });
        return { ...student, marks: updatedMarks };
      })
    );

    if (updatedEntries > 0) {
      setDirtyStudentIds(modified);
      setFeedbackMessage(
        `Auto-filled Formative marks across all subjects (${updatedEntries} entries) from Summative ratio. Click any subject tab to review or edit.`
      );
    } else {
      setFeedbackMessage('No Summative marks found for this term yet.');
    }
  };

  const handleKeyNav = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colKey: string
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = inputRefs.current[`${rowIdx + 1}:${colKey}`];
      if (next) {
        next.focus();
        next.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = inputRefs.current[`${rowIdx - 1}:${colKey}`];
      if (prev) {
        prev.focus();
        prev.select();
      }
    }
  };

  const handleReset = () => {
    setDraft(ensureStudentMarks(students, orderedSubjects, activeClass));
    setDirtyStudentIds(new Set());
    setFeedbackMessage(null);
  };

  const persistDraft = (advanceToNextSubject: boolean = false) => {
    if (draft.length === 0) return;
    saveStudentsBatch(draft);
    setDirtyStudentIds(new Set());
    const subName = isAllSubjectsView
      ? 'All Subjects'
      : currentSubject?.nameUrdu || currentSubject?.name || 'Subject';
    const termLabel = activeTerm === 'term1' ? 'Term 1' : 'Term 2';
    const evalLabel = evaluationType === 'formative' ? 'Formative' : 'Summative';

    if (!isAllSubjectsView && advanceToNextSubject && currentSubjectIdx < orderedSubjects.length - 1) {
      const nextSub = orderedSubjects[currentSubjectIdx + 1];
      setSelectedSubjectId(nextSub.id);
      setFeedbackMessage(
        `Saved ${subName} (${termLabel} · ${evalLabel}). Moved to ${currentSubjectIdx + 2}. ${nextSub.nameUrdu}`
      );
    } else {
      setFeedbackMessage(
        `Saved ${subName} (${termLabel}) marks for all ${draft.length} students.`
      );
    }
    onSave();
  };

  const goToPrevSubject = () => {
    if (currentSubjectIdx > 0) {
      setSelectedSubjectId(orderedSubjects[currentSubjectIdx - 1].id);
    }
  };

  const goToNextSubject = () => {
    if (currentSubjectIdx >= 0 && currentSubjectIdx < orderedSubjects.length - 1) {
      setSelectedSubjectId(orderedSubjects[currentSubjectIdx + 1].id);
    }
  };

  if (students.length === 0) {
    return (
      <div className="p-10 text-center font-sans">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <BookOpenCheck size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          No students in {activeClass.name} yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add students to this class to enter marks subject-by-subject in serial order.
        </p>
        {(onAddStudent || onAddSample) && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {onAddStudent && (
              <button
                type="button"
                onClick={onAddStudent}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus size={16} /> Add Student
              </button>
            )}
            {onAddSample && (
              <button
                type="button"
                onClick={onAddSample}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus size={16} /> Add Sample Student
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const hasUnsavedChanges = dirtyStudentIds.size > 0;
  const hasNextSubject = !isAllSubjectsView && currentSubjectIdx >= 0 && currentSubjectIdx < orderedSubjects.length - 1;
  const currentFilled = !isAllSubjectsView ? subjectProgressMap[selectedSubjectId] || 0 : 0;

  return (
    <div className="font-sans bg-white">
      {/* Top Toolbar: Term, Type, Auto-Fill Formative, Save */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 md:px-6 space-y-4">
        {/* Row 1: Term + Evaluation Type + Primary Save Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Term Toggle */}
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1"
              role="tablist"
              aria-label="Academic term"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTerm === 'term1'}
                onClick={() => setActiveTerm('term1')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTerm === 'term1'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Term 1 <span className="urdu-text mr-1 text-xs font-normal">(میقات اول)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTerm === 'term2'}
                onClick={() => setActiveTerm('term2')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTerm === 'term2'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Term 2 <span className="urdu-text mr-1 text-xs font-normal">(میقات دوم)</span>
              </button>
            </div>

            {/* Evaluation Type Toggle (hidden in All Subjects overview) */}
            {!isAllSubjectsView && (
              <div
                className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1"
                role="tablist"
                aria-label="Evaluation type"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={evaluationType === 'summative'}
                  disabled={isSpecialSubject}
                  onClick={() => setEvaluationType('summative')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    evaluationType === 'summative'
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  } ${isSpecialSubject ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  Summative <span className="urdu-text mr-1 text-xs font-normal">(تکمیلی)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={evaluationType === 'formative'}
                  onClick={() => setEvaluationType('formative')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    evaluationType === 'formative'
                      ? 'bg-white text-blue-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Formative <span className="urdu-text mr-1 text-xs font-normal">(تشکیلی)</span>
                </button>
              </div>
            )}
          </div>

          {/* Save & Reset Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw size={15} /> Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => persistDraft(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Save size={16} />
              <span>Save Marks</span>
            </button>
            {hasNextSubject && (
              <button
                type="button"
                onClick={() => persistDraft(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <span>Save & Next Subject</span>
                <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Ordered Subject Sequence Bar (ALL subjects of class + All Subjects overview) */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 tabular-nums">
              {isAllSubjectsView ? (
                <>
                  <span className="font-semibold text-slate-900">
                    All Subjects Overview ({orderedSubjects.length})
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="urdu-text font-bold text-slate-900">تمام مضامین</span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-900">
                    Subject {currentSubjectIdx + 1} of {orderedSubjects.length}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="urdu-text font-bold text-slate-900">{currentSubject?.nameUrdu}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    Entered <strong className="text-slate-900 font-semibold">{currentFilled}/{draft.length}</strong>
                  </span>
                </>
              )}
              {hasUnsavedChanges && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold">
                    {dirtyStudentIds.size} modified (unsaved)
                  </span>
                </>
              )}
            </div>

            {!isAllSubjectsView && (
              <div className="flex items-center gap-2" dir="ltr">
                <button
                  type="button"
                  onClick={goToPrevSubject}
                  disabled={currentSubjectIdx <= 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  <ChevronLeft size={15} /> Prev Subject
                </button>
                <button
                  type="button"
                  onClick={goToNextSubject}
                  disabled={!hasNextSubject}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  Next Subject <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Numbered Subject Tabs + All Subjects Summary Tab */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Class subjects in order">
            <button
              type="button"
              role="tab"
              aria-selected={isAllSubjectsView}
              onClick={() => setSelectedSubjectId(ALL_SUBJECTS_TAB_ID)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isAllSubjectsView
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid size={14} />
              <span>All Subjects</span>
              <span className="urdu-text text-xs font-normal opacity-85">(تمام مضامین)</span>
            </button>

            {orderedSubjects.map((sub, idx) => {
              const isSelected = String(sub.id) === String(selectedSubjectId);
              const filled = subjectProgressMap[sub.id] || 0;
              const isComplete = draft.length > 0 && filled === draft.length;

              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                      : isComplete
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100/70'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="tabular-nums opacity-75">{idx + 1}.</span>
                  <span className="urdu-text">{sub.nameUrdu}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? 'text-orange-100' : isComplete ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {filled}/{draft.length}
                  </span>
                </button>
              );
            })}

            {missingGlobalCount > 0 && !includeAllGlobalSubjects && (
              <button
                type="button"
                onClick={() => setIncludeAllGlobalSubjects(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-400 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                title="Show remaining subjects from school subject list"
              >
                <Plus size={14} /> Show {missingGlobalCount} More Subject{missingGlobalCount === 1 ? '' : 's'}
              </button>
            )}
          </div>

          {/* Search + Auto-Fill Formative from Summative Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            <div className="relative flex-1 min-w-[200px] sm:flex-initial sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search student or roll no..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2" dir="ltr">
              {!isAllSubjectsView && !isSpecialSubject && (
                <>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-900 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={autoFillFormative}
                      onChange={e => setAutoFillFormative(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-blue-700"
                    />
                    <span>Auto-Fill Formative from Summative</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoFillFormativeForSubject}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0"
                    title="Calculate proportional Formative marks from Summative marks for all students in this subject"
                  >
                    <Sparkles size={14} /> Fill Formative from Summative
                  </button>
                </>
              )}

              {isAllSubjectsView && (
                <button
                  type="button"
                  onClick={handleAutoFillFormativeForAllSubjects}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles size={14} /> Auto-Fill Formative (All Subjects)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedbackMessage && (
        <div
          role="status"
          className="border-b border-emerald-200 bg-emerald-50 px-4 py-3 md:px-6 flex items-center justify-between gap-3 text-sm font-medium text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <Check size={16} className="text-emerald-700 shrink-0" />
            {feedbackMessage}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Table Area */}
      <div className="overflow-x-auto max-h-[60vh]">
        {filteredStudents.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-500">
            No students match "{searchQuery}".
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mx-2 font-semibold text-slate-900 underline"
            >
              Clear search
            </button>
          </div>
        ) : isAllSubjectsView ? (
          /* All Subjects Overview Matrix */
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs font-semibold sticky top-0 z-10">
              <tr>
                <th className="py-3 px-3 w-16 text-center whitespace-nowrap">Roll</th>
                <th className="py-3 px-3 text-right min-w-[170px] whitespace-nowrap">
                  Student Name <span className="urdu-text font-normal">(طالب علم)</span>
                </th>
                {orderedSubjects.map((sub, idx) => (
                  <th
                    key={sub.id}
                    onClick={() => setSelectedSubjectId(sub.id)}
                    className="py-2.5 px-2.5 text-center whitespace-nowrap min-w-[96px] cursor-pointer hover:bg-orange-50 transition-colors"
                    title={`Click to enter marks for ${sub.name}`}
                  >
                    <div className="urdu-text text-sm font-bold text-slate-800">
                      {idx + 1}. {sub.nameUrdu}
                    </div>
                    <div className="text-[10px] font-medium text-orange-700 mt-0.5">
                      {sub.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStudents.map(student => (
                <tr key={student.id} className="bg-white hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 text-center font-semibold text-slate-700 tabular-nums">
                    {student.rollNo}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="font-bold text-sm text-slate-900 urdu-text leading-relaxed">
                      {student.name}
                    </div>
                    {student.nameMarathi && (
                      <div className="text-xs text-slate-500" dir="ltr">
                        {student.nameMarathi}
                      </div>
                    )}
                  </td>
                  {orderedSubjects.map(sub => {
                    const m = student.marks.find(x => String(x.id) === String(sub.id));
                    const term = m ? m[activeTerm] : null;
                    const special = SPECIAL_SUBJECT_IDS.includes(String(sub.id));
                    return (
                      <td
                        key={sub.id}
                        onClick={() => setSelectedSubjectId(sub.id)}
                        className="py-2 px-2 text-center cursor-pointer hover:bg-orange-50/70 transition-colors tabular-nums"
                        title={`Edit ${sub.name} marks`}
                      >
                        {term && (term.grandTotal || term.grade) ? (
                          <div>
                            <div className="font-bold text-sm text-slate-900">
                              {term.grandTotal || '—'}{' '}
                              {term.grade && (
                                <span className="text-xs font-semibold text-emerald-800">
                                  ({term.grade})
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              F:{term.formative.total || '—'}
                              {!special && ` · S:${term.summative.total || '—'}`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          /* Single Subject Sequential Entry Table */
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs font-semibold sticky top-0 z-10">
              <tr>
                <th className="py-3 px-3 w-16 text-center whitespace-nowrap">Roll</th>
                <th className="py-3 px-3 text-right min-w-[170px] whitespace-nowrap">
                  Student Name <span className="urdu-text font-normal">(طالب علم)</span>
                </th>
                {activeFields.map(f => {
                  const maxStr = referenceMaxMarks[f.key];
                  const isDisabledCol =
                    (evaluationType === 'formative' && isSpecialSubject && f.key === 'test') ||
                    maxStr === '-';
                  return (
                    <th
                      key={f.key}
                      className={`py-2.5 px-2 text-center whitespace-nowrap min-w-[82px] ${
                        isDisabledCol ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="urdu-text text-sm font-bold text-slate-800">{f.label}</div>
                      <div className="text-[11px] font-medium text-slate-500 tabular-nums mt-0.5">
                        {f.labelEn}
                        {maxStr && maxStr !== '-' ? ` / ${maxStr}` : ''}
                      </div>
                    </th>
                  );
                })}
                <th className="py-2.5 px-3 text-center whitespace-nowrap bg-slate-100/80 min-w-[78px]">
                  <div className="urdu-text text-sm font-bold text-slate-800">
                    {evaluationType === 'formative' ? 'تشکیلی کل' : 'تکمیلی کل'}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 tabular-nums mt-0.5">
                    {evaluationType === 'formative' ? 'Form.' : 'Summ.'}
                    {referenceMaxMarks.total ? ` / ${referenceMaxMarks.total}` : ''}
                  </div>
                </th>
                {!isSpecialSubject && (
                  <th className="py-2.5 px-3 text-center whitespace-nowrap bg-blue-50/70 min-w-[82px]">
                    <div className="urdu-text text-sm font-bold text-blue-900">
                      {evaluationType === 'summative' ? 'تشکیلی' : 'تکمیلی'}
                    </div>
                    <div className="text-[11px] font-medium text-blue-700 mt-0.5">
                      {evaluationType === 'summative' ? 'Form. (Auto)' : 'Summ.'}
                    </div>
                  </th>
                )}
                <th className="py-2.5 px-3 text-center whitespace-nowrap bg-slate-100/80 min-w-[74px]">
                  <div className="urdu-text text-sm font-bold text-slate-800">مجموعہ</div>
                  <div className="text-[11px] font-medium text-slate-500 mt-0.5">Grand</div>
                </th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap bg-slate-100/80 min-w-[70px]">
                  <div className="urdu-text text-sm font-bold text-slate-800">گریڈ</div>
                  <div className="text-[11px] font-medium text-slate-500 mt-0.5">Grade</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStudents.map((student, rowIdx) => {
                const mark = student.marks.find(m => String(m.id) === String(selectedSubjectId));
                const term = mark ? mark[activeTerm] : null;
                if (!term) return null;

                const isModified = dirtyStudentIds.has(student.id);
                const fRec = term.formative as unknown as Record<string, string>;
                const sRec = term.summative as unknown as Record<string, string>;
                const fMaxRec = term.formativeMax as unknown as Record<string, string>;
                const sMaxRec = term.summativeMax as unknown as Record<string, string>;

                return (
                  <tr
                    key={student.id}
                    className={`transition-colors ${
                      isModified ? 'bg-orange-50/40 hover:bg-orange-50/70' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-700 tabular-nums">
                      {student.rollNo}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="font-bold text-sm sm:text-base text-slate-900 urdu-text leading-relaxed">
                        {student.name}
                      </div>
                      {student.nameMarathi && (
                        <div className="text-xs text-slate-500" dir="ltr">
                          {student.nameMarathi}
                        </div>
                      )}
                    </td>
                    {activeFields.map(f => {
                      const val = evaluationType === 'formative' ? fRec[f.key] || '' : sRec[f.key] || '';
                      const maxStr =
                        evaluationType === 'formative' ? fMaxRec[f.key] : sMaxRec[f.key];
                      const maxNum = parseFloat(maxStr);
                      const valNum = parseFloat(val);
                      const isOverMax = !isNaN(maxNum) && !isNaN(valNum) && valNum > maxNum;
                      const isFieldDisabled =
                        (evaluationType === 'formative' && isSpecialSubject && f.key === 'test') ||
                        maxStr === '-';

                      return (
                        <td key={f.key} className="p-1.5 text-center">
                          <input
                            ref={el => {
                              inputRefs.current[`${rowIdx}:${f.key}`] = el;
                            }}
                            type="text"
                            inputMode="decimal"
                            dir="ltr"
                            disabled={isFieldDisabled}
                            value={val}
                            onChange={e => handleMarkChange(student.id, f.key, e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, f.key)}
                            placeholder={isFieldDisabled ? '-' : ''}
                            title={
                              isOverMax
                                ? `Entered value (${val}) exceeds max marks (${maxStr})`
                                : maxStr && maxStr !== '-'
                                ? `Max: ${maxStr}`
                                : undefined
                            }
                            className={`w-full min-w-[60px] rounded-md border px-2 py-2 text-center text-sm font-semibold tabular-nums outline-none transition-colors ${
                              isFieldDisabled
                                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                : isOverMax
                                ? 'border-red-500 bg-red-50 text-red-800 focus:ring-2 focus:ring-red-200'
                                : val.toLowerCase() === 'ab'
                                ? 'border-amber-400 bg-amber-50 text-amber-800 focus:ring-2 focus:ring-amber-200'
                                : 'border-slate-300 bg-white text-slate-900 focus:border-orange-600 focus:ring-2 focus:ring-orange-100'
                            }`}
                          />
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-center bg-slate-50/80 font-bold text-sm text-emerald-900 tabular-nums">
                      {(evaluationType === 'formative' ? term.formative.total : term.summative.total) || '—'}
                    </td>
                    {!isSpecialSubject && (
                      <td
                        onClick={() =>
                          setEvaluationType(prev => (prev === 'summative' ? 'formative' : 'summative'))
                        }
                        title={
                          evaluationType === 'summative'
                            ? 'Click to switch to Formative and edit individual marks'
                            : 'Click to switch to Summative'
                        }
                        className="py-2.5 px-3 text-center bg-blue-50/50 font-bold text-sm text-blue-900 tabular-nums cursor-pointer hover:bg-blue-100/70 transition-colors"
                      >
                        {(evaluationType === 'summative' ? term.formative.total : term.summative.total) || '—'}
                      </td>
                    )}
                    <td className="py-2.5 px-3 text-center bg-slate-50/80 font-bold text-sm text-slate-900 tabular-nums">
                      {term.grandTotal || '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-center font-bold text-sm tabular-nums ${
                        term.grade === 'Ab'
                          ? 'bg-amber-50 text-amber-800'
                          : term.grade
                          ? 'bg-emerald-50/70 text-emerald-900'
                          : 'bg-slate-50/80 text-slate-400'
                      }`}
                    >
                      {term.grade || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer Save Bar */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          {isAllSubjectsView ? (
            <span>Click any subject column header or cell to edit that subject&apos;s marks directly.</span>
          ) : (
            <span>
              Tip: Type <strong className="font-semibold text-slate-700">Ab</strong> for Absent · Press{' '}
              <strong className="font-semibold text-slate-700">Enter / ↓</strong> for next student ·
              Switch to <strong className="font-semibold text-slate-700">Formative</strong> anytime to edit auto-filled marks.
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => persistDraft(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Save size={16} />
            <span>Save Marks</span>
          </button>
          {hasNextSubject && (
            <button
              type="button"
              onClick={() => persistDraft(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <span>Save & Next Subject</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickMarksEntry;
