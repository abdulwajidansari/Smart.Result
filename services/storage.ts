
import { Student, ClassEntity, SubjectEntity, SubjectMark, DEFAULT_ATTENDANCE, Gender, TermMarks, SchoolSettings, PhysicalStats, User, EvaluationFormative, EvaluationSummative, Attendance, AttendanceStatus, DailyAttendanceRecord } from '../types';

const KEY_STUDENTS = 'school_pwa_students';
const KEY_CLASSES = 'school_pwa_classes';
const KEY_SUBJECTS = 'school_pwa_subjects';
const KEY_SCHOOL_SETTINGS = 'school_pwa_settings';
const KEY_WORKING_DAYS = 'school_pwa_working_days';
const KEY_USERS = 'school_pwa_users';
const KEY_DAILY_ATTENDANCE = 'school_pwa_daily_attendance';

export const SPECIAL_SUBJECT_IDS = ['7', '8', '9'];

const SEED_USERS: User[] = [
  { 
    id: '1', 
    username: 'admin', 
    password: '123', 
    role: 'admin', 
    name: 'Admin', 
    nameUrdu: 'ایڈمن', 
    qualification: 'M.A. B.Ed', 
    appointmentDate: '2010-01-01' 
  },
  { 
    id: '2', 
    username: 'teacher', 
    password: '123', 
    role: 'teacher', 
    name: 'Teacher Name', 
    nameUrdu: 'ٹیچر کا نام', 
    qualification: 'B.A. D.Ed', 
    appointmentDate: '2015-06-15',
    assignedClasses: ['پنجم'] 
  }
];

const SEED_SUBJECTS: SubjectEntity[] = [
  { id: '1', name: 'Urdu', nameUrdu: 'اردو', nameMarathi: 'उर्दू' },
  { id: '2', name: 'Marathi', nameUrdu: 'مراٹھی', nameMarathi: 'मराठी' },
  { id: '3', name: 'English', nameUrdu: 'انگلش', nameMarathi: 'इंग्रजी' },
  { id: '4', name: 'Math', nameUrdu: 'ریاضی', nameMarathi: 'गणित' },
  { id: '5', name: 'Science / Env.Science', nameUrdu: 'سائنس / ماحول کا مطالعہ', nameMarathi: 'सा.विज्ञान' },
  { id: '6', name: 'Social Science', nameUrdu: 'سماجی علوم', nameMarathi: 'समाज' }, 
  { id: '7', name: 'Art', nameUrdu: 'فن', nameMarathi: 'कला' },
  { id: '8', name: 'Work Exp', nameUrdu: 'عملی تجربہ', nameMarathi: 'कार्य' },
  { id: '9', name: 'Health', nameUrdu: 'جسمانیات و حفظان صحت', nameMarathi: 'शा.शि' },
];

const SEED_CLASSES: ClassEntity[] = [
  { id: '1', name: 'اول', color: 'bg-blue-600' },
  { id: '2', name: 'دوم', color: 'bg-green-600' },
  { id: '3', name: 'سوم', color: 'bg-red-600' },
  { id: '4', name: 'چہارم', color: 'bg-purple-600' },
  { id: '5', name: 'پنجم', color: 'bg-amber-600' },
  { id: '6', name: 'ششم', color: 'bg-indigo-600' },
  { id: '7', name: 'ہفتم', color: 'bg-pink-600' },
  { id: '8', name: 'ہشتم', color: 'bg-teal-600' },
];

const CLASS_COLORS = [
  'bg-blue-600', 'bg-green-600', 'bg-red-600', 'bg-purple-600',
  'bg-amber-600', 'bg-indigo-600', 'bg-pink-600', 'bg-teal-600'
];

export const getUsers = (): User[] => JSON.parse(localStorage.getItem(KEY_USERS) || JSON.stringify(SEED_USERS));
export const getSubjects = (): SubjectEntity[] => {
  const data = localStorage.getItem(KEY_SUBJECTS);
  const subjects: SubjectEntity[] = data ? JSON.parse(data) : SEED_SUBJECTS;
  // Ensure nameMarathi exists for backward compatibility
  return subjects.map(sub => ({
    ...sub,
    nameMarathi: sub.nameMarathi || SEED_SUBJECTS.find(s => s.id === sub.id)?.nameMarathi || ''
  }));
};

export const getClasses = (): ClassEntity[] => {
  const data = localStorage.getItem(KEY_CLASSES);
  const classes: ClassEntity[] = data ? JSON.parse(data) : SEED_CLASSES;
  
  // Migration/Fix: Ensure every class has a color from our palette
  return classes.map((cls, index) => ({
    ...cls,
    color: cls.color && cls.color !== 'bg-gray-600' ? cls.color : CLASS_COLORS[index % CLASS_COLORS.length]
  }));
};

export const getSchoolSettings = (): SchoolSettings => {
  const data = localStorage.getItem(KEY_SCHOOL_SETTINGS);
  if (data) return JSON.parse(data);
  return { udise: '', schoolName: '', schoolNameUrdu: '', headMasterName: '', headMasterNameUrdu: '', qualification: '', appointmentDate: '', academicYear: '2025-2026' };
};

export const getGlobalWorkingDays = (): Attendance[] => {
  const data = localStorage.getItem(KEY_WORKING_DAYS);
  if (data) return JSON.parse(data);
  return DEFAULT_ATTENDANCE;
};

export const saveGlobalWorkingDays = (days: Attendance[], propagate: boolean = false): void => {
  localStorage.setItem(KEY_WORKING_DAYS, JSON.stringify(days));
  if (propagate) {
     let students = getStudents();
     students = students.map(s => {
        // Apply working days from global config while keeping student's presentDays
        const newAttendance = days.map((day, idx) => {
           const studentAtt = s.attendance[idx] || { ...day, presentDays: 0 };
           return { ...studentAtt, workingDays: day.workingDays };
        });
        return { ...s, attendance: newAttendance };
     });
     localStorage.setItem(KEY_STUDENTS, JSON.stringify(students));
  }
};

export const getInitialPhysical = (): PhysicalStats => ({ age: '', height: '', weight: '' });
export const getInitialDescriptive = () => ({ art: '', workExp: '', health: '', specialProgress: '', interest: '', improvement: '', personality: '' });

const createEmptyTermMarks = (id: string, customFMax?: EvaluationFormative, customSMax?: EvaluationSummative): TermMarks => {
  const isSpecial = SPECIAL_SUBJECT_IDS.includes(id);
  const fMax = customFMax || { dailyObs: '10', oral: '5', practical: '5', activity: '5', project: '5', test: isSpecial ? '-' : '10', homework: '5', other: '5', total: '50' };
  const sMax = customSMax || { oral: isSpecial ? '-' : '5', practical: isSpecial ? '-' : '5', written: isSpecial ? '-' : '40', total: isSpecial ? '' : '50' };
  return {
    formative: { dailyObs: '', oral: '', practical: '', activity: '', project: '', test: '', homework: '', other: '', total: '' },
    formativeMax: fMax,
    summative: { oral: '', practical: '', written: '', total: '' },
    summativeMax: sMax,
    grandTotal: '',
    grade: ''
  };
};

export const createDefaultSubjectMark = (
  subject: SubjectEntity,
  targetClass?: ClassEntity
): SubjectMark => {
  const config = targetClass?.subjectConfigs?.find(c => c.subjectId === subject.id);
  const t1FMax = config?.term1?.formativeMax || config?.formativeMax;
  const t1SMax = config?.term1?.summativeMax || config?.summativeMax;
  const t2FMax = config?.term2?.formativeMax || config?.formativeMax;
  const t2SMax = config?.term2?.summativeMax || config?.summativeMax;

  return {
    id: subject.id,
    name: subject.name,
    nameUrdu: subject.nameUrdu,
    term1: createEmptyTermMarks(subject.id, t1FMax ? { ...t1FMax } : undefined, t1SMax ? { ...t1SMax } : undefined),
    term2: createEmptyTermMarks(subject.id, t2FMax ? { ...t2FMax } : undefined, t2SMax ? { ...t2SMax } : undefined),
  };
};

export const getInitialMarks = (className?: string): SubjectMark[] => {
  const subjects = getSubjects();
  const classes = getClasses();
  const targetClass = classes.find(c => c.name === className);

  if (targetClass && targetClass.subjectConfigs && targetClass.subjectConfigs.length > 0) {
    return targetClass.subjectConfigs.map(config => {
      const sub = subjects.find(s => s.id === config.subjectId) || {
        id: config.subjectId,
        name: 'Unknown',
        nameUrdu: 'نامعلوم',
        nameMarathi: '',
      };
      return createDefaultSubjectMark(sub, targetClass);
    });
  }

  return subjects.map(sub => createDefaultSubjectMark(sub, targetClass));
};

export const getStudents = (): Student[] => {
  const data = localStorage.getItem(KEY_STUDENTS);
  if (data) {
    const students: Student[] = JSON.parse(data);
    const settings = getSchoolSettings();
    const globalWorkingDays = getGlobalWorkingDays();
    return students.map(s => ({
      ...s,
      academicYear: s.academicYear || settings.academicYear || '2025-2026',
      descriptive: s.descriptive || { term1: getInitialDescriptive(), term2: getInitialDescriptive() },
      physical1: s.physical1 || getInitialPhysical(),
      physical2: s.physical2 || getInitialPhysical(),
      attendance: s.attendance || globalWorkingDays,
      motherTongue: s.motherTongue || 'اردو'
    }));
  }
  return [];
};

export const saveStudent = (student: Student, propagateMaxMarks: boolean = false): void => {
  let students = getStudents();
  const index = students.findIndex(s => String(s.id) === String(student.id));
  if (index >= 0) students[index] = student; else students.push(student);

  if (propagateMaxMarks) {
    students = students.map(s => {
      if (String(s.id) === String(student.id) || s.academicYear !== student.academicYear) return s;
      return {
        ...s,
        marks: s.marks.map(m => {
          const matchingMark = student.marks.find(sm => sm.id === m.id);
          if (!matchingMark) return m;
          return {
            ...m,
            term1: { ...m.term1, formativeMax: { ...matchingMark.term1.formativeMax }, summativeMax: { ...matchingMark.term1.summativeMax } },
            term2: { ...m.term2, formativeMax: { ...matchingMark.term2.formativeMax }, summativeMax: { ...matchingMark.term2.summativeMax } }
          };
        })
      };
    });
  }
  localStorage.setItem(KEY_STUDENTS, JSON.stringify(students));
};

export const saveStudentsBatch = (updatedStudents: Student[]): void => {
  if (updatedStudents.length === 0) return;
  const allStudents = getStudents();
  const updateMap = new Map<string, Student>();
  updatedStudents.forEach(s => updateMap.set(String(s.id), s));

  const seen = new Set<string>();
  const merged = allStudents.map(existing => {
    const key = String(existing.id);
    const replacement = updateMap.get(key);
    if (replacement) {
      seen.add(key);
      return replacement;
    }
    return existing;
  });

  updatedStudents.forEach(s => {
    const key = String(s.id);
    if (!seen.has(key)) {
      merged.push(s);
    }
  });

  localStorage.setItem(KEY_STUDENTS, JSON.stringify(merged));
};

const renumberStudentsList = (
  allStudents: Student[],
  academicYear: string,
  className: string
): Student[] => {
  const classMembers = allStudents
    .map((student, originalIndex) => ({ student, originalIndex }))
    .filter(({ student }) => student.academicYear === academicYear && student.class === className);

  classMembers.sort((a, b) => {
    const rollA = parseInt(a.student.rollNo, 10);
    const rollB = parseInt(b.student.rollNo, 10);
    const validA = !isNaN(rollA);
    const validB = !isNaN(rollB);
    if (validA && validB && rollA !== rollB) return rollA - rollB;
    if (validA && !validB) return -1;
    if (!validA && validB) return 1;
    return a.originalIndex - b.originalIndex;
  });

  const newRollMap = new Map<string, string>();
  classMembers.forEach(({ student }, idx) => {
    newRollMap.set(String(student.id), String(idx + 1));
  });

  return allStudents.map(student => {
    const updatedRoll = newRollMap.get(String(student.id));
    if (updatedRoll !== undefined && student.rollNo !== updatedRoll) {
      return { ...student, rollNo: updatedRoll };
    }
    return student;
  });
};

export const renumberClassRollNumbers = (academicYear: string, className: string): void => {
  const allStudents = getStudents();
  const renumbered = renumberStudentsList(allStudents, academicYear, className);
  localStorage.setItem(KEY_STUDENTS, JSON.stringify(renumbered));
};

export const deleteStudent = (id: string): void => {
  const allStudents = getStudents();
  const target = allStudents.find(s => String(s.id) === String(id));
  const remaining = allStudents.filter(s => String(s.id) !== String(id));

  const finalStudents = target
    ? renumberStudentsList(remaining, target.academicYear, target.class)
    : remaining;

  localStorage.setItem(KEY_STUDENTS, JSON.stringify(finalStudents));
};

export const saveSubject = (subject: SubjectEntity): void => {
  const subjects = getSubjects();
  const index = subjects.findIndex(s => s.id === subject.id);
  const isUpdate = index >= 0;
  
  if (isUpdate) {
    subjects[index] = subject;
  } else {
    subjects.push(subject);
  }
  
  localStorage.setItem(KEY_SUBJECTS, JSON.stringify(subjects));

  // If it's an update, propagate name changes to all students
  if (isUpdate) {
    const students = getStudents();
    const updatedStudents = students.map(student => ({
      ...student,
      marks: student.marks.map(mark => {
        if (mark.id === subject.id) {
          return {
            ...mark,
            name: subject.name,
            nameUrdu: subject.nameUrdu
          };
        }
        return mark;
      })
    }));
    localStorage.setItem(KEY_STUDENTS, JSON.stringify(updatedStudents));
  }
};

export const deleteSubject = (id: string): void => {
  localStorage.setItem(KEY_SUBJECTS, JSON.stringify(getSubjects().filter(s => s.id !== id)));
};

export const saveClass = (classEntity: ClassEntity): void => {
  const classes = getClasses();
  const index = classes.findIndex(c => c.id === classEntity.id);
  if (index >= 0) classes[index] = classEntity; else classes.push(classEntity);
  localStorage.setItem(KEY_CLASSES, JSON.stringify(classes));
};

export const deleteClass = (id: string): void => {
  localStorage.setItem(KEY_CLASSES, JSON.stringify(getClasses().filter(c => c.id !== id)));
};

export const saveSchoolSettings = (settings: SchoolSettings) => localStorage.setItem(KEY_SCHOOL_SETTINGS, JSON.stringify(settings));

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const getDailyAttendanceStore = (): Record<string, DailyAttendanceRecord> => {
  try {
    const raw = localStorage.getItem(KEY_DAILY_ATTENDANCE);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const makeDailyKey = (academicYear: string, className: string, date: string): string =>
  `${academicYear}__${className}__${date}`;

export const getDailyAttendance = (
  academicYear: string,
  className: string,
  date: string
): DailyAttendanceRecord | null => {
  const store = getDailyAttendanceStore();
  return store[makeDailyKey(academicYear, className, date)] || null;
};

export const getClassDailyAttendanceRecords = (
  academicYear: string,
  className: string
): DailyAttendanceRecord[] => {
  const store = getDailyAttendanceStore();
  return Object.values(store)
    .filter(r => r.academicYear === academicYear && r.className === className)
    .sort((a, b) => b.date.localeCompare(a.date));
};

export const saveBulkDailyAttendance = (
  academicYear: string,
  className: string,
  date: string,
  records: Record<string, AttendanceStatus>
): DailyAttendanceRecord => {
  const store = getDailyAttendanceStore();
  const key = makeDailyKey(academicYear, className, date);
  const existingRecord = store[key] || null;

  const newRecord: DailyAttendanceRecord = {
    date,
    className,
    academicYear,
    records: { ...records },
    updatedAt: new Date().toISOString(),
  };

  store[key] = newRecord;
  localStorage.setItem(KEY_DAILY_ATTENDANCE, JSON.stringify(store));

  // Sync monthly attendance counts on matching students using exact delta
  const parts = date.split('-').map(Number);
  const monthNumber = parts[1];
  const monthName = monthNumber >= 1 && monthNumber <= 12 ? MONTH_NAMES[monthNumber - 1] : null;

  if (monthName) {
    const allStudents = getStudents();
    const updatedStudents = allStudents.map(student => {
      if (student.academicYear !== academicYear || student.class !== className) {
        return student;
      }
      const newStatus = records[student.id];
      if (!newStatus) return student;

      const attendanceList = student.attendance && student.attendance.length > 0
        ? student.attendance.map(a => ({ ...a }))
        : JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE));

      const attIdx = attendanceList.findIndex(
        (a: Attendance) => a.month.toLowerCase() === monthName.toLowerCase()
      );
      if (attIdx === -1) return student;

      const prevStatus = existingRecord?.records?.[student.id];
      let workingDays = Number(attendanceList[attIdx].workingDays) || 0;
      let presentDays = Number(attendanceList[attIdx].presentDays) || 0;

      if (!existingRecord || prevStatus === undefined) {
        workingDays += 1;
        if (newStatus === 'present') {
          presentDays += 1;
        }
      } else if (prevStatus === 'absent' && newStatus === 'present') {
        presentDays += 1;
      } else if (prevStatus === 'present' && newStatus === 'absent') {
        presentDays = Math.max(0, presentDays - 1);
      }

      workingDays = Math.max(workingDays, presentDays);
      attendanceList[attIdx] = {
        ...attendanceList[attIdx],
        workingDays,
        presentDays,
      };

      return { ...student, attendance: attendanceList };
    });

    localStorage.setItem(KEY_STUDENTS, JSON.stringify(updatedStudents));
  }

  return newRecord;
};

export const saveBulkMonthlyAttendance = (
  academicYear: string,
  className: string,
  monthIndex: number,
  updates: Record<string, { workingDays: number; presentDays: number }>
): void => {
  const allStudents = getStudents();
  const updatedStudents = allStudents.map(student => {
    if (student.academicYear !== academicYear || student.class !== className) {
      return student;
    }
    const update = updates[student.id];
    if (!update) return student;

    const attendanceList = student.attendance && student.attendance.length > 0
      ? student.attendance.map(a => ({ ...a }))
      : JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE));

    if (attendanceList[monthIndex]) {
      const workingDays = Math.max(0, update.workingDays);
      const presentDays = Math.max(0, Math.min(update.presentDays, workingDays > 0 ? workingDays : update.presentDays));
      attendanceList[monthIndex] = {
        ...attendanceList[monthIndex],
        workingDays,
        presentDays,
      };
    }

    return { ...student, attendance: attendanceList };
  });

  localStorage.setItem(KEY_STUDENTS, JSON.stringify(updatedStudents));
};
