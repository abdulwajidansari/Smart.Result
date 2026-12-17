import React, { useState, useEffect, useRef } from 'react';
import { Student, Gender, DEFAULT_ATTENDANCE, ClassEntity } from './types';
import { getStudents, deleteStudent, saveStudent, getInitialMarks, getInitialDescriptive, getSchoolSettings, getClasses, saveClass } from './services/storage';
import StudentForm from './components/StudentForm';
import ResultTemplate from './components/ResultTemplate';
import ReportCardTemplate from './components/ReportCardTemplate';
import FinalReportCardTemplate from './components/FinalReportCardTemplate';
import FrontPageTemplate from './components/FrontPageTemplate';
import AntimNikalView from './components/AntimNikalView'; 
import AdminPanel from './components/AdminPanel';
import NondWahi from './components/NondWahi';
import QuickMarksEntry from './components/QuickMarksEntry';
import AttendanceModal from './components/AttendanceModal';
import BulkAttendance from './components/BulkAttendance';
import BulkProfileEdit from './components/BulkProfileEdit';
import BulkLafziIndraj from './components/BulkLafziIndraj';
import ClassSettingsModal from './components/ClassSettingsModal';
import { generateHighQualityPDF, captureElementToJpeg } from './services/pdfService';
import * as XLSX from 'xlsx';
import { Printer, UserPlus, FileText, Trash2, Edit, Settings, BookOpen, BookOpenCheck, Calendar, CalendarCheck, ClipboardEdit, ArrowLeft, Download, Table, FileSpreadsheet, ChevronDown, AlertTriangle, FileCheck, Layers, Database, Save, Smartphone, Home, UserCog, Loader2, Image as ImageIcon, Edit2, LogOut, FileType, Archive, Zap, Plus, Check, X, MessageSquareText } from 'lucide-react';

enum View {
  DASHBOARD = 'dashboard',
  CLASS_VIEW = 'class_view',
  ADD = 'add',
  EDIT = 'edit',
  NOND_WAHI = 'nond_wahi',
  QUICK_MARKS = 'quick_marks',
  RESULT = 'result',
  ADMIN = 'admin',
  PRINT_ALL = 'print_all',
  PRINT_ALL_RESULTS = 'print_all_results',
  ANTIM_NIKAL = 'antim_nikal'
}

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.DASHBOARD);
  const [students, setStudents] = useState<Student[]>([]);
  const [activeAcademicYear, setActiveAcademicYear] = useState<string>('');
  const [activeClass, setActiveClass] = useState<ClassEntity | null>(null);
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [availableClasses, setAvailableClasses] = useState<ClassEntity[]>([]);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ current: 0, total: 0 });
  
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [resultType, setResultType] = useState<'sem1' | 'final'>('sem1');
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [classSubMode, setClassSubMode] = useState<'list' | 'bulk_attendance' | 'bulk_profile' | 'bulk_marks' | 'bulk_lafzi'>('list');
  const [classNotice, setClassNotice] = useState<string | null>(null);
  const [showClassSettings, setShowClassSettings] = useState(false);
  const [studentForAttendance, setStudentForAttendance] = useState<Student | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    loadStudents();
  }, [activeAcademicYear, activeClass, view]);

  useEffect(() => {
    const settings = getSchoolSettings();
    if(activeAcademicYear === '') { setActiveAcademicYear(settings.academicYear); }
    setAvailableClasses(getClasses());
  }, [view]);

  const loadStudents = () => {
    const settings = getSchoolSettings();
    const allStudents = getStudents();
    const classes = getClasses();
    
    const years = new Set<string>();
    years.add(settings.academicYear); 
    allStudents.forEach(s => { if(s.academicYear) years.add(s.academicYear); });
    const sortedYears = Array.from(years).sort().reverse();
    setAvailableYears(sortedYears);

    if (activeClass) {
       const freshClass = classes.find(c => c.id === activeClass.id);
       // Only update if the class data has actually changed to avoid infinite loops
       if (freshClass && JSON.stringify(freshClass) !== JSON.stringify(activeClass)) {
          setActiveClass(freshClass);
       }
    }

    let targetYear = activeAcademicYear || settings.academicYear;
    const filtered = allStudents.filter(s => s.academicYear === targetYear && (activeClass === null || s.class === activeClass.name));
    filtered.sort((a, b) => (parseInt(a.rollNo) || 0) - (parseInt(b.rollNo) || 0));
    setStudents(filtered);
  };
  
  const handleYearChange = (year: string) => setActiveAcademicYear(year);

  const handleSave = () => { loadStudents(); setView(View.CLASS_VIEW); };
  const handleEdit = (student: Student) => { setSelectedStudent(student); setView(View.EDIT); };
  const handleNondWahiEntry = (student: Student) => { setSelectedStudent(student); setView(View.NOND_WAHI); };
  const handleAttendance = (student: Student) => { setStudentForAttendance(student); setShowAttendanceModal(true); };

  const handleResultView = (student: Student) => { setSelectedStudent(student); setView(View.RESULT); };

  const handleDelete = (id: string) => {
    const target = students.find(s => String(s.id) === String(id));
    if(window.confirm('کیا آپ واقعی حذف کرنا چاہتے ہیں؟ بقیہ طلباء کے رول نمبر ترتیب وار اپڈیٹ ہو جائیں گے۔ (Delete student and auto-renumber roll numbers?)')) {
      deleteStudent(id);
      loadStudents();
      setClassNotice(
        target
          ? `Deleted "${target.name}" (Roll ${target.rollNo}). Remaining roll numbers updated serially.`
          : 'Student deleted and remaining roll numbers updated serially.'
      );
    }
  };

  const handleInstallClick = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then(() => setInstallPrompt(null));
  };

  const handleDownloadTemplate = () => {
    const headers = ['Roll No', 'Name Urdu', 'Name Marathi', 'GR No', 'DOB', 'Father Name', 'Mother Name', 'Aadhar', 'PEN ID', 'Mobile', 'Mother Tongue', 'Address', 'Gender', 'Division', 'Class'];
    const data = [headers, ['1', 'محمد احمد', 'Mohammad Ahmed', '1234', '2015-05-20', 'عبداللہ', 'فاطمہ', '123456789012', 'P123', '9876543210', 'اردو', 'Main Street, City', 'Boy', 'A', activeClass?.name || 'پنجم']];
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
    XLSX.writeFile(workbook, "Student_Import_Template.xlsx");
  };

  const handleBackupClass = (className: string) => {
    const classStudents = students.filter(s => s.class === className);
    if (classStudents.length === 0) {
      alert("اس جماعت میں کوئی ڈیٹا موجود نہیں ہے۔");
      return;
    }
    
    const backupData = {
      type: "class_backup_v2",
      className: className,
      academicYear: activeAcademicYear,
      config: activeClass,
      students: classStudents
    };
    
    const dataStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const exportFileDefaultName = `FullBackup_${className}_${activeAcademicYear}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', url);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreTrigger = () => {
    restoreInputRef.current?.click();
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeClass) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const parsedData = JSON.parse(content);
        
        let studentsToRestore: Student[] = [];
        let configToRestore: ClassEntity | null = null;

        if (Array.isArray(parsedData)) {
          studentsToRestore = parsedData;
        } else if (parsedData.type === "class_backup_v2" && parsedData.students) {
          studentsToRestore = parsedData.students;
          configToRestore = parsedData.config;
        } else {
          throw new Error("Invalid format");
        }

        if (confirm(`کیا آپ واقعی ${studentsToRestore.length} طلباء کا ڈیٹا بحال کرنا چاہتے ہیں؟`)) {
          if (configToRestore) {
            saveClass({
              ...configToRestore,
              id: activeClass.id,
              name: activeClass.name
            });
          }

          studentsToRestore.forEach(s => {
            s.class = activeClass.name;
            saveStudent(s, false);
          });
          alert("ڈیٹا اور کلاس کنفیگ کامیابی سے بحال ہو گیا!");
          loadStudents();
        }
      } catch (err) {
        alert("ڈیٹا بحال کرنے میں غلطی ہوئی (Invalid Backup File)");
      }
    };
    reader.readAsText(file);
    if (restoreInputRef.current) restoreInputRef.current.value = '';
  };

  const formatExcelDate = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'number') {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return date.toISOString().split('T')[0];
    }
    const dateStr = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
    return dateStr;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeClass) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

        const timestamp = Date.now();
        data.forEach((row: any, index: number) => {
          saveStudent({
            id: `${timestamp}-${index}-${Math.random().toString(36).substr(2, 5)}`,
            academicYear: activeAcademicYear || getSchoolSettings().academicYear,
            rollNo: String(row['Roll No'] || row['Roll'] || ''),
            name: String(row['Name Urdu'] || row['Name'] || ''),
            nameMarathi: String(row['Name Marathi'] || row['Name Marathi'] || row['Name'] || ''),
            grNo: String(row['GR No'] || row['GR'] || ''),
            dob: formatExcelDate(row['DOB'] || row['Date of Birth'] || row['Birth Date'] || ''),
            fatherName: String(row['Father Name'] || ''),
            motherName: String(row['Mother Name'] || ''),
            aadharNo: String(row['Aadhar'] || ''),
            panId: String(row['PEN ID'] || row['PEN'] || row['PAN'] || row['Saral'] || ''),
            mobile: String(row['Mobile'] || ''),
            class: activeClass.name,
            division: String(row['Division'] || ''),
            gender: String(row['Gender'] || '').toLowerCase().includes('girl') ? Gender.GIRL : Gender.BOY,
            medium: 'اردو',
            motherTongue: String(row['Mother Tongue'] || row['mother tongue'] || 'اردو'),
            address: String(row['Address'] || row['address'] || ''),
            attendance: JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE)),
            marks: getInitialMarks(activeClass.name),
            descriptive: { term1: getInitialDescriptive(), term2: getInitialDescriptive() },
            physical1: { age: '', height: '', weight: '' },
            physical2: { age: '', height: '', weight: '' },
            teacherName: '',
            headMasterName: '',
            issueDate: new Date().toISOString().split('T')[0]
          });
        });
        alert(`${data.length} طلباء کامیابی کے ساتھ شامل کیے گئے۔`);
        loadStudents();
      } catch (err) {
        alert('فائل کو پڑھنے میں غلطی ہوئی (Error reading file)');
      }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePrintAll = (type: 'nond_wahi' | 'results') => {
      setSelectedStudent(null);
      if (type === 'nond_wahi') {
          setView(View.PRINT_ALL);
      } else {
          setView(View.PRINT_ALL_RESULTS);
      }
  };

  const handleDownloadBulkPNGs = async () => {
    const container = document.getElementById('bulk-container');
    if (!container) return;

    const directPagesRaw = Array.from(
      container.querySelectorAll<HTMLElement>('.a4-portrait-page, .a4-landscape-page, .sheet-page, [id^="report-card-"], [id^="nond-wahi-"]')
    );
    const directPages = directPagesRaw.filter(p => !directPagesRaw.some(parent => parent !== p && parent.contains(p)));
    const pages = directPages.length > 0 ? directPages : Array.from(container.querySelectorAll<HTMLElement>('.printable-page'));
    if (pages.length === 0) return;

    setIsDownloading(true);
    setDownloadProgress({ current: 0, total: pages.length });
    
    const originalScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await new Promise(resolve => setTimeout(resolve, 500));

      const isNondWahi = view === View.PRINT_ALL;
      const baseFilename = isNondWahi ? 'Nond_Wahi' : (resultType === 'final' ? 'Final_Result' : 'First_Sem_Result');

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        setDownloadProgress({ current: i + 1, total: pages.length });

        const image = await captureElementToJpeg(page, 2.2);
        const link = document.createElement('a');
        
        let filename = `${baseFilename}_Page_${i + 1}.jpeg`;
        if (i === 0 && isNondWahi) filename = `NondWahi_FrontPage.jpeg`;
        
        link.download = filename;
        link.href = image;
        link.click();
        
        await new Promise(resolve => setTimeout(resolve, 400));
      }
      
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    } catch (error) {
      console.error('Bulk Export Error:', error);
      alert('تصویر تیار کرنے میں غلطی ہوئی (Error generating images).');
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    }
  };

  const handleDownloadZIP = async (elementId: string, filename: string) => {
    const container = document.getElementById(elementId);
    if (!container) return;

    const directPages = Array.from(
      container.querySelectorAll<HTMLElement>('.a4-portrait-page, .a4-landscape-page, .sheet-page, [id^="report-card-"], [id^="nond-wahi-"]')
    );
    const targetPages = directPages.length > 0 ? directPages : (
      container.querySelectorAll('.printable-page').length > 0 
        ? Array.from(container.querySelectorAll<HTMLElement>('.printable-page')) 
        : [container]
    );

    setIsDownloading(true);
    setDownloadProgress({ current: 0, total: targetPages.length });
    
    const originalScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      
      // Ensure fonts are loaded before starting capture
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      
      for (let i = 0; i < targetPages.length; i++) {
        const page = targetPages[i] as HTMLElement;
        setDownloadProgress({ current: i + 1, total: targetPages.length });

        // Small delay to ensure rendering is complete
        await new Promise(resolve => setTimeout(resolve, 80));

        const dataUrl = await captureElementToJpeg(page, 2.2);
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        
        if (blob) {
            let pageName = `Page_${i + 1}.jpg`;
            if (i === 0 && elementId === 'bulk-container' && view === View.PRINT_ALL) {
                pageName = `FrontPage.jpg`;
            }
            zip.file(pageName, blob);
        }
        
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename.endsWith('.zip') ? filename : `${filename}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    } catch (error) {
      console.error('ZIP Export Error:', error);
      alert('ZIP فائل تیار کرنے میں غلطی ہوئی۔ (Error generating ZIP file)');
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    }
  };

  const handleDownloadPDF = async (elementId: string, filename: string, orientation: 'portrait' | 'landscape' = 'portrait', format: 'legal' | 'a4' = 'legal') => {
    setIsDownloading(true);
    setDownloadProgress({ current: 0, total: 1 });

    try {
      await generateHighQualityPDF({
        elementId,
        filename,
        orientation,
        format,
        onProgress: (current, total) => {
          setDownloadProgress({ current, total });
        }
      });
    } catch (err: any) {
      console.error('PDF Generation Error:', err);
      alert('PDF تیار کرنے میں غلطی ہوئی: ' + (err?.message || 'Error creating PDF'));
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSeedSampleData = () => {
    const classes = getClasses();
    const settings = getSchoolSettings();
    const academicYear = settings.academicYear || '2025-2026';
    
    if (classes.length === 0) {
      alert("پہلے جماعتیں شامل کریں! (Add classes first)");
      return;
    }

    classes.forEach((cls, index) => {
      const studentId = `sample-${cls.id}-${Date.now()}-${index}`;
      const newStudent: Student = {
        id: studentId,
        academicYear: academicYear,
        name: `نمونہ طالب علم (${cls.name})`,
        nameMarathi: `नमुना विद्यार्थी (${cls.name})`,
        fatherName: 'والد کا نام',
        motherName: 'والدہ کا نام',
        aadharNo: '123456789012',
        panId: 'P1234567',
        rollNo: '1',
        grNo: (1000 + index).toString(),
        dob: '2015-01-01',
        medium: 'Urdu',
        motherTongue: 'اردو',
        address: 'اسکول ایڈریس، شہر',
        mobile: '9876543210',
        class: cls.name,
        division: 'A',
        gender: Gender.BOY,
        attendance: JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE)),
        marks: getInitialMarks(cls.name),
        descriptive: {
          term1: getInitialDescriptive(),
          term2: getInitialDescriptive()
        },
        teacherName: '',
        headMasterName: settings.headMasterName || '',
        issueDate: new Date().toISOString().split('T')[0],
        physical1: { age: '', height: '', weight: '' },
        physical2: { age: '', height: '', weight: '' }
      };
      saveStudent(newStudent);
    });
    
    alert('تمام جماعتوں میں نمونہ طلباء کامیابی سے شامل کر دیے گئے!');
    loadStudents();
  };

  const renderDashboard = () => {
    const allStudents = getStudents();
    return (
      <div className="space-y-8">
        {allStudents.length === 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 p-3 rounded-full text-amber-600">
                <Database size={32} />
              </div>
              <div>
                <h3 className="font-bold text-amber-900 text-lg">کوئی طالب علم نہیں ملا (No Students Found)</h3>
                <p className="text-amber-700 text-sm">کیا آپ ہر جماعت میں ایک نمونہ طالب علم شامل کرنا چاہتے ہیں؟</p>
              </div>
            </div>
            <button 
              onClick={handleSeedSampleData}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95 whitespace-nowrap"
            >
              <Plus size={20} /> نمونہ ڈیٹا شامل کریں (Add Sample Data)
            </button>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-4">
          {availableClasses.map(cls => (
            <div 
              key={cls.id} 
              onClick={() => { setActiveClass(cls); setClassSubMode('list'); setClassNotice(null); setView(View.CLASS_VIEW); }}
              className={`class-card ${cls.color || 'bg-gray-600'} p-8 rounded-2xl text-white shadow-xl cursor-pointer flex flex-col items-center justify-center gap-4 text-center`}
            >
              <Layers size={56} className="opacity-90" />
              <h3 className="text-4xl urdu-text">{cls.name}</h3>
              <p className="opacity-80 font-bold tracking-wide text-xs uppercase">View Students List</p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const handleAddSingleSample = () => {
    if (!activeClass) return;
    const settings = getSchoolSettings();
    const academicYear = settings.academicYear || '2025-2026';
    const studentId = `sample-${activeClass.id}-${Date.now()}`;
    const newStudent: Student = {
      id: studentId,
      academicYear: academicYear,
      name: `نمونہ طالب علم (${activeClass.name})`,
      nameMarathi: `नमुना विद्यार्थी (${activeClass.name})`,
      fatherName: 'والد کا نام',
      motherName: 'والدہ کا نام',
      aadharNo: '123456789012',
      panId: 'P1234567',
      rollNo: (students.length + 1).toString(),
      grNo: (2000 + students.length).toString(),
      dob: '2015-01-01',
      medium: 'Urdu',
      motherTongue: 'اردو',
      address: 'اسکول ایڈریس، شہر',
      mobile: '9876543210',
      class: activeClass.name,
      division: 'A',
      gender: Gender.BOY,
      attendance: JSON.parse(JSON.stringify(DEFAULT_ATTENDANCE)),
      marks: getInitialMarks(activeClass.name),
      descriptive: {
        term1: getInitialDescriptive(),
        term2: getInitialDescriptive()
      },
      teacherName: '',
      headMasterName: settings.headMasterName || '',
      issueDate: new Date().toISOString().split('T')[0],
      physical1: { age: '', height: '', weight: '' },
      physical2: { age: '', height: '', weight: '' }
    };
    saveStudent(newStudent);
    loadStudents();
  };

  const renderClassView = () => {
    const modeTitle =
      classSubMode === 'bulk_attendance'
        ? 'Bulk Attendance'
        : classSubMode === 'bulk_profile'
        ? 'Bulk Profile'
        : classSubMode === 'bulk_marks'
        ? 'Subject Marks'
        : classSubMode === 'bulk_lafzi'
        ? 'Lafzi Indraj'
        : `Students (${students.length})`;

    return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
      <div className="bg-gray-800 text-white p-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold flex items-center gap-2">
             <Layers /> {activeClass?.name} - {modeTitle}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 justify-center font-sans">
           {classSubMode !== 'list' && (
             <button
               type="button"
               onClick={() => setClassSubMode('list')}
               className="bg-white text-gray-900 hover:bg-gray-100 px-3 py-2 rounded flex items-center gap-1.5 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0"
             >
                <ArrowLeft size={18} /> Students List
             </button>
           )}
           <button
             type="button"
             onClick={() => setClassSubMode(prev => prev === 'bulk_attendance' ? 'list' : 'bulk_attendance')}
             aria-pressed={classSubMode === 'bulk_attendance'}
             className={`px-3 py-2 rounded flex items-center gap-1.5 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0 ${
               classSubMode === 'bulk_attendance'
                 ? 'bg-emerald-100 text-emerald-950 ring-2 ring-emerald-400'
                 : 'bg-emerald-600 hover:bg-emerald-700 text-white'
             }`}
           >
              <CalendarCheck size={18} /> Bulk Attendance
           </button>
           <button
             type="button"
             onClick={() => setClassSubMode(prev => prev === 'bulk_profile' ? 'list' : 'bulk_profile')}
             aria-pressed={classSubMode === 'bulk_profile'}
             className={`px-3 py-2 rounded flex items-center gap-1.5 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0 ${
               classSubMode === 'bulk_profile'
                 ? 'bg-indigo-100 text-indigo-950 ring-2 ring-indigo-400'
                 : 'bg-indigo-600 hover:bg-indigo-700 text-white'
             }`}
           >
              <ClipboardEdit size={18} /> Bulk Profile
           </button>
           <button
             type="button"
             onClick={() => setClassSubMode(prev => prev === 'bulk_marks' ? 'list' : 'bulk_marks')}
             aria-pressed={classSubMode === 'bulk_marks'}
             className={`px-3 py-2 rounded flex items-center gap-1.5 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0 ${
               classSubMode === 'bulk_marks'
                 ? 'bg-orange-100 text-orange-950 ring-2 ring-orange-400'
                 : 'bg-orange-600 hover:bg-orange-700 text-white'
             }`}
           >
              <BookOpenCheck size={18} /> Subject Marks
           </button>
           <button
             type="button"
             onClick={() => setClassSubMode(prev => prev === 'bulk_lafzi' ? 'list' : 'bulk_lafzi')}
             aria-pressed={classSubMode === 'bulk_lafzi'}
             className={`px-3 py-2 rounded flex items-center gap-1.5 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0 ${
               classSubMode === 'bulk_lafzi'
                 ? 'bg-yellow-100 text-yellow-950 ring-2 ring-yellow-400'
                 : 'bg-yellow-600 hover:bg-yellow-700 text-white'
             }`}
           >
              <MessageSquareText size={18} /> Lafzi Indraj
           </button>
           <button onClick={handleAddSingleSample} className="bg-amber-600 hover:bg-amber-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <Plus size={18} /> Sample
           </button>
           <button onClick={() => setShowClassSettings(true)} className="bg-gray-600 hover:bg-gray-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 border-2 border-indigo-400 whitespace-nowrap shrink-0">
              <Settings size={18} /> Class Config
           </button>
           <button onClick={() => handleBackupClass(activeClass?.name || '')} className="bg-slate-600 hover:bg-slate-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <Download size={18} /> Backup
           </button>
           <button onClick={() => handlePrintAll('nond_wahi')} className="bg-blue-600 hover:bg-blue-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <BookOpen size={18} /> All Nond Wahi
           </button>
           <button onClick={() => handlePrintAll('results')} className="bg-teal-600 hover:bg-teal-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <FileCheck size={18} /> Results PDF
           </button>
           <button onClick={() => setView(View.ANTIM_NIKAL)} className="bg-blue-800 hover:bg-blue-900 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <Table size={18} /> Antim Nikal
           </button>
           <button onClick={() => setView(View.ADD)} className="bg-red-700 hover:bg-red-800 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 whitespace-nowrap shrink-0">
              <UserPlus size={18} /> New
           </button>
        </div>
      </div>

      {classSubMode === 'bulk_attendance' && activeClass ? (
        <BulkAttendance
          students={students}
          activeClass={activeClass}
          academicYear={activeAcademicYear || getSchoolSettings().academicYear}
          onSaveComplete={loadStudents}
          onAddStudent={() => {
            setClassSubMode('list');
            setView(View.ADD);
          }}
          onAddSample={handleAddSingleSample}
        />
      ) : classSubMode === 'bulk_profile' && activeClass ? (
        <BulkProfileEdit
          students={students}
          activeClass={activeClass}
          onSaveComplete={loadStudents}
          onAddStudent={() => {
            setClassSubMode('list');
            setView(View.ADD);
          }}
          onAddSample={handleAddSingleSample}
        />
      ) : classSubMode === 'bulk_marks' && activeClass ? (
        <QuickMarksEntry
          students={students}
          activeClass={activeClass}
          onSave={loadStudents}
          onCancel={() => setClassSubMode('list')}
          onAddStudent={() => {
            setClassSubMode('list');
            setView(View.ADD);
          }}
          onAddSample={handleAddSingleSample}
        />
      ) : classSubMode === 'bulk_lafzi' && activeClass ? (
        <BulkLafziIndraj
          students={students}
          activeClass={activeClass}
          onSaveComplete={loadStudents}
          onAddStudent={() => {
            setClassSubMode('list');
            setView(View.ADD);
          }}
          onAddSample={handleAddSingleSample}
        />
      ) : (
      <>
      {classNotice && (
        <div
          role="status"
          className="border-b border-emerald-200 bg-emerald-50 px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-emerald-900 font-sans"
        >
          <span className="flex items-center gap-2">
            <Check size={16} className="text-emerald-700 shrink-0" />
            {classNotice}
          </span>
          <button
            type="button"
            onClick={() => setClassNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <div className="p-4 border-b flex flex-wrap gap-4 items-center justify-between bg-gray-50">
         <div className="flex gap-4">
            <button onClick={handleRestoreTrigger} className="text-blue-700 hover:underline flex items-center gap-1 text-xs font-bold uppercase tracking-wider">
               <Database size={16} /> Restore JSON
            </button>
            <input type="file" ref={restoreInputRef} onChange={handleRestoreFile} className="hidden" accept=".json" />
         </div>
         <div className="flex gap-4 items-center">
            <button onClick={() => fileInputRef.current?.click()} className="text-green-700 hover:underline flex items-center gap-1 text-xs font-bold uppercase tracking-wider">
               <FileSpreadsheet size={16} /> Import Excel
            </button>
            <button onClick={handleDownloadTemplate} className="text-gray-600 hover:underline flex items-center gap-1 text-xs font-bold uppercase tracking-wider ml-4">
               <Download size={16} /> Template
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".xlsx, .xls" />
         </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-gray-100 text-gray-700 border-b">
            <tr className="text-xs font-bold uppercase tracking-wider">
              <th className="p-4 w-16 text-center">Roll</th>
              <th className="p-4 text-right">Name (نام)</th>
              <th className="p-4">
                <div className="flex items-center justify-center gap-0.5" dir="ltr">
                  <div className="flex-1 text-center min-w-[45px] text-[10px] text-gray-500 border-r border-gray-300 font-sans">DELETE</div>
                  <div className="flex-1 text-center min-w-[45px] text-[10px] text-gray-500 border-r border-gray-300 font-sans">PROFILE</div>
                  <div className="flex-1 text-center min-w-[45px] text-[10px] text-gray-500 border-r border-gray-300 font-sans">NOND WAHI</div>
                  <div className="flex-1 text-center min-w-[45px] text-[10px] text-gray-500 border-r border-gray-300 font-sans">RESULT</div>
                  <div className="flex-1 text-center min-w-[45px] text-[10px] text-gray-500 font-sans">ATTENDANCE</div>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {students.map(student => (
              <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                <td className="p-4 text-center font-bold">{student.rollNo}</td>
                <td className="p-4 text-right">
                   <div className="font-bold text-lg urdu-text" onClick={() => handleEdit(student)} title="Edit Profile">{student.name}</div>
                   <div className="text-xs text-gray-500" dir="ltr">{student.nameMarathi}</div>
                </td>
                <td className="p-2">
                   <div className="flex items-center justify-center gap-0.5" dir="ltr">
                      <button onClick={() => handleDelete(student.id)} className="flex-1 p-2 text-red-600 hover:bg-red-50 rounded flex justify-center border-r border-gray-200" title="Delete">
                        <Trash2 size={18} />
                      </button>
                      <button onClick={() => handleEdit(student)} className="flex-1 p-2 text-blue-600 hover:bg-blue-50 rounded flex justify-center border-r border-gray-200" title="Edit Profile">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleNondWahiEntry(student)} className="flex-1 p-2 text-yellow-600 hover:bg-yellow-50 rounded flex justify-center border-r border-gray-200" title="Nond Wahi">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => handleResultView(student)} className="flex-1 p-2 text-teal-600 hover:bg-teal-50 rounded flex justify-center border-r border-gray-200" title="View Result">
                        <FileText size={18} />
                      </button>
                      <button onClick={() => handleAttendance(student)} className="flex-1 p-2 text-indigo-600 hover:bg-indigo-50 rounded flex justify-center" title="Attendance">
                        <Calendar size={18} />
                      </button>
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>
      )}
    </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      <div className="no-print bg-red-800 text-white p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-xl">
        <h1 className="text-2xl font-black flex items-center gap-2 tracking-tight">
          <Smartphone size={32} /> SmartResult 
          <span className="text-xs bg-white text-red-800 px-2 py-0.5 rounded-full">v1.0</span>
          {isOffline && (
            <span className="text-[10px] bg-yellow-400 text-black px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse font-sans">
              <Zap size={10} fill="currentColor" /> OFFLINE
            </span>
          )}
        </h1>
        
        <div className="flex flex-wrap items-center gap-3">
          {availableYears.length > 0 && (
            <div className="flex items-center gap-2 bg-red-900 px-3 py-1 rounded-lg border border-red-700">
              <Calendar size={16} className="text-red-300" />
              <select 
                value={activeAcademicYear} 
                onChange={(e) => handleYearChange(e.target.value)}
                className="bg-transparent text-white font-bold outline-none cursor-pointer"
              >
                {availableYears.map(year => (
                  <option key={year} value={year} className="bg-red-800">{year}</option>
                ))}
              </select>
            </div>
          )}
          
          <div className="h-8 w-px bg-red-700 mx-1 hidden md:block"></div>
          
          <button onClick={() => setView(View.DASHBOARD)} className={`p-2 rounded-full transition-all ${view === View.DASHBOARD ? 'bg-white text-red-800' : 'hover:bg-red-700'}`} title="Dashboard">
             <Home size={22} />
          </button>
          
          <button onClick={() => setView(View.ADMIN)} className={`p-2 rounded-full transition-all ${view === View.ADMIN ? 'bg-white text-red-800' : 'hover:bg-red-700'}`} title="Settings">
             <UserCog size={22} />
          </button>

          {installPrompt && (
            <button onClick={handleInstallClick} className="bg-yellow-500 hover:bg-yellow-400 text-black px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg animate-pulse">
               <Download size={18} /> Install App
            </button>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-6 px-4 print-root-container">
        {view === View.DASHBOARD && renderDashboard()}
        {view === View.CLASS_VIEW && renderClassView()}
        {view === View.ADD && <StudentForm onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.EDIT && selectedStudent && <StudentForm existingStudent={selectedStudent} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.NOND_WAHI && selectedStudent && <NondWahi student={selectedStudent} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.QUICK_MARKS && activeClass && <QuickMarksEntry students={students} activeClass={activeClass} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.RESULT && selectedStudent && (
          <div className="space-y-6">
            <style media="print">{`@page { size: A4 ${resultType === 'final' ? 'landscape' : 'portrait'}; margin: 0mm; }`}</style>
            <div className="no-print flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-lg shadow border-l-4 border-teal-500">
               <button onClick={() => setView(View.CLASS_VIEW)} className="flex items-center gap-2 text-gray-600 hover:text-black font-bold">
                  <ArrowLeft size={20} /> Back to List
               </button>

               <div className="inline-flex rounded-lg bg-gray-100 p-1 border border-gray-300" role="tablist" aria-label="Result type">
                  <button
                    type="button"
                    onClick={() => setResultType('sem1')}
                    className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${
                      resultType === 'sem1'
                        ? 'bg-teal-600 text-white shadow'
                        : 'text-gray-700 hover:text-black'
                    }`}
                  >
                    1st Sem Result <span className="urdu-text mr-1 text-xs">(پہلی ششماہی)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultType('final')}
                    className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${
                      resultType === 'final'
                        ? 'bg-amber-600 text-white shadow'
                        : 'text-gray-700 hover:text-black'
                    }`}
                  >
                    Final Result <span className="urdu-text mr-1 text-xs">(فائنل رزلٹ)</span>
                  </button>
               </div>

               <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => window.print()} 
                    className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow transition active:scale-95"
                    title="Print directly or save via browser PDF"
                  >
                     <Printer size={18} /> Print / Save PDF
                  </button>
                  <button 
                    onClick={() => handleDownloadPDF(
                      resultType === 'final' ? `final-report-card-${selectedStudent.id}` : `report-card-${selectedStudent.id}`,
                      `${resultType === 'final' ? 'Final_Result' : 'First_Sem_Result'}_${selectedStudent.rollNo}.pdf`,
                      resultType === 'final' ? 'landscape' : 'portrait',
                      'a4'
                    )} 
                    disabled={isDownloading}
                    className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow disabled:opacity-50 transition active:scale-95"
                  >
                     {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />} {resultType === 'final' ? 'Final Result PDF' : '1st Sem PDF'}
                  </button>
               </div>
            </div>
            <div className="overflow-auto bg-gray-300 p-8 rounded-xl shadow-inner print-preview-wrapper">
               {resultType === 'final' ? (
                 <FinalReportCardTemplate student={selectedStudent} />
               ) : (
                 <ReportCardTemplate student={selectedStudent} />
               )}
            </div>
          </div>
        )}
        {view === View.ADMIN && <AdminPanel />}
        {view === View.ANTIM_NIKAL && activeClass && <AntimNikalView students={students} academicYear={activeAcademicYear} onBack={() => setView(View.CLASS_VIEW)} />}
        
        {(view === View.PRINT_ALL || view === View.PRINT_ALL_RESULTS) && (
          <div className="space-y-6">
             {view === View.PRINT_ALL_RESULTS && (
               <style media="print">{`@page { size: A4 ${resultType === 'final' ? 'landscape' : 'portrait'}; margin: 0mm; }`}</style>
             )}
             <div className="no-print flex flex-wrap justify-between items-center bg-white p-4 rounded-lg shadow sticky top-20 z-40 gap-2">
                <button onClick={() => setView(View.CLASS_VIEW)} className="flex items-center gap-2 text-gray-600 hover:text-black font-bold">
                   <ArrowLeft size={20} /> Back to List
                </button>

                {view === View.PRINT_ALL_RESULTS && (
                  <div className="inline-flex rounded-lg bg-gray-100 p-1 border border-gray-300" role="tablist" aria-label="Bulk result type">
                    <button
                      type="button"
                      onClick={() => setResultType('sem1')}
                      className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${
                        resultType === 'sem1'
                          ? 'bg-teal-600 text-white shadow'
                          : 'text-gray-700 hover:text-black'
                      }`}
                    >
                      1st Sem <span className="urdu-text mr-1 text-xs">(پہلی ششماہی)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultType('final')}
                      className={`px-4 py-1.5 rounded-md text-sm font-bold transition ${
                        resultType === 'final'
                          ? 'bg-amber-600 text-white shadow'
                          : 'text-gray-700 hover:text-black'
                      }`}
                    >
                      Final Result <span className="urdu-text mr-1 text-xs">(فائنل رزلٹ)</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                   <button 
                     onClick={() => window.print()} 
                     className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow transition active:scale-95"
                     title="Print directly or save via browser PDF"
                   >
                      <Printer size={18} /> Print / Save PDF
                   </button>
                   <button 
                     onClick={() => handleDownloadPDF(
                       'bulk-container',
                       `${view === View.PRINT_ALL ? 'Nond_Wahi' : (resultType === 'final' ? 'Final_Results' : 'First_Sem_Results')}_${activeClass?.name || 'Class'}.pdf`,
                       view === View.PRINT_ALL_RESULTS && resultType === 'final' ? 'landscape' : 'portrait',
                       view === View.PRINT_ALL ? 'legal' : 'a4'
                     )} 
                     disabled={isDownloading}
                     className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow disabled:opacity-50 transition active:scale-95"
                   >
                      {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />} Download All PDF
                   </button>
                   <button 
                     onClick={handleDownloadBulkPNGs} 
                     disabled={isDownloading} 
                     className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow disabled:opacity-50 transition active:scale-95"
                   >
                      {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} High Quality PNGs
                   </button>
                </div>
             </div>
             
             {isDownloading && (
               <div className="no-print bg-blue-600 text-white p-4 rounded-lg shadow-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Loader2 className="animate-spin" />
                     <span className="font-bold">Exporting {downloadProgress.current} of {downloadProgress.total}...</span>
                  </div>
                  <div className="w-64 h-2 bg-blue-800 rounded-full overflow-hidden">
                     <div className="bg-white h-full transition-all" style={{ width: `${(downloadProgress.current/downloadProgress.total)*100}%` }}></div>
                  </div>
               </div>
             )}

             <div id="bulk-container" className="flex flex-col gap-10 bg-gray-300 p-4 md:p-10 rounded-xl overflow-auto">
                {view === View.PRINT_ALL && <FrontPageTemplate students={students} />}
                {students.map(s => (
                  <React.Fragment key={s.id}>
                    {view === View.PRINT_ALL ? (
                       <ResultTemplate student={s} id={`nond-wahi-${s.id}`} />
                    ) : resultType === 'final' ? (
                       <FinalReportCardTemplate student={s} id={`final-report-card-${s.id}`} />
                    ) : (
                       <ReportCardTemplate student={s} id={`report-card-${s.id}`} />
                    )}
                  </React.Fragment>
                ))}
             </div>
          </div>
        )}
      </div>

      {showAttendanceModal && studentForAttendance && (
        <AttendanceModal student={studentForAttendance} onClose={() => setShowAttendanceModal(false)} onSave={loadStudents} />
      )}
      
      {showClassSettings && activeClass && (
        <ClassSettingsModal classEntity={activeClass} onClose={() => setShowClassSettings(false)} onSave={loadStudents} />
      )}
    </div>
  );
};

export default App;