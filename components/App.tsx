import React, { useState, useEffect, useRef } from 'react';
import { Student, Gender, DEFAULT_ATTENDANCE, ClassEntity } from '../types';
import { getStudents, deleteStudent, saveStudent, getInitialMarks, getInitialDescriptive, getSchoolSettings, getClasses } from '../services/storage';
import StudentForm from './StudentForm';
import ResultTemplate from './ResultTemplate';
import ReportCardTemplate from './ReportCardTemplate';
import FrontPageTemplate from './FrontPageTemplate';
import AntimNikalView from './AntimNikalView'; 
import AdminPanel from './AdminPanel';
import NondWahi from './NondWahi';
import QuickMarksEntry from './QuickMarksEntry';
import AttendanceModal from './AttendanceModal';
import ClassSettingsModal from './ClassSettingsModal';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { generateHighQualityPDF } from '../services/pdfService';
import { Printer, UserPlus, FileText, Trash2, Edit, Settings, BookOpen, Calendar, ArrowLeft, Download, Table, FileSpreadsheet, ChevronDown, AlertTriangle, FileCheck, Layers, Database, Save, Smartphone, Home, UserCog, Loader2, Image as ImageIcon, Edit2, LogOut, FileType, Archive, Zap } from 'lucide-react';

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
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showClassSettings, setShowClassSettings] = useState(false);
  const [studentForAttendance, setStudentForAttendance] = useState<Student | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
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
       if (freshClass) setActiveClass(freshClass);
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
    if(window.confirm('کیا آپ واقعی حذف کرنا چاہتے ہیں؟ (Are you sure you want to delete?)')) {
      deleteStudent(id);
      setStudents(prev => prev.filter(s => String(s.id) !== String(id)));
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
    const dataStr = JSON.stringify(classStudents, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const exportFileDefaultName = `Backup_${className}_${activeAcademicYear}.json`;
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
        const restoredData: Student[] = JSON.parse(content);
        if (!Array.isArray(restoredData)) throw new Error("Invalid format");

        if (confirm(`کیا آپ واقعی ${restoredData.length} طلباء کا ڈیٹا بحال کرنا چاہتے ہیں؟`)) {
          restoredData.forEach(s => {
            s.class = activeClass.name;
            saveStudent(s, false);
          });
          alert("ڈیٹا کامیابی سے بحال ہو گیا!");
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
    // If it's a number (Excel serial date)
    if (typeof val === 'number') {
      // Excel dates start from Jan 1, 1900. 
      // 25569 is the number of days between Jan 1, 1900 and Jan 1, 1970
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return date.toISOString().split('T')[0];
    }
    const dateStr = String(val).trim();
    // Check if it's already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    
    // Try to parse standard string formats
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

    const pages = container.querySelectorAll('.printable-page');
    if (pages.length === 0) return;

    setIsDownloading(true);
    setDownloadProgress({ current: 0, total: pages.length });
    
    const originalScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const isNondWahi = view === View.PRINT_ALL;
      const baseFilename = isNondWahi ? 'Nond_Wahi' : 'Result';

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        setDownloadProgress({ current: i + 1, total: pages.length });

        const canvas = await html2canvas(page, {
          scale: 2.5,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          width: page.offsetWidth,
          height: page.offsetHeight,
          scrollY: -window.scrollY,
          scrollX: -window.scrollX
        });

        const image = canvas.toDataURL("image/png", 1.0);
        const link = document.createElement('a');
        
        let filename = `${baseFilename}_Page_${i + 1}.png`;
        if (i === 0 && isNondWahi) filename = `NondWahi_FrontPage.png`;
        
        link.download = filename;
        link.href = image;
        link.click();
        
        await new Promise(resolve => setTimeout(resolve, 600));
      }
      
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    } catch (error) {
      console.error('Bulk PNG Export Error:', error);
      alert('تصویر تیار کرنے میں غلطی ہوئی (Error generating images).');
      setIsDownloading(false);
      window.scrollTo(0, originalScrollY);
    }
  };

  const handleDownloadZIP = async (elementId: string, filename: string) => {
    const container = document.getElementById(elementId);
    if (!container) return;

    const pages = container.querySelectorAll('.printable-page');
    const targetPages = pages.length > 0 ? Array.from(pages) : [container];

    setIsDownloading(true);
    setDownloadProgress({ current: 0, total: targetPages.length });
    
    const originalScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      
      for (let i = 0; i < targetPages.length; i++) {
        const page = targetPages[i] as HTMLElement;
        setDownloadProgress({ current: i + 1, total: targetPages.length });

        const canvas = await html2canvas(page, {
          scale: 3, 
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          width: page.offsetWidth,
          height: page.offsetHeight,
          scrollY: -window.scrollY,
          scrollX: -window.scrollX
        });

        const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
        
        if (blob) {
            let pageName = `Page_${i + 1}.png`;
            if (i === 0 && elementId === 'bulk-container' && view === View.PRINT_ALL) {
                pageName = `FrontPage.png`;
            }
            zip.file(pageName, blob);
        }
        
        await new Promise(resolve => setTimeout(resolve, 300));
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

  const handleDownloadPDF = async (elementId: string, filename: string, orientation: 'portrait' | 'landscape' = 'portrait') => {
    setIsDownloading(true);
    try {
      await generateHighQualityPDF({
        elementId,
        filename,
        orientation,
        format: 'a4'
      });
    } catch (err: any) {
      console.error('PDF Generation Error:', err);
      alert('PDF تیار کرنے میں غلطی ہوئی۔ High Quality PNG استعمال کریں۔');
    } finally {
      setIsDownloading(false);
    }
  };

  const renderDashboard = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-4">
      {availableClasses.map(cls => (
        <div 
          key={cls.id} 
          onClick={() => { setActiveClass(cls); setView(View.CLASS_VIEW); }}
          className={`class-card ${cls.color || 'bg-gray-600'} p-8 rounded-2xl text-white shadow-xl cursor-pointer flex flex-col items-center justify-center gap-4 text-center`}
        >
          <Layers size={56} className="opacity-90" />
          <h3 className="text-4xl urdu-text">{cls.name}</h3>
          <p className="opacity-80 font-bold tracking-wide text-xs uppercase">View Students List</p>
        </div>
      ))}
    </div>
  );

  const renderClassView = () => (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
      <div className="bg-gray-800 text-white p-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
           <Layers /> {activeClass?.name} - Students ({students.length})
        </h2>
        <div className="flex flex-wrap gap-2 justify-center">
           <button onClick={() => setShowClassSettings(true)} className="bg-gray-600 hover:bg-gray-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95 border-2 border-indigo-400">
              <Settings size={18} /> Class Config
           </button>
           <button onClick={() => handleBackupClass(activeClass?.name || '')} className="bg-indigo-600 hover:bg-indigo-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95">
              <Download size={18} /> Backup
           </button>
           <button onClick={() => handlePrintAll('nond_wahi')} className="bg-blue-600 hover:bg-blue-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95">
              <BookOpen size={18} /> All Nond Wahi
           </button>
           <button onClick={() => handlePrintAll('results')} className="bg-teal-600 hover:bg-teal-700 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95">
              <FileCheck size={18} /> Results PDF
           </button>
           <button onClick={() => setView(View.ANTIM_NIKAL)} className="bg-blue-800 hover:bg-blue-900 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95">
              <Table size={18} /> Antim Nikal
           </button>
           <button onClick={() => setView(View.ADD)} className="bg-red-700 hover:bg-red-800 p-2 rounded flex items-center gap-1 text-sm font-bold shadow transition active:scale-95">
              <UserPlus size={18} /> New
           </button>
        </div>
      </div>
      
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
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 font-['Noto_Nastaliq_Urdu']">
      <div className="no-print bg-red-800 text-white p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-xl">
        <h1 className="text-2xl font-black flex items-center gap-2 tracking-tight">
          <Smartphone size={32} /> SmartResult <span className="text-xs bg-white text-red-800 px-2 py-0.5 rounded-full">v1.0</span>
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

      <div className="max-w-7xl mx-auto py-6 px-4">
        {view === View.DASHBOARD && renderDashboard()}
        {view === View.CLASS_VIEW && renderClassView()}
        {view === View.ADD && <StudentForm onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.EDIT && selectedStudent && <StudentForm existingStudent={selectedStudent} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.NOND_WAHI && selectedStudent && <NondWahi student={selectedStudent} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} onPrint={() => handleDownloadZIP(`nond-wahi-${selectedStudent.id}`, `Nond_Wahi_${selectedStudent.rollNo}.zip`)} />}
        {view === View.QUICK_MARKS && activeClass && <QuickMarksEntry students={students} activeClass={activeClass} onSave={handleSave} onCancel={() => setView(View.CLASS_VIEW)} />}
        {view === View.RESULT && selectedStudent && (
          <div className="space-y-6">
            <div className="no-print flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-lg shadow border-l-4 border-teal-500">
               <button onClick={() => setView(View.CLASS_VIEW)} className="flex items-center gap-2 text-gray-600 hover:text-black font-bold">
                  <ArrowLeft size={20} /> Back to List
               </button>
               <div className="flex gap-2">
                  <button onClick={() => handleDownloadZIP(`result-${selectedStudent.id}`, `Result_${selectedStudent.rollNo}.zip`)} className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow">
                     <Archive size={18} /> Result ZIP
                  </button>
                  <button onClick={() => handleDownloadPDF(`report-card-${selectedStudent.id}`, `Report_Card_${selectedStudent.rollNo}.pdf`, 'landscape')} className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow">
                     <Printer size={18} /> Report Card PDF
                  </button>
               </div>
            </div>
            <div className="overflow-auto bg-gray-300 p-8 rounded-xl shadow-inner">
               <ResultTemplate student={selectedStudent} />
               <div className="my-10 border-t-4 border-dashed border-gray-400"></div>
               <ReportCardTemplate student={selectedStudent} />
            </div>
          </div>
        )}
        {view === View.ADMIN && <AdminPanel />}
        {view === View.ANTIM_NIKAL && activeClass && <AntimNikalView students={students} academicYear={activeAcademicYear} onBack={() => setView(View.CLASS_VIEW)} />}
        
        {(view === View.PRINT_ALL || view === View.PRINT_ALL_RESULTS) && (
          <div className="space-y-6">
             <div className="no-print flex justify-between items-center bg-white p-4 rounded-lg shadow sticky top-20 z-40">
                <button onClick={() => setView(View.CLASS_VIEW)} className="flex items-center gap-2 text-gray-600 hover:text-black font-bold">
                   <ArrowLeft size={20} /> Back to List
                </button>
                <div className="flex gap-2">
                   <button onClick={handleDownloadBulkPNGs} disabled={isDownloading} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow disabled:opacity-50">
                      {isDownloading ? <Loader2 className="animate-spin" /> : <ImageIcon size={18} />} High Quality PNGs
                   </button>
                   <button onClick={() => handleDownloadZIP('bulk-container', `Bulk_Export_${activeClass?.name}.zip`)} disabled={isDownloading} className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow disabled:opacity-50">
                      {isDownloading ? <Loader2 className="animate-spin" /> : <Archive size={18} />} Download ZIP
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

             <div id="bulk-container" className="flex flex-col gap-10 bg-gray-300 p-4 md:p-10 rounded-xl">
                {view === View.PRINT_ALL && <FrontPageTemplate students={students} />}
                {students.map(s => (
                  <React.Fragment key={s.id}>
                    {view === View.PRINT_ALL ? (
                       <ResultTemplate student={s} id={`nond-wahi-${s.id}`} />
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