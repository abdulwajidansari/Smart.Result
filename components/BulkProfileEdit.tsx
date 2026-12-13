import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Student, ClassEntity, Gender } from '../types';
import { saveStudentsBatch, getInitialPhysical } from '../services/storage';
import {
  Save,
  RotateCcw,
  Search,
  Check,
  X,
  UserPlus,
  Plus,
  Copy,
  ListOrdered,
  Users,
  CreditCard,
  Activity,
  Phone,
  GraduationCap,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';

interface BulkProfileEditProps {
  students: Student[];
  activeClass: ClassEntity;
  onSaveComplete: () => void;
  onAddStudent: () => void;
  onAddSample: () => void;
}

type ProfileCategory = 'roll' | 'ids' | 'physical1' | 'physical2' | 'personal' | 'contact' | 'academic';

interface CategoryDef {
  id: ProfileCategory;
  label: string;
  labelUrdu: string;
  description: string;
  icon: React.ReactNode;
}

const CATEGORIES: CategoryDef[] = [
  {
    id: 'roll',
    label: 'Roll Numbers',
    labelUrdu: 'رول نمبر',
    description: 'Change any roll number and students automatically arrange in Roll No serial order.',
    icon: <ListOrdered size={15} />,
  },
  {
    id: 'ids',
    label: 'IDs & Numbers',
    labelUrdu: 'آدھار / PEN ID',
    description: 'Edit GR No, Aadhar Number, and PEN ID for the entire class at once.',
    icon: <CreditCard size={15} />,
  },
  {
    id: 'physical1',
    label: 'Physical (Term 1)',
    labelUrdu: 'جسمانی اول',
    description: 'Update Term 1 Age, Height, and Weight for all students together.',
    icon: <Activity size={15} />,
  },
  {
    id: 'physical2',
    label: 'Physical (Term 2)',
    labelUrdu: 'جسمانی دوم',
    description: 'Update Term 2 Age, Height, and Weight, or copy values from Term 1.',
    icon: <Activity size={15} />,
  },
  {
    id: 'personal',
    label: 'Personal & Family',
    labelUrdu: 'ذاتی و خاندانی',
    description: 'Bulk edit student names, parents names, gender, and date of birth.',
    icon: <Users size={15} />,
  },
  {
    id: 'contact',
    label: 'Contact & Address',
    labelUrdu: 'رابطہ و پتہ',
    description: 'Update parent mobile numbers and home addresses across the class.',
    icon: <Phone size={15} />,
  },
  {
    id: 'academic',
    label: 'Academic & Class',
    labelUrdu: 'تعلیمی معلومات',
    description: 'Manage Roll Nos, Division, Medium, Mother Tongue, and school dates.',
    icon: <GraduationCap size={15} />,
  },
];

const sortStudentsByRoll = (list: Student[]): Student[] =>
  list
    .map((student, index) => ({ student, index }))
    .sort((a, b) => {
      const rA = parseInt(a.student.rollNo, 10);
      const rB = parseInt(b.student.rollNo, 10);
      const validA = !isNaN(rA);
      const validB = !isNaN(rB);
      if (validA && validB && rA !== rB) return rA - rB;
      if (validA && !validB) return -1;
      if (!validA && validB) return 1;
      return a.index - b.index;
    })
    .map(item => item.student);

const cloneStudents = (list: Student[]): Student[] =>
  list.map(s => ({
    ...s,
    physical1: { ...getInitialPhysical(), ...(s.physical1 || {}) },
    physical2: { ...getInitialPhysical(), ...(s.physical2 || {}) },
  }));

const BulkProfileEdit: React.FC<BulkProfileEditProps> = ({
  students,
  activeClass,
  onSaveComplete,
  onAddStudent,
  onAddSample,
}) => {
  const [category, setCategory] = useState<ProfileCategory>('roll');
  const [draft, setDraft] = useState<Student[]>(() => sortStudentsByRoll(cloneStudents(students)));
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [autoShiftSerial, setAutoShiftSerial] = useState<boolean>(true);
  const [lastMovedId, setLastMovedId] = useState<string | null>(null);

  // Quick-fill state for Academic class-wide fields
  const [applyField, setApplyField] = useState<'division' | 'medium' | 'motherTongue' | 'reopeningDate' | 'issueDate'>('division');
  const [applyValue, setApplyValue] = useState<string>('');

  const inputRefs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});
  const rollFocusStartRef = useRef<Record<string, string>>({});

  useEffect(() => {
    setDraft(sortStudentsByRoll(cloneStudents(students)));
    setDirtyIds(new Set());
  }, [students]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  useEffect(() => {
    if (!lastMovedId) return;
    const timer = window.setTimeout(() => setLastMovedId(null), 2200);
    return () => window.clearTimeout(timer);
  }, [lastMovedId]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return draft;
    return draft.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        (s.nameMarathi || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q) ||
        String(s.grNo || '').toLowerCase().includes(q) ||
        String(s.aadharNo || '').toLowerCase().includes(q) ||
        String(s.panId || '').toLowerCase().includes(q)
    );
  }, [draft, searchQuery]);

  const hasUnsavedChanges = dirtyIds.size > 0;

  const updateStudentField = (
    studentId: string,
    field: keyof Student,
    value: string
  ) => {
    setDraft(prev =>
      prev.map(s => (s.id === studentId ? { ...s, [field]: value } : s))
    );
    setDirtyIds(prev => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const updatePhysicalField = (
    studentId: string,
    term: 'physical1' | 'physical2',
    field: 'age' | 'height' | 'weight',
    value: string
  ) => {
    setDraft(prev =>
      prev.map(s => {
        if (s.id !== studentId) return s;
        const existing = s[term] || getInitialPhysical();
        return {
          ...s,
          [term]: { ...existing, [field]: value },
        };
      })
    );
    setDirtyIds(prev => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
  };

  const handleCopyPhysicalTerm1To2 = () => {
    setDraft(prev =>
      prev.map(s => ({
        ...s,
        physical2: {
          age: s.physical1?.age || '',
          height: s.physical1?.height || '',
          weight: s.physical1?.weight || '',
        },
      }))
    );
    setDirtyIds(new Set(draft.map(s => s.id)));
    setFeedbackMessage('Copied Term 1 physical stats into Term 2. Click Save All Changes to persist.');
  };

  const handleApplyToAll = () => {
    const trimmed = applyValue.trim();
    if (!trimmed) return;
    setDraft(prev => prev.map(s => ({ ...s, [applyField]: trimmed })));
    setDirtyIds(new Set(draft.map(s => s.id)));
    setFeedbackMessage(`Applied "${trimmed}" to all ${draft.length} students. Click Save All Changes to save.`);
  };

  const handleAutoSerialRollNos = () => {
    const sorted = sortStudentsByRoll(draft);
    const renumbered = sorted.map((s, idx) => ({ ...s, rollNo: String(idx + 1) }));
    setDraft(renumbered);
    setDirtyIds(new Set(renumbered.map(s => s.id)));
    setFeedbackMessage('Assigned sequential Roll Numbers (1 to ' + renumbered.length + '). Click Save All Changes to confirm.');
  };

  const handleSortByRollNo = () => {
    setDraft(prev => sortStudentsByRoll(prev));
    setFeedbackMessage('Students arranged in ascending Roll Number order.');
  };

  const handleRollFocus = (studentId: string, currentRoll: string) => {
    rollFocusStartRef.current[studentId] = currentRoll;
  };

  const commitRollNumberChange = (studentId: string) => {
    const startValue = rollFocusStartRef.current[studentId];
    const target = draft.find(s => s.id === studentId);
    if (!target) return;

    const trimmed = (target.rollNo || '').trim();
    if (startValue !== undefined && startValue.trim() === trimmed) {
      return;
    }

    const parsedNum = parseInt(trimmed, 10);
    if (autoShiftSerial && !isNaN(parsedNum) && parsedNum >= 1) {
      const others = sortStudentsByRoll(draft.filter(s => s.id !== studentId));
      const insertIndex = Math.max(0, Math.min(parsedNum - 1, others.length));
      const reordered = [
        ...others.slice(0, insertIndex),
        target,
        ...others.slice(insertIndex),
      ].map((s, idx) => ({ ...s, rollNo: String(idx + 1) }));

      const changedIds = new Set(dirtyIds);
      reordered.forEach(updated => {
        const old = draft.find(o => o.id === updated.id);
        if (!old || old.rollNo !== updated.rollNo) {
          changedIds.add(updated.id);
        }
      });
      changedIds.add(studentId);

      setDraft(reordered);
      setDirtyIds(changedIds);
      setLastMovedId(studentId);
      setFeedbackMessage(
        `Moved "${target.name}" to Roll ${insertIndex + 1} — all students arranged serially (1–${reordered.length}).`
      );
    } else {
      const sorted = sortStudentsByRoll(
        draft.map(s => (s.id === studentId ? { ...s, rollNo: trimmed } : s))
      );
      setDraft(sorted);
      setDirtyIds(prev => {
        const next = new Set(prev);
        next.add(studentId);
        return next;
      });
      setLastMovedId(studentId);
      setFeedbackMessage(`Updated roll number for "${target.name}" and arranged students in serial order.`);
    }

    rollFocusStartRef.current[studentId] = trimmed;
  };

  const handleMoveStudentStep = (studentId: string, direction: -1 | 1) => {
    const idx = draft.findIndex(s => s.id === studentId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= draft.length) return;

    const next = [...draft];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);

    const renumbered = next.map((s, i) => ({ ...s, rollNo: String(i + 1) }));
    const changedIds = new Set(dirtyIds);
    renumbered.forEach(updated => {
      const old = draft.find(o => o.id === updated.id);
      if (!old || old.rollNo !== updated.rollNo) {
        changedIds.add(updated.id);
      }
    });

    setDraft(renumbered);
    setDirtyIds(changedIds);
    setLastMovedId(studentId);
  };

  const handleReset = () => {
    setDraft(sortStudentsByRoll(cloneStudents(students)));
    setDirtyIds(new Set());
    setFeedbackMessage(null);
  };

  const handleSaveAll = () => {
    if (draft.length === 0) return;
    const sortedForSave = sortStudentsByRoll(draft);
    setDraft(sortedForSave);
    saveStudentsBatch(sortedForSave);
    const modifiedCount = dirtyIds.size || sortedForSave.length;
    setDirtyIds(new Set());
    const catMeta = CATEGORIES.find(c => c.id === category);
    setFeedbackMessage(
      `Saved ${catMeta?.label || 'profile'} changes for ${modifiedCount} student${modifiedCount === 1 ? '' : 's'} in ${activeClass.name}.`
    );
    onSaveComplete();
  };

  const handleKeyNav = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIdx: number,
    colKey: string
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = inputRefs.current[`${rowIdx + 1}:${colKey}`];
      if (next) {
        next.focus();
        if ('select' in next && typeof next.select === 'function') next.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = inputRefs.current[`${rowIdx - 1}:${colKey}`];
      if (prev) {
        prev.focus();
        if ('select' in prev && typeof prev.select === 'function') prev.select();
      }
    }
  };

  const categoryCompletion = useMemo(() => {
    let filled = 0;
    draft.forEach(s => {
      if (category === 'roll') {
        if ((s.rollNo || '').trim()) filled += 1;
      } else if (category === 'ids') {
        if ((s.aadharNo || '').trim() && (s.panId || '').trim()) filled += 1;
      } else if (category === 'physical1') {
        if (s.physical1?.age && s.physical1?.height && s.physical1?.weight) filled += 1;
      } else if (category === 'physical2') {
        if (s.physical2?.age && s.physical2?.height && s.physical2?.weight) filled += 1;
      } else if (category === 'personal') {
        if ((s.name || '').trim() && (s.fatherName || '').trim() && (s.dob || '').trim()) filled += 1;
      } else if (category === 'contact') {
        if ((s.mobile || '').trim() && (s.address || '').trim()) filled += 1;
      } else if (category === 'academic') {
        if ((s.rollNo || '').trim() && (s.division || '').trim()) filled += 1;
      }
    });
    return filled;
  }, [draft, category]);

  if (students.length === 0) {
    return (
      <div className="p-10 text-center font-sans">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Users size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          No students in {activeClass.name} yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add students to this class to update profiles in bulk by category.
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

  const activeCategoryMeta = CATEGORIES.find(c => c.id === category)!;
  const inputClass =
    'w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200 transition-colors';

  return (
    <div className="font-sans bg-white">
      {/* Top Category Bar & Save Controls */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 md:px-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 tabular-nums">
              <span className="font-semibold text-slate-900">{activeCategoryMeta.label}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="urdu-text text-slate-700">{activeCategoryMeta.labelUrdu}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Complete <strong className="text-slate-900 font-semibold">{categoryCompletion}/{draft.length}</strong>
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
            <p className="text-xs text-slate-500 mt-1">{activeCategoryMeta.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              <Save size={16} />
              <span>Save All Changes</span>
            </button>
          </div>
        </div>

        {/* Category Selector Tabs */}
        <div
          className="flex flex-wrap gap-1.5 rounded-lg bg-slate-200/75 p-1"
          role="tablist"
          aria-label="Profile field category"
        >
          {CATEGORIES.map(cat => {
            const isActive = cat.id === category;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <span className="urdu-text text-xs font-normal opacity-80">({cat.labelUrdu})</span>
              </button>
            );
          })}
        </div>

        {/* Search + Contextual Category Helpers */}
        <div className="pt-2 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] sm:flex-initial sm:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search name, roll, GR, Aadhar..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          {/* Contextual Tools per Category */}
          <div className="flex flex-wrap items-center gap-2">
            {category === 'roll' && (
              <div className="flex flex-wrap items-center gap-2" dir="ltr">
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={autoShiftSerial}
                    onChange={e => setAutoShiftSerial(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-indigo-700"
                  />
                  <span>Auto-Shift Serial (1, 2, 3...)</span>
                </label>
                <button
                  type="button"
                  onClick={handleSortByRollNo}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowUpDown size={14} /> Sort by Roll No
                </button>
                <button
                  type="button"
                  onClick={handleAutoSerialRollNos}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <ListOrdered size={14} /> Reset Serial 1–{draft.length}
                </button>
              </div>
            )}

            {category === 'physical2' && (
              <button
                type="button"
                onClick={handleCopyPhysicalTerm1To2}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Copy size={14} /> Copy Term 1 → Term 2
              </button>
            )}

            {category === 'academic' && (
              <div className="flex flex-wrap items-center gap-2" dir="ltr">
                <select
                  value={applyField}
                  onChange={e => setApplyField(e.target.value as any)}
                  aria-label="Field to apply to all"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="division">Division</option>
                  <option value="medium">Medium</option>
                  <option value="motherTongue">Mother Tongue</option>
                  <option value="reopeningDate">Reopening Date</option>
                  <option value="issueDate">Issue Date</option>
                </select>
                <input
                  type={applyField === 'reopeningDate' || applyField === 'issueDate' ? 'date' : 'text'}
                  value={applyValue}
                  onChange={e => setApplyValue(e.target.value)}
                  placeholder="Value for all..."
                  className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-600"
                />
                <button
                  type="button"
                  onClick={handleApplyToAll}
                  disabled={!applyValue.trim()}
                  className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  Apply to All
                </button>
                <button
                  type="button"
                  onClick={handleAutoSerialRollNos}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  title="Reassign roll numbers 1, 2, 3... sequentially"
                >
                  <ListOrdered size={14} /> Auto-Serial Roll Nos
                </button>
              </div>
            )}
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

      {/* Spreadsheet-Style Category Table */}
      <div className="overflow-x-auto max-h-[62vh]">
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
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs font-semibold sticky top-0 z-10">
              <tr>
                <th className="py-3 px-3 w-20 text-center whitespace-nowrap">
                  {category === 'roll' ? 'Serial' : 'Roll'}
                </th>
                <th className="py-3 px-3 text-right min-w-[180px] whitespace-nowrap">
                  Student Name <span className="urdu-text font-normal">(طالب علم)</span>
                </th>

                {category === 'roll' && (
                  <>
                    <th className="py-3 px-3 text-center w-36 whitespace-nowrap">
                      Roll No <span className="urdu-text font-normal">(رول نمبر)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[110px] whitespace-nowrap hidden sm:table-cell">
                      GR No <span className="urdu-text font-normal">(جی آر)</span>
                    </th>
                    <th className="py-3 px-3 text-center w-32 whitespace-nowrap">
                      Reorder <span className="urdu-text font-normal">(ترتیب)</span>
                    </th>
                  </>
                )}

                {category === 'ids' && (
                  <>
                    <th className="py-3 px-3 text-center min-w-[130px] whitespace-nowrap">
                      GR No <span className="urdu-text font-normal">(جی آر نمبر)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[190px] whitespace-nowrap">
                      Aadhar No <span className="urdu-text font-normal">(آدھار نمبر)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[180px] whitespace-nowrap">
                      PEN ID <span className="urdu-text font-normal">(پین آئی ڈی)</span>
                    </th>
                  </>
                )}

                {(category === 'physical1' || category === 'physical2') && (
                  <>
                    <th className="py-3 px-3 text-center min-w-[120px] whitespace-nowrap">
                      Age <span className="urdu-text font-normal">(عمر)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[140px] whitespace-nowrap">
                      Height cm <span className="urdu-text font-normal">(اونچائی)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[140px] whitespace-nowrap">
                      Weight kg <span className="urdu-text font-normal">(وزن)</span>
                    </th>
                  </>
                )}

                {category === 'personal' && (
                  <>
                    <th className="py-3 px-3 text-right min-w-[170px] whitespace-nowrap">
                      Name Urdu <span className="urdu-text font-normal">(نام)</span>
                    </th>
                    <th className="py-3 px-3 text-left min-w-[170px] whitespace-nowrap">
                      Name Marathi / English
                    </th>
                    <th className="py-3 px-3 text-right min-w-[150px] whitespace-nowrap">
                      Father <span className="urdu-text font-normal">(والد)</span>
                    </th>
                    <th className="py-3 px-3 text-right min-w-[150px] whitespace-nowrap">
                      Mother <span className="urdu-text font-normal">(والدہ)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[115px] whitespace-nowrap">
                      Gender
                    </th>
                    <th className="py-3 px-3 text-center min-w-[145px] whitespace-nowrap">
                      DOB <span className="urdu-text font-normal">(پیدائش)</span>
                    </th>
                  </>
                )}

                {category === 'contact' && (
                  <>
                    <th className="py-3 px-3 text-center min-w-[170px] whitespace-nowrap">
                      Mobile No <span className="urdu-text font-normal">(موبائل)</span>
                    </th>
                    <th className="py-3 px-3 text-right min-w-[280px] whitespace-nowrap">
                      Address <span className="urdu-text font-normal">(پتہ)</span>
                    </th>
                  </>
                )}

                {category === 'academic' && (
                  <>
                    <th className="py-3 px-3 text-center min-w-[90px] whitespace-nowrap">
                      Roll No
                    </th>
                    <th className="py-3 px-3 text-center min-w-[90px] whitespace-nowrap">
                      Division
                    </th>
                    <th className="py-3 px-3 text-center min-w-[120px] whitespace-nowrap">
                      Medium <span className="urdu-text font-normal">(میڈیم)</span>
                    </th>
                    <th className="py-3 px-3 text-center min-w-[130px] whitespace-nowrap">
                      Mother Tongue
                    </th>
                    <th className="py-3 px-3 text-center min-w-[145px] whitespace-nowrap">
                      Reopening Date
                    </th>
                    <th className="py-3 px-3 text-center min-w-[145px] whitespace-nowrap">
                      Issue Date
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStudents.map((student, rowIdx) => {
                const isModified = dirtyIds.has(student.id);
                const isJustMoved = lastMovedId === student.id;
                const fullIdx = draft.findIndex(s => s.id === student.id);
                return (
                  <tr
                    key={student.id}
                    className={`transition-colors ${
                      isJustMoved
                        ? 'bg-emerald-50 hover:bg-emerald-100/70'
                        : isModified
                        ? 'bg-indigo-50/40 hover:bg-indigo-50/70'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-700 tabular-nums">
                      {category === 'roll' ? fullIdx + 1 : student.rollNo}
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

                    {category === 'roll' && (
                      <>
                        <td className="py-2 px-3 text-center">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:rollMain`] = el; }}
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={student.rollNo || ''}
                            onFocus={() => handleRollFocus(student.id, student.rollNo || '')}
                            onChange={e => updateStudentField(student.id, 'rollNo', e.target.value)}
                            onBlur={() => commitRollNumberChange(student.id)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRollNumberChange(student.id);
                                (e.currentTarget as HTMLInputElement).blur();
                              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                handleKeyNav(e, rowIdx, 'rollMain');
                              }
                            }}
                            aria-label={`Roll number for ${student.name}`}
                            className={`${inputClass} w-24 mx-auto text-center tabular-nums font-bold text-base`}
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center text-sm text-slate-500 tabular-nums hidden sm:table-cell">
                          {student.grNo || '—'}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="inline-flex items-center gap-1" dir="ltr">
                            <button
                              type="button"
                              onClick={() => handleMoveStudentStep(student.id, -1)}
                              disabled={fullIdx <= 0}
                              title="Move Up"
                              aria-label={`Move ${student.name} up`}
                              className="p-2 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveStudentStep(student.id, 1)}
                              disabled={fullIdx >= draft.length - 1}
                              title="Move Down"
                              aria-label={`Move ${student.name} down`}
                              className="p-2 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowDown size={15} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}

                    {category === 'ids' && (
                      <>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:grNo`] = el; }}
                            type="text"
                            dir="ltr"
                            value={student.grNo || ''}
                            onChange={e => updateStudentField(student.id, 'grNo', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'grNo')}
                            placeholder="GR No"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:aadharNo`] = el; }}
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={student.aadharNo || ''}
                            onChange={e => updateStudentField(student.id, 'aadharNo', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'aadharNo')}
                            placeholder="12-digit Aadhar"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:panId`] = el; }}
                            type="text"
                            dir="ltr"
                            value={student.panId || ''}
                            onChange={e => updateStudentField(student.id, 'panId', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'panId')}
                            placeholder="PEN ID"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                      </>
                    )}

                    {(category === 'physical1' || category === 'physical2') && (
                      <>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:age`] = el; }}
                            type="text"
                            inputMode="decimal"
                            dir="ltr"
                            value={student[category]?.age || ''}
                            onChange={e => updatePhysicalField(student.id, category, 'age', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'age')}
                            placeholder="e.g. 10"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:height`] = el; }}
                            type="text"
                            inputMode="decimal"
                            dir="ltr"
                            value={student[category]?.height || ''}
                            onChange={e => updatePhysicalField(student.id, category, 'height', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'height')}
                            placeholder="cm"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:weight`] = el; }}
                            type="text"
                            inputMode="decimal"
                            dir="ltr"
                            value={student[category]?.weight || ''}
                            onChange={e => updatePhysicalField(student.id, category, 'weight', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'weight')}
                            placeholder="kg"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                      </>
                    )}

                    {category === 'personal' && (
                      <>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:name`] = el; }}
                            type="text"
                            value={student.name || ''}
                            onChange={e => updateStudentField(student.id, 'name', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'name')}
                            className={`${inputClass} urdu-text text-right`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:nameMarathi`] = el; }}
                            type="text"
                            dir="ltr"
                            value={student.nameMarathi || ''}
                            onChange={e => updateStudentField(student.id, 'nameMarathi', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'nameMarathi')}
                            className={`${inputClass} text-left`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:fatherName`] = el; }}
                            type="text"
                            value={student.fatherName || ''}
                            onChange={e => updateStudentField(student.id, 'fatherName', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'fatherName')}
                            className={`${inputClass} urdu-text text-right`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:motherName`] = el; }}
                            type="text"
                            value={student.motherName || ''}
                            onChange={e => updateStudentField(student.id, 'motherName', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'motherName')}
                            className={`${inputClass} urdu-text text-right`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            ref={el => { inputRefs.current[`${rowIdx}:gender`] = el; }}
                            value={student.gender || Gender.BOY}
                            onChange={e => updateStudentField(student.id, 'gender', e.target.value)}
                            className={`${inputClass} text-center`}
                          >
                            <option value={Gender.BOY}>Boy (لڑکا)</option>
                            <option value={Gender.GIRL}>Girl (لڑکی)</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:dob`] = el; }}
                            type="date"
                            dir="ltr"
                            value={student.dob || ''}
                            onChange={e => updateStudentField(student.id, 'dob', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'dob')}
                            className={`${inputClass} text-center tabular-nums`}
                          />
                        </td>
                      </>
                    )}

                    {category === 'contact' && (
                      <>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:mobile`] = el; }}
                            type="text"
                            inputMode="tel"
                            dir="ltr"
                            value={student.mobile || ''}
                            onChange={e => updateStudentField(student.id, 'mobile', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'mobile')}
                            placeholder="10-digit mobile"
                            className={`${inputClass} text-center tabular-nums font-medium`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:address`] = el; }}
                            type="text"
                            value={student.address || ''}
                            onChange={e => updateStudentField(student.id, 'address', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'address')}
                            placeholder="Address / پتہ"
                            className={`${inputClass} urdu-text text-right`}
                          />
                        </td>
                      </>
                    )}

                    {category === 'academic' && (
                      <>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:rollNo`] = el; }}
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={student.rollNo || ''}
                            onFocus={() => handleRollFocus(student.id, student.rollNo || '')}
                            onChange={e => updateStudentField(student.id, 'rollNo', e.target.value)}
                            onBlur={() => commitRollNumberChange(student.id)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRollNumberChange(student.id);
                                (e.currentTarget as HTMLInputElement).blur();
                              } else {
                                handleKeyNav(e, rowIdx, 'rollNo');
                              }
                            }}
                            className={`${inputClass} text-center tabular-nums font-semibold`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:division`] = el; }}
                            type="text"
                            dir="ltr"
                            value={student.division || ''}
                            onChange={e => updateStudentField(student.id, 'division', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'division')}
                            placeholder="A"
                            className={`${inputClass} text-center`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:medium`] = el; }}
                            type="text"
                            value={student.medium || ''}
                            onChange={e => updateStudentField(student.id, 'medium', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'medium')}
                            className={`${inputClass} text-center`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:motherTongue`] = el; }}
                            type="text"
                            value={student.motherTongue || ''}
                            onChange={e => updateStudentField(student.id, 'motherTongue', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'motherTongue')}
                            className={`${inputClass} urdu-text text-center`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:reopeningDate`] = el; }}
                            type="date"
                            dir="ltr"
                            value={student.reopeningDate || ''}
                            onChange={e => updateStudentField(student.id, 'reopeningDate', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'reopeningDate')}
                            className={`${inputClass} text-center tabular-nums`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            ref={el => { inputRefs.current[`${rowIdx}:issueDate`] = el; }}
                            type="date"
                            dir="ltr"
                            value={student.issueDate || ''}
                            onChange={e => updateStudentField(student.id, 'issueDate', e.target.value)}
                            onKeyDown={e => handleKeyNav(e, rowIdx, 'issueDate')}
                            className={`${inputClass} text-center tabular-nums`}
                          />
                        </td>
                      </>
                    )}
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
          Tip: Press <strong className="font-semibold text-slate-700">Enter</strong> or{' '}
          <strong className="font-semibold text-slate-700">↑ / ↓</strong> to move quickly down the column from Roll 1 to Roll {draft.length}.
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Save size={16} />
          <span>Save All Changes</span>
        </button>
      </div>
    </div>
  );
};

export default BulkProfileEdit;
