import React, { useState, useEffect, useMemo } from 'react';
import { Student, ClassEntity, DescriptiveEntry } from '../types';
import { saveStudentsBatch, getInitialDescriptive } from '../services/storage';
import {
  DESCRIPTIVE_KEYS,
  generateRandomDescriptive,
  getRemarkOptionsForField,
  pickRandomRemark,
} from '../services/autoFill';
import {
  Save,
  RotateCcw,
  Search,
  Check,
  X,
  Shuffle,
  UserPlus,
  Plus,
  MessageSquareText,
} from 'lucide-react';

interface BulkLafziIndrajProps {
  students: Student[];
  activeClass: ClassEntity;
  onSaveComplete: () => void;
  onAddStudent: () => void;
  onAddSample: () => void;
}

interface FieldDef {
  key: keyof DescriptiveEntry;
  label: string;
  labelUrdu: string;
}

const FIELDS: FieldDef[] = [
  { key: 'art', label: 'Art', labelUrdu: 'فن' },
  { key: 'workExp', label: 'Work Exp', labelUrdu: 'عملی تجربہ' },
  { key: 'health', label: 'Health', labelUrdu: 'جسمانیات' },
  { key: 'specialProgress', label: 'Progress', labelUrdu: 'قابل ذکر ترقی' },
  { key: 'interest', label: 'Interest', labelUrdu: 'پسند / مشغلہ' },
  { key: 'improvement', label: 'Improvement', labelUrdu: 'ضروری اصلاح' },
  { key: 'personality', label: 'Personality', labelUrdu: 'شخصیت کی خوبیاں' },
];

const cloneDescriptiveStudents = (list: Student[]): Student[] =>
  list.map(s => ({
    ...s,
    descriptive: {
      term1: { ...getInitialDescriptive(), ...(s.descriptive?.term1 || {}) },
      term2: { ...getInitialDescriptive(), ...(s.descriptive?.term2 || {}) },
    },
  }));

const BulkLafziIndraj: React.FC<BulkLafziIndrajProps> = ({
  students,
  activeClass,
  onSaveComplete,
  onAddStudent,
  onAddSample,
}) => {
  const [activeTerm, setActiveTerm] = useState<'term1' | 'term2'>('term1');
  const [selectedField, setSelectedField] = useState<'all' | keyof DescriptiveEntry>('all');
  const [draft, setDraft] = useState<Student[]>(() => cloneDescriptiveStudents(students));
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft(cloneDescriptiveStudents(students));
    setDirtyIds(new Set());
  }, [students]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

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

  const completionCount = useMemo(() => {
    let filledStudents = 0;
    draft.forEach(s => {
      const desc = s.descriptive?.[activeTerm];
      if (!desc) return;
      if (selectedField === 'all') {
        if (DESCRIPTIVE_KEYS.every(k => (desc[k] || '').trim() !== '')) filledStudents += 1;
      } else if ((desc[selectedField] || '').trim() !== '') {
        filledStudents += 1;
      }
    });
    return filledStudents;
  }, [draft, activeTerm, selectedField]);

  const updateField = (
    studentId: string,
    field: keyof DescriptiveEntry,
    value: string
  ) => {
    setDraft(prev =>
      prev.map(s => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          descriptive: {
            ...s.descriptive,
            [activeTerm]: {
              ...s.descriptive[activeTerm],
              [field]: value,
            },
          },
        };
      })
    );
    setDirtyIds(prev => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const handleRandomizeStudent = (studentId: string) => {
    setDraft(prev =>
      prev.map(s => {
        if (s.id !== studentId) return s;
        const current = s.descriptive[activeTerm];
        if (selectedField === 'all') {
          const randomized = generateRandomDescriptive(s.gender, current);
          return {
            ...s,
            descriptive: {
              ...s.descriptive,
              [activeTerm]: randomized,
            },
          };
        } else {
          const nextVal = pickRandomRemark(
            selectedField,
            s.gender,
            current[selectedField] ? [current[selectedField]] : []
          );
          return {
            ...s,
            descriptive: {
              ...s.descriptive,
              [activeTerm]: {
                ...current,
                [selectedField]: nextVal,
              },
            },
          };
        }
      })
    );
    setDirtyIds(prev => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const handleRandomizeEntireClass = (onlyEmpty: boolean) => {
    const recentByField: Record<keyof DescriptiveEntry, string[]> = {
      art: [],
      workExp: [],
      health: [],
      specialProgress: [],
      interest: [],
      improvement: [],
      personality: [],
    };

    const modified = new Set(dirtyIds);
    let updatedStudentsCount = 0;

    const nextDraft = draft.map(student => {
      const current = student.descriptive[activeTerm];
      const nextTermDesc: DescriptiveEntry = { ...current };
      const targetFields =
        selectedField === 'all' ? DESCRIPTIVE_KEYS : [selectedField];

      let studentChanged = false;
      targetFields.forEach(field => {
        if (onlyEmpty && (current[field] || '').trim() !== '') return;

        const avoid = [...recentByField[field].slice(-5)];
        if (current[field]) avoid.push(current[field]);

        const picked = pickRandomRemark(field, student.gender, avoid);
        if (picked) {
          nextTermDesc[field] = picked;
          recentByField[field].push(picked);
          studentChanged = true;
        }
      });

      if (studentChanged) {
        modified.add(student.id);
        updatedStudentsCount += 1;
        return {
          ...student,
          descriptive: {
            ...student.descriptive,
            [activeTerm]: nextTermDesc,
          },
        };
      }
      return student;
    });

    setDraft(nextDraft);
    setDirtyIds(modified);
    if (updatedStudentsCount > 0) {
      setFeedbackMessage(
        `Auto-filled randomized Lafzi Indraj for ${updatedStudentsCount} student${updatedStudentsCount === 1 ? '' : 's'} (${activeTerm === 'term1' ? 'Term 1' : 'Term 2'}). You can change any student's remarks below, then click Save All.`
      );
    } else {
      setFeedbackMessage('All students already have Lafzi Indraj filled. Use "Auto Random Fill All" to refresh.');
    }
  };

  const handleReset = () => {
    setDraft(cloneDescriptiveStudents(students));
    setDirtyIds(new Set());
    setFeedbackMessage(null);
  };

  const handleSaveAll = () => {
    if (draft.length === 0) return;
    saveStudentsBatch(draft);
    const count = dirtyIds.size || draft.length;
    setDirtyIds(new Set());
    setFeedbackMessage(
      `Saved Lafzi Indraj (${activeTerm === 'term1' ? 'Term 1' : 'Term 2'}) for ${count} student${count === 1 ? '' : 's'}.`
    );
    onSaveComplete();
  };

  if (students.length === 0) {
    return (
      <div className="p-10 text-center font-sans">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <MessageSquareText size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          No students in {activeClass.name} yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add students to this class to auto-fill and edit Lafzi Indraj.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus size={16} /> Add Student
          </button>
          <button
            type="button"
            onClick={onAddSample}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={16} /> Add Sample Student
          </button>
        </div>
      </div>
    );
  }

  const hasUnsavedChanges = dirtyIds.size > 0;
  const visibleFields =
    selectedField === 'all' ? FIELDS : FIELDS.filter(f => f.key === selectedField);

  return (
    <div className="font-sans bg-white">
      {/* Top Controls */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 md:px-6 space-y-4">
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

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 tabular-nums">
              <span>
                Complete <strong className="text-slate-900 font-semibold">{completionCount}/{draft.length}</strong>
              </span>
              {hasUnsavedChanges && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold">
                    {dirtyIds.size} modified (unsaved)
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Primary Actions */}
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
              onClick={() => handleRandomizeEntireClass(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
              title="Fill only empty fields randomly"
            >
              <Shuffle size={15} /> Fill Empty Only
            </button>
            <button
              type="button"
              onClick={() => handleRandomizeEntireClass(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-amber-700 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Shuffle size={15} />
              <span>Auto Random Fill Class</span>
              <span className="urdu-text font-normal">(خودکار لفظی اندراج)</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Save size={16} />
              <span>Save All</span>
            </button>
          </div>
        </div>

        {/* Field Filter Tabs */}
        <div
          className="flex flex-wrap gap-1.5 rounded-lg bg-slate-200/75 p-1"
          role="tablist"
          aria-label="Lafzi Indraj category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedField === 'all'}
            onClick={() => setSelectedField('all')}
            className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedField === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All 7 Fields <span className="urdu-text text-xs font-normal">(تمام اندراجات)</span>
          </button>
          {FIELDS.map(f => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={selectedField === f.key}
              onClick={() => setSelectedField(f.key)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedField === f.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{f.label}</span>
              <span className="urdu-text text-xs font-normal mr-1 opacity-80">({f.labelUrdu})</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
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
          <div className="text-xs text-slate-500">
            Gender-aware remarks (Boy/Girl) are picked automatically · Change any student&apos;s remark from dropdown or type directly.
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

      {/* Student Remarks Rows */}
      <div className="divide-y divide-slate-200 max-h-[62vh] overflow-y-auto">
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
        ) : (
          filteredStudents.map(student => {
            const isModified = dirtyIds.has(student.id);
            const desc = student.descriptive[activeTerm];

            return (
              <div
                key={student.id}
                className={`px-4 py-4 md:px-6 transition-colors ${
                  isModified ? 'bg-amber-50/35' : 'bg-white'
                }`}
              >
                {/* Student Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                      Roll {student.rollNo}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-bold text-base text-slate-900 urdu-text">
                      {student.name}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500">{student.gender}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRandomizeStudent(student.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shuffle size={13} /> Randomize {selectedField === 'all' ? 'All 7' : ''}
                  </button>
                </div>

                {/* Visible Fields Grid */}
                <div
                  className={
                    visibleFields.length === 1
                      ? 'grid grid-cols-1 gap-3'
                      : 'grid grid-cols-1 lg:grid-cols-2 gap-3'
                  }
                >
                  {visibleFields.map(f => {
                    const options = getRemarkOptionsForField(f.key, student.gender);
                    const value = desc[f.key] || '';
                    const isPreset = options.includes(value);

                    return (
                      <div
                        key={f.key}
                        className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-slate-700">
                            <span className="urdu-text text-sm font-bold text-slate-900 ml-1">
                              {f.labelUrdu}
                            </span>
                            <span className="text-slate-400">({f.label})</span>
                          </label>
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Select ${f.label} for ${student.name}`}
                              value={isPreset ? value : ''}
                              onChange={e => {
                                if (e.target.value) updateField(student.id, f.key, e.target.value);
                              }}
                              className="max-w-[160px] sm:max-w-[220px] rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-amber-500"
                            >
                              <option value="">-- Dropdown منتخب کریں --</option>
                              {options.map((opt, idx) => (
                                <option key={idx} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const picked = pickRandomRemark(
                                  f.key,
                                  student.gender,
                                  value ? [value] : []
                                );
                                updateField(student.id, f.key, picked);
                              }}
                              title={`Randomize ${f.label}`}
                              aria-label={`Randomize ${f.label} for ${student.name}`}
                              className="p-1.5 rounded-md border border-slate-300 bg-white text-amber-700 hover:bg-amber-50 transition-colors"
                            >
                              <Shuffle size={13} />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={value}
                          onChange={e => updateField(student.id, f.key, e.target.value)}
                          placeholder="لکھیں یا اوپر سے منتخب کریں..."
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 urdu-text outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Save Bar */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          Auto-filled remarks can be changed anytime via dropdown, shuffle button, or custom typing.
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Save size={16} />
          <span>Save All Changes</span>
        </button>
      </div>
    </div>
  );
};

export default BulkLafziIndraj;
