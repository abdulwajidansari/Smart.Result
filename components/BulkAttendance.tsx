import React, { useState, useEffect, useMemo } from 'react';
import { Student, ClassEntity, AttendanceStatus, DEFAULT_ATTENDANCE } from '../types';
import {
  getDailyAttendance,
  getClassDailyAttendanceRecords,
  saveBulkDailyAttendance,
  saveBulkMonthlyAttendance,
} from '../services/storage';
import {
  Check,
  X,
  Save,
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCheck,
  UserX,
  UserPlus,
  Plus,
  RotateCcw,
} from 'lucide-react';

interface BulkAttendanceProps {
  students: Student[];
  activeClass: ClassEntity;
  academicYear: string;
  onSaveComplete: () => void;
  onAddStudent: () => void;
  onAddSample: () => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const getTodayString = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const shiftDate = (dateStr: string, deltaDays: number): string => {
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (dateStr: string): string => {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getMonthIndexForDate = (dateStr: string): number => {
  const parts = dateStr.split('-').map(Number);
  const monthNumber = parts[1];
  if (!monthNumber || monthNumber < 1 || monthNumber > 12) return 0;
  const monthName = MONTH_NAMES[monthNumber - 1];
  const idx = DEFAULT_ATTENDANCE.findIndex(
    m => m.month.toLowerCase() === monthName.toLowerCase()
  );
  return idx >= 0 ? idx : 0;
};

const BulkAttendance: React.FC<BulkAttendanceProps> = ({
  students,
  activeClass,
  academicYear,
  onSaveComplete,
  onAddStudent,
  onAddSample,
}) => {
  const [subMode, setSubMode] = useState<'daily' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [isDateSaved, setIsDateSaved] = useState<boolean>(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Monthly bulk editing state
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(() =>
    getMonthIndexForDate(getTodayString())
  );
  const [classWorkingDaysInput, setClassWorkingDaysInput] = useState<string>('');
  const [monthlyDraft, setMonthlyDraft] = useState<
    Record<string, { workingDays: number; presentDays: number }>
  >({});
  const [monthlyDirty, setMonthlyDirty] = useState<boolean>(false);

  const recentDates = useMemo(
    () => getClassDailyAttendanceRecords(academicYear, activeClass.name).slice(0, 7),
    [academicYear, activeClass.name, isDateSaved, lastUpdatedAt]
  );

  // Load daily attendance whenever date, class, year, or student list changes
  useEffect(() => {
    const existing = getDailyAttendance(academicYear, activeClass.name, selectedDate);
    const initial: Record<string, AttendanceStatus> = {};
    students.forEach(s => {
      initial[s.id] = existing?.records?.[s.id] || 'present';
    });
    setRecords(initial);
    setIsDateSaved(Boolean(existing));
    setLastUpdatedAt(existing?.updatedAt || null);
    setHasUnsavedChanges(false);
  }, [selectedDate, academicYear, activeClass.name, students]);

  // Load monthly draft whenever month or students change
  useEffect(() => {
    const draft: Record<string, { workingDays: number; presentDays: number }> = {};
    let commonWorkingDays = 0;
    students.forEach((s, i) => {
      const att = s.attendance?.[selectedMonthIdx] || DEFAULT_ATTENDANCE[selectedMonthIdx];
      const workingDays = Number(att?.workingDays) || 0;
      const presentDays = Number(att?.presentDays) || 0;
      draft[s.id] = { workingDays, presentDays };
      if (i === 0) commonWorkingDays = workingDays;
    });
    setMonthlyDraft(draft);
    setClassWorkingDaysInput(commonWorkingDays > 0 ? String(commonWorkingDays) : '');
    setMonthlyDirty(false);
  }, [selectedMonthIdx, students]);

  // Auto-clear feedback banner after 4 seconds
  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const activeDateMonthIdx = useMemo(
    () => getMonthIndexForDate(selectedDate),
    [selectedDate]
  );
  const activeDateMonthMeta = DEFAULT_ATTENDANCE[activeDateMonthIdx] || DEFAULT_ATTENDANCE[0];

  const stats = useMemo(() => {
    const total = students.length;
    let present = 0;
    let absent = 0;
    students.forEach(s => {
      if (records[s.id] === 'absent') {
        absent += 1;
      } else {
        present += 1;
      }
    });
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, percentage };
  }, [students, records]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter(s => {
      const status = records[s.id] || 'present';
      if (subMode === 'daily' && statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.nameMarathi || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q) ||
        String(s.grNo || '').toLowerCase().includes(q)
      );
    });
  }, [students, records, searchQuery, statusFilter, subMode]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords(prev => {
      if (prev[studentId] === status) return prev;
      return { ...prev, [studentId]: status };
    });
    setHasUnsavedChanges(true);
  };

  const toggleStudentStatus = (studentId: string) => {
    setRecords(prev => ({
      ...prev,
      [studentId]: prev[studentId] === 'absent' ? 'present' : 'absent',
    }));
    setHasUnsavedChanges(true);
  };

  const markAllVisible = (status: AttendanceStatus) => {
    const targetIds = filteredStudents.map(s => s.id);
    if (targetIds.length === 0) return;
    setRecords(prev => {
      const next = { ...prev };
      targetIds.forEach(id => {
        next[id] = status;
      });
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const handleResetDaily = () => {
    const existing = getDailyAttendance(academicYear, activeClass.name, selectedDate);
    const reset: Record<string, AttendanceStatus> = {};
    students.forEach(s => {
      reset[s.id] = existing?.records?.[s.id] || 'present';
    });
    setRecords(reset);
    setHasUnsavedChanges(false);
  };

  const handleSaveDaily = () => {
    if (students.length === 0) return;
    const saved = saveBulkDailyAttendance(
      academicYear,
      activeClass.name,
      selectedDate,
      records
    );
    setIsDateSaved(true);
    setLastUpdatedAt(saved.updatedAt);
    setHasUnsavedChanges(false);
    setFeedbackMessage(
      `Saved attendance for ${formatDisplayDate(selectedDate)} (${stats.present} Present, ${stats.absent} Absent)`
    );
    onSaveComplete();
  };

  const handleApplyWorkingDaysToAll = () => {
    const val = Math.max(0, parseInt(classWorkingDaysInput, 10) || 0);
    setMonthlyDraft(prev => {
      const next = { ...prev };
      students.forEach(s => {
        const cur = next[s.id] || { workingDays: 0, presentDays: 0 };
        next[s.id] = {
          workingDays: val,
          presentDays: val > 0 ? Math.min(cur.presentDays, val) : cur.presentDays,
        };
      });
      return next;
    });
    setMonthlyDirty(true);
  };

  const handleMonthlyCellChange = (
    studentId: string,
    field: 'workingDays' | 'presentDays',
    rawValue: string
  ) => {
    const parsed = Math.max(0, parseInt(rawValue, 10) || 0);
    setMonthlyDraft(prev => {
      const cur = prev[studentId] || { workingDays: 0, presentDays: 0 };
      const updated = { ...cur, [field]: parsed };
      if (field === 'presentDays' && updated.workingDays > 0 && parsed > updated.workingDays) {
        updated.workingDays = parsed;
      }
      return { ...prev, [studentId]: updated };
    });
    setMonthlyDirty(true);
  };

  const handleSetStudentFullMonth = (studentId: string) => {
    setMonthlyDraft(prev => {
      const cur = prev[studentId] || { workingDays: 0, presentDays: 0 };
      const targetWorking = cur.workingDays || Math.max(0, parseInt(classWorkingDaysInput, 10) || 0);
      return {
        ...prev,
        [studentId]: { workingDays: targetWorking, presentDays: targetWorking },
      };
    });
    setMonthlyDirty(true);
  };

  const handleSaveMonthly = () => {
    if (students.length === 0) return;
    saveBulkMonthlyAttendance(academicYear, activeClass.name, selectedMonthIdx, monthlyDraft);
    setMonthlyDirty(false);
    const monthLabel = DEFAULT_ATTENDANCE[selectedMonthIdx]?.month || '';
    setFeedbackMessage(`Updated ${monthLabel} attendance totals for all ${students.length} students`);
    onSaveComplete();
  };

  if (students.length === 0) {
    return (
      <div className="p-10 text-center font-sans">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Calendar size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">
          No students in {activeClass.name} yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add students to this class to take bulk attendance in one screen.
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

  const today = getTodayString();

  return (
    <div className="font-sans bg-white">
      {/* Top Toolbar: Mode Switch + Date/Month Picker + Primary Save Action */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 md:px-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Sub-mode Segmented Control */}
          <div className="flex flex-wrap items-center gap-4">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1"
              role="tablist"
              aria-label="Attendance entry mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subMode === 'daily'}
                onClick={() => setSubMode('daily')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subMode === 'daily'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Roll Call <span className="urdu-text mr-1 text-xs font-normal">(روزانہ حاضری)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subMode === 'monthly'}
                onClick={() => setSubMode('monthly')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subMode === 'monthly'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Totals <span className="urdu-text mr-1 text-xs font-normal">(ماہانہ کل دن)</span>
              </button>
            </div>

            {/* Date Picker (Daily Mode) or Month Picker (Monthly Mode) */}
            {subMode === 'daily' ? (
              <div className="flex flex-wrap items-center gap-2" dir="ltr">
                <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(prev => shiftDate(prev, -1))}
                    className="p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900"
                    title="Previous day"
                    aria-label="Previous day"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={e => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    aria-label="Attendance date"
                    className="px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums outline-none bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedDate(prev => shiftDate(prev, 1))}
                    className="p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900"
                    title="Next day"
                    aria-label="Next day"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                {selectedDate !== today && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(today)}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    Today
                  </button>
                )}

                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {formatDisplayDate(selectedDate)}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className={isDateSaved ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                    {isDateSaved
                      ? hasUnsavedChanges
                        ? 'Modified (unsaved)'
                        : 'Saved'
                      : 'Not saved yet'}
                  </span>
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedMonthIdx}
                  onChange={e => setSelectedMonthIdx(Number(e.target.value))}
                  aria-label="Select month"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {DEFAULT_ATTENDANCE.map((m, idx) => (
                    <option key={m.month} value={idx}>
                      {m.month} ({m.monthUrdu})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2" dir="ltr">
                  <label htmlFor="bulk-working-days" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                    Working days:
                  </label>
                  <input
                    id="bulk-working-days"
                    type="number"
                    min={0}
                    max={31}
                    value={classWorkingDaysInput}
                    onChange={e => setClassWorkingDaysInput(e.target.value)}
                    placeholder="24"
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-semibold text-slate-900 tabular-nums outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleApplyWorkingDaysToAll}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    Apply to All
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Save Action */}
          <div className="flex items-center gap-2 shrink-0">
            {subMode === 'daily' && hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleResetDaily}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                title="Discard unsaved changes"
              >
                <RotateCcw size={15} /> Reset
              </button>
            )}
            <button
              type="button"
              onClick={subMode === 'daily' ? handleSaveDaily : handleSaveMonthly}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              <Save size={16} />
              <span>
                {subMode === 'daily'
                  ? hasUnsavedChanges || !isDateSaved
                    ? 'Save Attendance'
                    : 'Update Attendance'
                  : 'Save Month Totals'}
              </span>
            </button>
          </div>
        </div>

        {/* Daily Summary Metrics + Quick Actions Row */}
        {subMode === 'daily' && (
          <div className="pt-3 border-t border-slate-200 flex flex-col gap-3">
            {/* Clean Unboxed Summary & Attendance Progress Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums text-slate-600">
                <span>
                  Total <strong className="text-slate-900 font-semibold">{stats.total}</strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-emerald-700">
                  Present <strong className="font-semibold">{stats.present}</strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-red-700">
                  Absent <strong className="font-semibold">{stats.absent}</strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-800">
                  Attendance <strong className="font-semibold">{stats.percentage}%</strong>
                </span>
              </div>

              <div className="w-full sm:w-48 h-2 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-emerald-600 transition-all duration-150"
                  style={{ width: `${stats.percentage}%` }}
                />
              </div>
            </div>

            {/* Search, Filter Tabs, and Bulk Mark Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] sm:flex-initial sm:w-64">
                  <Search
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search name or roll no..."
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* Status Filter Segmented Buttons */}
                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                      statusFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({stats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('present')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                      statusFilter === 'present'
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Present ({stats.present})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('absent')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                      statusFilter === 'absent'
                        ? 'bg-white text-red-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Absent ({stats.absent})
                  </button>
                </div>
              </div>

              {/* Bulk Toggle All Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAllVisible('present')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCheck size={15} /> Mark All Present
                </button>
                <button
                  type="button"
                  onClick={() => markAllVisible('absent')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <UserX size={15} /> Mark All Absent
                </button>
              </div>
            </div>

            {/* Recent Recorded Dates Quick Switcher (only shown if history exists) */}
            {recentDates.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
                <span className="font-medium text-slate-600">Recent records:</span>
                {recentDates.map((rec, idx) => {
                  const recPresent = Object.values(rec.records).filter(v => v === 'present').length;
                  const recTotal = Object.keys(rec.records).length;
                  const isActive = rec.date === selectedDate;
                  return (
                    <React.Fragment key={rec.date}>
                      {idx > 0 && <span className="text-slate-300" aria-hidden="true">·</span>}
                      <button
                        type="button"
                        onClick={() => setSelectedDate(rec.date)}
                        className={`tabular-nums transition-colors hover:underline whitespace-nowrap ${
                          isActive ? 'font-bold text-slate-900 underline' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {rec.date} ({recPresent}/{recTotal})
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Inline Save Feedback Banner */}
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

      {/* Daily Roll Call Roster Table */}
      {subMode === 'daily' ? (
        <div className="overflow-x-auto">
          {filteredStudents.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm text-slate-500">
              No students match your current search or filter.
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="mr-2 ml-2 font-semibold text-slate-900 underline hover:text-slate-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <table className="w-full text-right border-collapse">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs font-semibold">
                <tr>
                  <th className="py-3 px-4 w-20 text-center">Roll</th>
                  <th className="py-3 px-4 text-right">Student Name (طالب علم)</th>
                  <th className="py-3 px-4 text-center hidden sm:table-cell whitespace-nowrap">
                    {activeDateMonthMeta.month} Total
                  </th>
                  <th className="py-3 px-4 text-center w-64">
                    Attendance Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.map(student => {
                  const status: AttendanceStatus = records[student.id] || 'present';
                  const isPresent = status === 'present';
                  const monthAtt =
                    student.attendance?.[activeDateMonthIdx] || activeDateMonthMeta;
                  const mWorking = Number(monthAtt?.workingDays) || 0;
                  const mPresent = Number(monthAtt?.presentDays) || 0;

                  return (
                    <tr
                      key={student.id}
                      onClick={() => toggleStudentStatus(student.id)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isPresent
                          ? 'bg-white hover:bg-slate-50'
                          : 'bg-red-50/75 hover:bg-red-50'
                      }`}
                    >
                      <td className="py-3 px-4 text-center font-semibold text-slate-700 tabular-nums">
                        {student.rollNo}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="font-bold text-base text-slate-900 urdu-text leading-relaxed">
                          {student.name}
                        </div>
                        {student.nameMarathi && (
                          <div className="text-xs text-slate-500 mt-0.5" dir="ltr">
                            {student.nameMarathi}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center hidden sm:table-cell text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{mPresent}</span>
                        <span className="mx-1">/</span>
                        <span>{mWorking}</span>
                        <span className="ml-1 text-slate-400">days</span>
                      </td>
                      <td
                        className="py-2.5 px-4 text-center"
                        onClick={e => e.stopPropagation()}
                      >
                        <div
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 gap-1"
                          role="group"
                          aria-label={`Attendance for ${student.name}`}
                          dir="ltr"
                        >
                          <button
                            type="button"
                            onClick={() => setStudentStatus(student.id, 'present')}
                            aria-pressed={isPresent}
                            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[96px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                              isPresent
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                            }`}
                          >
                            <Check size={15} strokeWidth={2.5} />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatus(student.id, 'absent')}
                            aria-pressed={!isPresent}
                            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[96px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                              !isPresent
                                ? 'bg-red-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                            }`}
                          >
                            <X size={15} strokeWidth={2.5} />
                            <span>Absent</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        /* Monthly Totals Bulk Editor */
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs font-semibold">
              <tr>
                <th className="py-3 px-4 w-20 text-center">Roll</th>
                <th className="py-3 px-4 text-right">Student Name (طالب علم)</th>
                <th className="py-3 px-4 text-center w-36 whitespace-nowrap">
                  Working Days
                </th>
                <th className="py-3 px-4 text-center w-36 whitespace-nowrap">
                  Present Days
                </th>
                <th className="py-3 px-4 text-center w-28 whitespace-nowrap">Rate</th>
                <th className="py-3 px-4 text-center w-28 whitespace-nowrap">Quick Fill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {students.map(student => {
                const entry = monthlyDraft[student.id] || { workingDays: 0, presentDays: 0 };
                const pct =
                  entry.workingDays > 0
                    ? Math.round((entry.presentDays / entry.workingDays) * 100)
                    : 0;

                return (
                  <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-center font-semibold text-slate-700 tabular-nums">
                      {student.rollNo}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="font-bold text-base text-slate-900 urdu-text leading-relaxed">
                        {student.name}
                      </div>
                      {student.nameMarathi && (
                        <div className="text-xs text-slate-500 mt-0.5" dir="ltr">
                          {student.nameMarathi}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <input
                        type="number"
                        min={0}
                        max={31}
                        value={entry.workingDays === 0 ? '' : entry.workingDays}
                        placeholder="0"
                        onChange={e =>
                          handleMonthlyCellChange(student.id, 'workingDays', e.target.value)
                        }
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-semibold text-slate-900 tabular-nums outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-200"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <input
                        type="number"
                        min={0}
                        max={31}
                        value={entry.presentDays === 0 ? '' : entry.presentDays}
                        placeholder="0"
                        onChange={e =>
                          handleMonthlyCellChange(student.id, 'presentDays', e.target.value)
                        }
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-semibold text-emerald-800 tabular-nums outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                      />
                    </td>
                    <td className="py-3 px-4 text-center text-sm font-semibold tabular-nums text-slate-700">
                      {entry.workingDays > 0 ? `${pct}%` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleSetStudentFullMonth(student.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        Full
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Save Bar */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          {subMode === 'daily'
            ? 'Tip: Click any student row to quickly toggle Present / Absent. Saving automatically updates monthly totals.'
            : monthlyDirty
            ? 'You have unsaved monthly attendance changes.'
            : 'Edit working days and present days for all students in one screen.'}
        </div>
        <button
          type="button"
          onClick={subMode === 'daily' ? handleSaveDaily : handleSaveMonthly}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Save size={16} />
          <span>{subMode === 'daily' ? 'Save Attendance' : 'Save Month Totals'}</span>
        </button>
      </div>
    </div>
  );
};

export default BulkAttendance;
