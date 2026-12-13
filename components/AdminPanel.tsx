
import React, { useState, useEffect, useRef } from 'react';
import { SubjectEntity, SchoolSettings, ClassEntity, Attendance, Gender, Student } from '../types';
import { 
  getSubjects, saveSubject, deleteSubject,
  getSchoolSettings, saveSchoolSettings, getClasses,
  saveClass, deleteClass, getGlobalWorkingDays, saveGlobalWorkingDays,
  getStudents, saveStudent, getInitialMarks, getInitialDescriptive
} from '../services/storage';
import { Trash2, Plus, Shield, School, Edit2, Layers, Calendar, Save, Info, Database, Download, Upload, AlertCircle, UserPlus, FileCode } from 'lucide-react';
import GoogleAppsScriptModal from './GoogleAppsScriptModal';

const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'subjects' | 'classes' | 'school' | 'attendance' | 'database' | 'promote' | 'apps_script'>('subjects');
  const [showScriptModal, setShowScriptModal] = useState(false);
  
  const [subjects, setSubjects] = useState<SubjectEntity[]>([]);
  const [classes, setClasses] = useState<ClassEntity[]>([]);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(getSchoolSettings());
  const [workingDays, setWorkingDays] = useState<Attendance[]>(getGlobalWorkingDays());

  const [editingSubject, setEditingSubject] = useState<SubjectEntity | null>(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectNameUrdu, setNewSubjectNameUrdu] = useState('');
  const [newSubjectNameMarathi, setNewSubjectNameMarathi] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassColor, setNewClassColor] = useState('bg-blue-600');
  const [propagateAttendance, setPropagateAttendance] = useState(false);
  
  const [nextAcademicYear, setNextAcademicYear] = useState('');
  const [promotionMap, setPromotionMap] = useState<Record<string, string>>({});
  
  const fullRestoreInputRef = useRef<HTMLInputElement>(null);

  const getSuggestedNextYear = (current: string): string => {
    const match = current.match(/^(\d{4})-(\d{4})$/);
    if (match) {
      const start = parseInt(match[1]) + 1;
      const end = parseInt(match[2]) + 1;
      return `${start}-${end}`;
    }
    const matchSingle = current.match(/^(\d{4})$/);
    if (matchSingle) {
      return (parseInt(matchSingle[1]) + 1).toString();
    }
    return '';
  };

  useEffect(() => {
    if (schoolSettings && schoolSettings.academicYear) {
      setNextAcademicYear(getSuggestedNextYear(schoolSettings.academicYear));
    }
  }, [schoolSettings]);

  useEffect(() => {
    const map: Record<string, string> = {};
    classes.forEach((cls, idx) => {
      map[cls.name] = classes[idx + 1]?.name || 'passed_out';
    });
    setPromotionMap(map);
  }, [classes]);

  const handlePromoteStudents = () => {
    if (!nextAcademicYear) {
      alert("براہ کرم اگلا تعلیمی سال درج کریں۔ (Please enter next academic year)");
      return;
    }

    const currentYear = schoolSettings.academicYear;
    const allStudents = getStudents();
    const currentYearStudents = allStudents.filter(s => s.academicYear === currentYear);

    if (currentYearStudents.length === 0) {
      alert(`موجودہ تعلیمی سال (${currentYear}) میں کوئی طالب علم نہیں ملا۔ (No students found in current year)`);
      return;
    }

    const confirmMsg = `کیا آپ واقعی اگلا تعلیمی سال ${nextAcademicYear} شروع کرنا چاہتے ہیں اور موجودہ سال (${currentYear}) کے ${currentYearStudents.length} طلباء کو نئی جماعتوں میں ترقی دینا چاہتے ہیں؟\n\n(Are you sure you want to start next academic year ${nextAcademicYear} and promote ${currentYearStudents.length} students from the current year ${currentYear}?)`;
    if (!confirm(confirmMsg)) return;

    let promotedCount = 0;
    let passedOutCount = 0;
    const timestamp = Date.now();

    const newStudentsList = [...allStudents];

    currentYearStudents.forEach((std, index) => {
      const destClass = promotionMap[std.class];
      if (!destClass || destClass === 'passed_out') {
        passedOutCount++;
        return; // Passed out students won't have records created in the next year
      }

      const promotedStudent: Student = {
        ...std,
        id: `${timestamp}-${index}-${Math.random().toString(36).substr(2, 5)}`,
        academicYear: nextAcademicYear,
        class: destClass,
        attendance: getGlobalWorkingDays().map(day => ({ ...day, presentDays: 0 })),
        marks: getInitialMarks(destClass),
        descriptive: {
          term1: getInitialDescriptive(),
          term2: getInitialDescriptive()
        },
        physical1: { age: '', height: '', weight: '' },
        physical2: { age: '', height: '', weight: '' },
        issueDate: new Date().toISOString().split('T')[0]
      };

      newStudentsList.push(promotedStudent);
      promotedCount++;
    });

    // Save all students
    localStorage.setItem('school_pwa_students', JSON.stringify(newStudentsList));

    // Save updated school settings
    const updatedSettings: SchoolSettings = {
      ...schoolSettings,
      academicYear: nextAcademicYear
    };
    saveSchoolSettings(updatedSettings);

    alert(`تعلیمی سال ${nextAcademicYear} کامیابی سے شروع ہو گیا ہے!\n\n- ${promotedCount} طلباء کو اگلی جماعت میں ترقی دی گئی۔\n- ${passedOutCount} طلباء فارغ التحصیل (Passed Out) ہو گئے۔`);
    window.location.reload();
  };

  const CLASS_COLOR_OPTIONS = [
    { label: 'Blue', value: 'bg-blue-600' },
    { label: 'Green', value: 'bg-green-600' },
    { label: 'Red', value: 'bg-red-600' },
    { label: 'Purple', value: 'bg-purple-600' },
    { label: 'Amber', value: 'bg-amber-600' },
    { label: 'Indigo', value: 'bg-indigo-600' },
    { label: 'Pink', value: 'bg-pink-600' },
    { label: 'Teal', value: 'bg-teal-600' },
    { label: 'Emerald', value: 'bg-emerald-600' },
    { label: 'Orange', value: 'bg-orange-600' },
    { label: 'Rose', value: 'bg-rose-600' }
  ];

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setSubjects(getSubjects());
    setClasses(getClasses());
    setSchoolSettings(getSchoolSettings());
    setWorkingDays(getGlobalWorkingDays());
  };

  const handleAddSubject = () => {
    if (!newSubjectName || !newSubjectNameUrdu) return;
    saveSubject({ 
      id: editingSubject ? editingSubject.id : Date.now().toString(), 
      name: newSubjectName, 
      nameUrdu: newSubjectNameUrdu,
      nameMarathi: newSubjectNameMarathi || newSubjectName
    });
    setNewSubjectName('');
    setNewSubjectNameUrdu('');
    setNewSubjectNameMarathi('');
    setEditingSubject(null);
    refreshData();
  };

  const handleEditSubject = (sub: SubjectEntity) => {
    setEditingSubject(sub);
    setNewSubjectName(sub.name);
    setNewSubjectNameUrdu(sub.nameUrdu);
    setNewSubjectNameMarathi(sub.nameMarathi);
  };

  const handleCancelEdit = () => {
    setEditingSubject(null);
    setNewSubjectName('');
    setNewSubjectNameUrdu('');
    setNewSubjectNameMarathi('');
  };

  const handleDeleteSubject = (id: string) => {
    if (confirm('کیا آپ واقعی حذف کرنا چاہتے ہیں؟')) {
      deleteSubject(id);
      refreshData();
    }
  };

  const handleAddClass = () => {
    if (!newClassName) return;
    saveClass({ 
      id: Date.now().toString(), 
      name: newClassName,
      color: newClassColor
    });
    setNewClassName('');
    refreshData();
  };

  const handleDeleteClass = (id: string) => {
    if (confirm('کیا آپ واقعی حذف کرنا چاہتے ہیں؟')) {
      deleteClass(id);
      refreshData();
    }
  };

  const handleSaveSchool = () => {
    saveSchoolSettings(schoolSettings);
    alert('اسکول کی ترتیبات محفوظ ہو گئیں! (Saved)');
    refreshData();
  };

  const handleWorkingDaysChange = (index: number, value: string) => {
    const updated = [...workingDays];
    updated[index] = { ...updated[index], workingDays: parseInt(value) || 0 };
    setWorkingDays(updated);
  };

  const handleSaveWorkingDays = () => {
    saveGlobalWorkingDays(workingDays, propagateAttendance);
    alert('اسکول کے جاری ایام محفوظ کر لیے گئے! (Working days saved)');
    refreshData();
  };

  const handleFullBackup = () => {
    const allData = {
      version: "1.0",
      timestamp: new Date().toISOString(),
      students: getStudents(),
      classes: getClasses(),
      subjects: getSubjects(),
      settings: getSchoolSettings(),
      workingDays: getGlobalWorkingDays(),
      users: JSON.parse(localStorage.getItem('school_pwa_users') || '[]')
    };

    const dataStr = JSON.stringify(allData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().split('T')[0];
    const link = document.createElement('a');
    link.href = url;
    link.download = `SmartResult_Full_Backup_${date}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFullRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const data = JSON.parse(content);
        
        if (!data.students || !data.classes || !data.subjects) {
          throw new Error("Invalid backup file format");
        }

        if (confirm("انتباہ: یہ عمل آپ کے موجودہ تمام ڈیٹا کو مٹا کر بیک اپ فائل کے ڈیٹا سے بدل دے گا۔ کیا آپ جاری رکھنا چاہتے ہیں؟ (Caution: This will overwrite ALL current data. Continue?)")) {
          localStorage.setItem('school_pwa_students', JSON.stringify(data.students));
          localStorage.setItem('school_pwa_classes', JSON.stringify(data.classes));
          localStorage.setItem('school_pwa_subjects', JSON.stringify(data.subjects));
          localStorage.setItem('school_pwa_settings', JSON.stringify(data.settings));
          localStorage.setItem('school_pwa_working_days', JSON.stringify(data.workingDays));
          if (data.users && data.users.length > 0) {
            localStorage.setItem('school_pwa_users', JSON.stringify(data.users));
          }
          
          alert("تمام ڈیٹا کامیابی سے بحال ہو گیا! ایپ کو ری لوڈ کیا جا رہا ہے۔");
          window.location.reload();
        }
      } catch (err) {
        alert("ڈیٹا بحال کرنے میں غلطی ہوئی: براہ کرم درست فائل منتخب کریں۔");
      }
    };
    reader.readAsText(file);
    if (fullRestoreInputRef.current) fullRestoreInputRef.current.value = '';
  };

  const handleSeedSampleData = () => {
    const classes = getClasses();
    const settings = getSchoolSettings();
    const academicYear = settings.academicYear || '2025-2026';
    
    if (classes.length === 0) {
      alert("پہلے جماعتیں شامل کریں! (Add classes first)");
      return;
    }

    if (!confirm("کیا آپ واقعی تمام جماعتوں میں ایک نمونہ طالب علم شامل کرنا چاہتے ہیں؟")) {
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
        attendance: getGlobalWorkingDays(),
        marks: getInitialMarks(cls.name),
        descriptive: {
          term1: getInitialDescriptive(),
          term2: getInitialDescriptive()
        },
        teacherName: cls.teacherName || '',
        headMasterName: settings.headMasterName || '',
        issueDate: new Date().toISOString().split('T')[0]
      };
      saveStudent(newStudent);
    });
    
    alert('تمام جماعتوں میں نمونہ طلباء کامیابی سے شامل کر دیے گئے! (Sample students added successfully)');
    refreshData();
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 border-b pb-4">
        <Shield /> سیٹنگز (Settings)
      </h2>

      <div className="flex gap-2 mb-6 border-b overflow-x-auto">
        <button 
          onClick={() => setActiveTab('subjects')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'subjects' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          مضامین (Subjects)
        </button>
        <button 
          onClick={() => setActiveTab('classes')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'classes' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          جماعتیں (Classes)
        </button>
        <button 
          onClick={() => setActiveTab('school')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'school' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          اسکول کی تفصیلات (School)
        </button>
        <button 
          onClick={() => setActiveTab('attendance')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'attendance' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          اسکول جاری دن (Working Days)
        </button>
        <button 
          onClick={() => setActiveTab('database')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'database' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          ڈیٹا بیک اپ (Database)
        </button>
        <button 
          onClick={() => setActiveTab('promote')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors ${activeTab === 'promote' ? 'bg-red-100 text-red-800 border-b-2 border-red-800' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          ترقی جماعت و نیا سال (Promote & New Year)
        </button>
        <button 
          onClick={() => setActiveTab('apps_script')}
          className={`px-4 py-2 font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 ${activeTab === 'apps_script' ? 'bg-indigo-100 text-indigo-900 border-b-2 border-indigo-800' : 'text-indigo-700 hover:bg-indigo-50'}`}
        >
          <FileCode size={18} /> گوگل شیٹ اسکرپٹ (Google Apps Script)
        </button>
      </div>

      {activeTab === 'subjects' && (
        <div>
          <div className="flex flex-col gap-2 mb-4 bg-gray-50 p-4 rounded border">
            <h3 className="font-bold border-b pb-2 mb-2">
              {editingSubject ? 'مضمون میں ترمیم کریں (Edit Subject)' : 'نیا مضمون شامل کریں (Add New Subject)'}
            </h3>
            <div className="flex flex-wrap gap-2">
              <input 
                type="text" 
                value={newSubjectNameUrdu} 
                onChange={e => setNewSubjectNameUrdu(e.target.value)}
                placeholder="اردو نام"
                className="border p-2 rounded flex-1 min-w-[150px]"
              />
              <input 
                type="text" 
                value={newSubjectNameMarathi} 
                onChange={e => setNewSubjectNameMarathi(e.target.value)}
                placeholder="मराठी नाव"
                className="border p-2 rounded flex-1 min-w-[150px]"
              />
              <input 
                type="text" 
                value={newSubjectName} 
                onChange={e => setNewSubjectName(e.target.value)}
                placeholder="English Name"
                className="border p-2 rounded flex-1 text-left min-w-[150px]"
                dir="ltr"
              />
              <button onClick={handleAddSubject} className={`${editingSubject ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'} text-white px-4 py-2 rounded flex items-center gap-2 font-bold transition`}>
                {editingSubject ? <Save size={18} /> : <Plus size={18} />} 
                {editingSubject ? 'اپ ڈیٹ کریں' : 'شامل کریں'}
              </button>
              {editingSubject && (
                <button onClick={handleCancelEdit} className="bg-gray-500 text-white px-4 py-2 rounded font-bold hover:bg-gray-600 transition">
                  منسوخ کریں
                </button>
              )}
            </div>
          </div>
          <ul className="border rounded divide-y bg-white">
            {subjects.map(sub => (
              <li key={sub.id} className="p-3 flex justify-between items-center hover:bg-gray-50">
                <div className="flex gap-4 items-center">
                  <div className="text-right">
                    <span className="font-bold text-lg block">{sub.nameUrdu}</span>
                    <span className="text-sm text-gray-500 font-bold">{sub.nameMarathi}</span>
                  </div>
                  <div className="h-8 w-px bg-gray-200"></div>
                  <span className="text-sm text-gray-400 font-sans">{sub.name}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEditSubject(sub)} className="text-blue-600 hover:bg-blue-50 p-2 rounded">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => handleDeleteSubject(sub.id)} className="text-red-600 hover:bg-red-50 p-2 rounded">
                    <Trash2 size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'classes' && (
        <div>
          <div className="flex flex-col gap-4 mb-8 bg-gray-50 p-4 rounded border">
            <h3 className="font-bold border-b pb-2">نئی جماعت شامل کریں (Add New Class)</h3>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-bold text-gray-500 mb-1">Class Name (Urdu)</label>
                <input 
                  type="text" 
                  value={newClassName} 
                  onChange={e => setNewClassName(e.target.value)}
                  placeholder="جماعت کا نام (e.g. اول)"
                  className="w-full border p-2 rounded text-right"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-bold text-gray-500 mb-1">Color Theme</label>
                <div className="flex flex-wrap gap-2">
                  {CLASS_COLOR_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setNewClassColor(opt.value)}
                      className={`w-8 h-8 rounded-full border-2 ${opt.value} ${newClassColor === opt.value ? 'border-black ring-2 ring-gray-300' : 'border-transparent'}`}
                      title={opt.label}
                    />
                  ))}
                </div>
              </div>
              <button onClick={handleAddClass} className="bg-green-600 text-white px-6 py-2 rounded font-bold flex items-center gap-2 hover:bg-green-700 transition">
                <Plus size={18} /> شامل کریں
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {classes.map(cls => (
              <div key={cls.id} className={`p-4 border rounded-xl flex justify-between items-center text-white font-bold shadow-md ${cls.color || 'bg-gray-600'}`}>
                <span className="text-xl urdu-text">{cls.name}</span>
                <button onClick={() => handleDeleteClass(cls.id)} className="bg-black bg-opacity-20 hover:bg-opacity-40 p-1.5 rounded-full transition">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'school' && (
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded border border-blue-200">
             <h3 className="font-bold mb-4 flex items-center gap-2 text-blue-900">
                <School size={20} /> اسکول کی معلومات
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-bold text-gray-700">UDISE Code</label>
                   <input type="text" className="w-full p-2 border rounded" value={schoolSettings.udise} onChange={e => setSchoolSettings({...schoolSettings, udise: e.target.value})} dir="ltr"/>
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700 bg-yellow-100 px-1 rounded">تعلیمی سال</label>
                   <input type="text" className="w-full p-2 border border-yellow-400 bg-white rounded font-bold" value={schoolSettings.academicYear} onChange={e => setSchoolSettings({...schoolSettings, academicYear: e.target.value})} dir="ltr"/>
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700">اسکول کا نام (Urdu)</label>
                   <input type="text" className="w-full p-2 border rounded" value={schoolSettings.schoolNameUrdu} onChange={e => setSchoolSettings({...schoolSettings, schoolNameUrdu: e.target.value})}/>
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700">School Name (English)</label>
                   <input type="text" className="w-full p-2 border rounded" value={schoolSettings.schoolName} onChange={e => setSchoolSettings({...schoolSettings, schoolName: e.target.value})} dir="ltr"/>
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700">ہیڈ ماسٹر کا نام (Urdu)</label>
                   <input type="text" className="w-full p-2 border rounded" value={schoolSettings.headMasterNameUrdu} onChange={e => setSchoolSettings({...schoolSettings, headMasterNameUrdu: e.target.value})}/>
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700">Head Master Name (English)</label>
                   <input type="text" className="w-full p-2 border rounded" value={schoolSettings.headMasterName} onChange={e => setSchoolSettings({...schoolSettings, headMasterName: e.target.value})} dir="ltr"/>
                </div>
             </div>
             <div className="mt-6">
                <button onClick={handleSaveSchool} className="bg-blue-700 text-white px-6 py-2 rounded font-bold hover:bg-blue-800">
                  محفوظ کریں (Save Details)
                </button>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-green-50 p-4 rounded border border-green-200">
             <h3 className="font-bold mb-4 flex items-center gap-2 text-green-900">
                <Calendar size={20} /> ماہانہ اسکول جاری ایام (School Working Days)
             </h3>
             
             <div className="bg-white p-4 rounded border mb-6 flex gap-3 text-sm text-gray-600 italic">
                <Info className="text-blue-500 shrink-0" />
                <p>یہاں درج کیے گئے دن نئے طلباء کے لیے ڈیفالٹ کے طور پر استعمال ہوں گے۔ آپ انہیں تمام موجودہ طلباء پر بھی لاگو کر سکتے ہیں۔</p>
             </div>

             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {workingDays.map((att, idx) => (
                  <div key={idx} className="bg-white p-3 rounded border border-gray-200 shadow-sm flex flex-col items-center">
                    <span className="font-bold text-gray-700 mb-2">{att.monthUrdu} ({att.month})</span>
                    <input 
                      type="number" 
                      value={att.workingDays} 
                      onChange={e => handleWorkingDaysChange(idx, e.target.value)}
                      className="w-full p-2 border rounded text-center font-bold text-lg focus:ring-2 focus:ring-green-500 outline-none"
                    />
                  </div>
                ))}
             </div>

             <div className="mt-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t pt-6">
                <label className="flex items-center gap-3 cursor-pointer bg-white px-4 py-2 rounded border border-gray-200 hover:bg-gray-50 transition shadow-sm">
                   <input 
                     type="checkbox" 
                     checked={propagateAttendance} 
                     onChange={e => setPropagateAttendance(e.target.checked)}
                     className="w-5 h-5 accent-green-600"
                   />
                   <span className="font-bold text-gray-700">تمام موجودہ طلباء پر لاگو کریں؟ (Apply to all current students?)</span>
                </label>
                
                <button onClick={handleSaveWorkingDays} className="w-full md:w-auto bg-green-700 text-white px-8 py-3 rounded-lg font-bold hover:bg-green-800 shadow-lg flex items-center justify-center gap-2 transition active:scale-95">
                  <Save size={20} /> محفوظ کریں (Save Working Days)
                </button>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'database' && (
        <div className="space-y-6">
          <div className="bg-amber-50 p-6 rounded-lg border-2 border-amber-200 shadow-sm">
             <h3 className="font-bold mb-4 flex items-center gap-2 text-amber-900 text-xl">
                <Database size={24} /> مکمل ڈیٹا مینجمنٹ (Full Data Backup)
             </h3>
             
             <div className="bg-white p-4 rounded-lg border border-amber-300 mb-8 flex gap-4 text-sm text-gray-700 leading-relaxed shadow-inner">
                <div className="bg-amber-100 p-2 rounded-full h-fit mt-1 shrink-0">
                  <Info className="text-amber-600" size={20} />
                </div>
                <div>
                   <p className="font-bold text-amber-900 mb-1">اہم معلومات:</p>
                   <p>بیک اپ کے ذریعے آپ تمام طلباء، جماعتوں، مضامین اور اسکول کی ترتیبات کو ایک فائل میں محفوظ کر سکتے ہیں۔ یہ فائل دوسرے ڈیوائس پر ڈیٹا منتقل کرنے کے لیے بہترین ہے۔</p>
                   <p className="mt-2 text-red-700 font-bold">انتباہ: ڈیٹا بحال کرنے سے موجودہ تمام معلومات ختم ہو جائیں گی!</p>
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-4">
                   <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center gap-3 mb-4">
                         <div className="bg-blue-100 p-3 rounded-lg text-blue-600">
                            <Download size={28} />
                         </div>
                         <div>
                            <h4 className="font-bold text-gray-800">بیک اپ ڈاؤن لوڈ کریں</h4>
                            <p className="text-xs text-gray-500">Export all system data to JSON</p>
                         </div>
                      </div>
                      <button 
                        onClick={handleFullBackup}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg shadow transition flex items-center justify-center gap-2"
                      >
                         <Save size={18} /> بیک اپ فائل تیار کریں
                      </button>
                   </div>
                </div>

                <div className="flex flex-col gap-4">
                   <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
                      <div className="flex items-center gap-3 mb-4">
                         <div className="bg-red-100 p-3 rounded-lg text-red-600">
                            <Upload size={28} />
                         </div>
                         <div>
                            <h4 className="font-bold text-gray-800">ڈیٹا بحال (Restore)</h4>
                            <p className="text-xs text-gray-500">Overwrite current data from file</p>
                         </div>
                      </div>
                      <button 
                        onClick={() => fullRestoreInputRef.current?.click()}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg shadow transition flex items-center justify-center gap-2"
                      >
                         <AlertCircle size={18} /> بیک اپ فائل سے ڈیٹا لوڈ کریں
                      </button>
                      <input 
                        type="file" 
                        ref={fullRestoreInputRef} 
                        onChange={handleFullRestore} 
                        className="hidden" 
                        accept=".json" 
                      />
                   </div>
                </div>
             </div>

             <div className="mt-8 pt-8 border-t border-amber-200">
                <h4 className="font-bold text-amber-900 mb-4 flex items-center gap-2">
                   <UserPlus size={20} /> نمونہ ڈیٹا (Sample Data)
                </h4>
                <p className="text-sm text-amber-800 mb-4">
                   یہ بٹن ہر جماعت میں ایک فرضی طالب علم (Sample Student) شامل کر دے گا تاکہ آپ ایپ کے فیچرز کو چیک کر سکیں۔
                </p>
                <button 
                  onClick={handleSeedSampleData}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-6 rounded-lg shadow transition flex items-center gap-2 active:scale-95"
                >
                   <Plus size={18} /> تمام جماعتوں میں ایک نمونہ طالب علم شامل کریں
                </button>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'promote' && (
        <div className="space-y-6">
          <div className="bg-red-50 p-6 rounded-lg border border-red-200">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-red-900 text-xl border-b pb-2">
              <Calendar size={24} /> اگلا تعلیمی سال اور ترقی جماعت (Create Next Year & Promote Students)
            </h3>

            <div className="bg-white p-4 rounded-lg border border-red-300 mb-6 flex gap-4 text-sm text-gray-700 leading-relaxed shadow-inner">
              <div className="bg-red-100 p-2 rounded-full h-fit mt-1 shrink-0">
                <Info className="text-red-600" size={20} />
              </div>
              <div>
                <p className="font-bold text-red-900 mb-1">اہم معلومات (Important Info):</p>
                <p>یہ آپشن موجودہ تعلیمی سال کے طلباء کو اگلی جماعت میں منتقل کرنے کے لیے استعمال ہوتا ہے۔</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>موجودہ سال کے طلباء کا ڈیٹا اور ان کے حاصل کردہ مارکس مکمل طور پر پچھلے سال کی تاریخ میں محفوظ رہیں گے۔</li>
                  <li>منتخب کردہ جماعت کے مطابق اگلی جماعت میں نیا خالی ریکارڈ (مارکس، حاضری اور تبصرہ کے بغیر) تیار ہو جائے گا۔</li>
                  <li>فارغ التحصیل (Passed Out) کیے گئے طلباء کا ریکارڈ اگلے سال میں نہیں جائے گا، مگر وہ پچھلے تعلیمی سال کی تاریخ میں دستیاب رہیں گے۔</li>
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">تعلیمی سال کی ترتیب (Academic Year Setup)</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-600 mb-1">موجودہ تعلیمی سال (Current Academic Year)</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border bg-gray-100 rounded font-bold text-gray-600 cursor-not-allowed text-center" 
                      value={schoolSettings.academicYear} 
                      disabled 
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">نیا تعلیمی سال (Next Academic Year)</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border border-red-300 bg-white rounded font-bold text-red-800 text-center focus:ring-2 focus:ring-red-500 outline-none" 
                      value={nextAcademicYear} 
                      onChange={e => setNextAcademicYear(e.target.value)}
                      placeholder="e.g. 2026-2027" 
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">جماعت ترقی روٹ نقشہ (Class Promotion Mapping)</h4>
                {classes.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">کوئی جماعت دستیاب نہیں ہے۔ براہ کرم پہلے جماعتیں بنائیں۔</p>
                ) : (
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                    {classes.map((cls) => (
                      <div key={cls.id} className="flex items-center justify-between gap-2 p-2 bg-gray-50 rounded border border-gray-100">
                        <span className="font-bold text-gray-700 urdu-text text-lg">{cls.name}</span>
                        <span className="text-gray-400">➔</span>
                        <select
                          value={promotionMap[cls.name] || 'passed_out'}
                          onChange={e => setPromotionMap(prev => ({ ...prev, [cls.name]: e.target.value }))}
                          className="p-2 border rounded font-bold bg-white text-sm text-gray-700 outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <option value="passed_out">فارغ التحصیل (Passed Out)</option>
                          {classes.map(targetCls => (
                            <option key={targetCls.id} value={targetCls.name}>
                              {targetCls.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-red-200">
              <button 
                onClick={handlePromoteStudents}
                disabled={classes.length === 0}
                className="bg-red-700 hover:bg-red-800 disabled:bg-gray-400 text-white font-bold py-3 px-8 rounded-lg shadow-lg flex items-center gap-2 transition active:scale-95"
              >
                <UserPlus size={20} /> اگلا تعلیمی سال شروع کریں اور ترقی دیں (Start Next Year & Promote)
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'apps_script' && (
        <div className="space-y-6">
          <div className="bg-indigo-50 p-6 rounded-2xl border-2 border-indigo-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-indigo-600 text-white p-3 rounded-xl">
                <FileCode size={28} />
              </div>
              <div>
                <h3 className="font-bold text-indigo-950 text-xl urdu-text">گوگل شیٹس مکمل اسکرپٹ (Google Sheets Apps Script Integration)</h3>
                <p className="text-xs text-indigo-700 font-sans">Full 100% replica of SmartResult PWA with Result Cards, Antim Nikal & Nond Wahi</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-indigo-100 text-sm text-gray-700 space-y-3 mb-6 leading-relaxed">
              <p className="font-bold text-indigo-900">
                آپ اس مکمل اسکول مینجمنٹ اور پرگتی پستک سسٹم کو اپنی گوگل شیٹ (Google Sheet) میں بطور ویب ایپ مفت چلا سکتے ہیں۔
              </p>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li>تمام ترتیبات (School Details, Classes, Subjects, Working Days) شامل ہیں۔</li>
                <li>پرگتی پستک (Progress Report Card) کا اصل مہاراشٹر فارمیٹ موجود ہے۔</li>
                <li>حتمی نتیجہ (Antim Nikal Sheet) فرنٹ کور، انر ٹیبل اور اسٹیٹسٹکس بیک کور کے ساتھ مکمل ہے۔</li>
                <li>نوند وہی (Descriptive Remarks) اردو مشوروں (Suggestions) کی مکمل لائبریری کے ساتھ تیار ہے۔</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => setShowScriptModal(true)}
                className="bg-indigo-700 hover:bg-indigo-800 text-white font-bold py-3 px-8 rounded-xl shadow-lg flex items-center gap-2 transition active:scale-95"
              >
                <FileCode size={20} /> مکمل Apps Script کوڈ دیکھیں اور ڈاؤن لوڈ کریں
              </button>
            </div>
          </div>
        </div>
      )}

      {showScriptModal && (
        <GoogleAppsScriptModal onClose={() => setShowScriptModal(false)} />
      )}
    </div>
  );
};

export default AdminPanel;
