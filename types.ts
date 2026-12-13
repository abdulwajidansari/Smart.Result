
export enum Gender {
  BOY = 'Boy',
  GIRL = 'Girl'
}

// Added missing User interface for authentication and teacher details
export interface User {
  id: string;
  username: string;
  password?: string;
  role: 'admin' | 'teacher';
  name: string;
  nameUrdu: string;
  qualification: string;
  appointmentDate: string;
  assignedClasses?: string[];
}

export interface ClassSubjectConfig {
  subjectId: string;
  // Deprecated: keeping these for backward compatibility during migration
  formativeMax?: EvaluationFormative;
  summativeMax?: EvaluationSummative;
  // New fields
  term1: {
    formativeMax: EvaluationFormative;
    summativeMax: EvaluationSummative;
  };
  term2: {
    formativeMax: EvaluationFormative;
    summativeMax: EvaluationSummative;
  };
}

export interface ClassEntity {
  id: string;
  name: string; // e.g., 'سوم'
  color: string;
  subjectConfigs?: ClassSubjectConfig[];
  teacherName?: string;
  teacherNameUrdu?: string;
  teacherQualification?: string;
  teacherAppointmentDate?: string;
}

export interface SubjectEntity {
  id: string;
  name: string;
  nameUrdu: string;
  nameMarathi: string;
}

export interface Attendance {
  month: string;
  monthUrdu: string;
  workingDays: number;
  presentDays: number;
}

export type AttendanceStatus = 'present' | 'absent';

export interface DailyAttendanceRecord {
  date: string; // YYYY-MM-DD
  className: string;
  academicYear: string;
  records: Record<string, AttendanceStatus>;
  updatedAt: string;
}

export interface PhysicalStats {
  age: string;
  height: string;
  weight: string;
}

export interface EvaluationFormative {
  dailyObs: string;
  oral: string;
  practical: string;
  activity: string;
  project: string;
  test: string;
  homework: string;
  other: string;
  total: string;
}

export interface EvaluationSummative {
  oral: string;
  practical: string;
  written: string;
  total: string;
}

export interface TermMarks {
  formative: EvaluationFormative;
  formativeMax: EvaluationFormative;
  summative: EvaluationSummative;
  summativeMax: EvaluationSummative;
  grandTotal: string;
  grade: string;
}

export interface SubjectMark {
  id: string;
  name: string;
  nameUrdu: string;
  term1: TermMarks;
  term2: TermMarks;
  remarks?: string;
}

export interface DescriptiveEntry {
  art: string;
  workExp: string;
  health: string;
  specialProgress: string;
  interest: string;
  improvement: string;
  personality: string;
}

export interface Student {
  id: string;
  academicYear: string;
  name: string;
  nameMarathi: string;
  fatherName: string;
  motherName: string;
  aadharNo: string;
  panId: string;
  rollNo: string;
  grNo: string;
  dob: string;
  age?: string;
  weight?: string;
  height?: string;
  physical1?: PhysicalStats;
  physical2?: PhysicalStats;
  medium: string;
  motherTongue: string;
  address: string;
  mobile: string;
  class: string;
  division: string;
  gender: Gender;
  attendance: Attendance[];
  marks: SubjectMark[];
  descriptive: {
    term1: DescriptiveEntry;
    term2: DescriptiveEntry;
  };
  teacherName: string;
  headMasterName: string;
  issueDate: string;
  reopeningDate?: string;
}

export interface SchoolSettings {
  udise: string;
  schoolName: string;
  schoolNameUrdu: string;
  headMasterName: string;
  headMasterNameUrdu: string;
  qualification: string;
  appointmentDate: string;
  academicYear: string;
}

export const DEFAULT_ATTENDANCE: Attendance[] = [
  { month: 'June', monthUrdu: 'جون', workingDays: 11, presentDays: 9 },
  { month: 'July', monthUrdu: 'جولائی', workingDays: 23, presentDays: 20 },
  { month: 'August', monthUrdu: 'اگست', workingDays: 25, presentDays: 25 },
  { month: 'September', monthUrdu: 'ستمبر', workingDays: 23, presentDays: 20 },
  { month: 'October', monthUrdu: 'اکتوبر', workingDays: 25, presentDays: 21 },
  { month: 'November', monthUrdu: 'نومبر', workingDays: 10, presentDays: 6 },
  { month: 'December', monthUrdu: 'دسمبر', workingDays: 24, presentDays: 22 },
  { month: 'January', monthUrdu: 'جنوری', workingDays: 0, presentDays: 0 },
  { month: 'February', monthUrdu: 'فروری', workingDays: 0, presentDays: 0 },
  { month: 'March', monthUrdu: 'مارچ', workingDays: 0, presentDays: 0 },
  { month: 'April', monthUrdu: 'اپریل', workingDays: 0, presentDays: 0 },
  { month: 'May', monthUrdu: 'مئی', workingDays: 0, presentDays: 0 },
];
