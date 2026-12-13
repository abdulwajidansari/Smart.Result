import React, { useState, useEffect } from 'react';
import { Student, SubjectMark, TermMarks, DescriptiveEntry, Gender } from '../types';
import { saveStudent, SPECIAL_SUBJECT_IDS } from '../services/storage';
import { REMARKS_DB } from '../services/remarks';
import {
  computeProportionalFormative,
  generateRandomDescriptive,
  pickRandomRemark,
} from '../services/autoFill';
import { X, ChevronLeft, ChevronRight, Calculator, Edit, Check, Printer, Save, FileType, Archive, ArrowLeft, Shuffle, Sparkles } from 'lucide-react';

interface NondWahiProps {
  student: Student;
  onSave: () => void;
  onCancel: () => void;
  onPrint?: () => void; 
}

const NondWahi: React.FC<NondWahiProps> = ({ student, onSave, onCancel, onPrint }) => {
  const [formData, setFormData] = useState<Student>(student);
  const [activeTab, setActiveTab] = useState<'term1' | 'term2'>('term1');
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [autoFillFormative, setAutoFillFormative] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setFormData(student);
  }, [student]);

  const getCurrentTermMarks = (mark: SubjectMark) => activeTab === 'term1' ? mark.term1 : mark.term2;
  const getCurrentDescriptive = () => activeTab === 'term1' ? formData.descriptive.term1 : formData.descriptive.term2;

  // --- Helper to get options based on gender ---
  const getRemarkOptions = (fieldKey: keyof typeof REMARKS_DB) => {
    const genderKey = student.gender === Gender.BOY ? 'male' : 'female';
    return REMARKS_DB[fieldKey]?.[genderKey] || [];
  };

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const handleAutoFillRandomDescriptive = () => {
    const currentDesc = getCurrentDescriptive();
    const randomized = generateRandomDescriptive(formData.gender, currentDesc);
    setFormData(prev => ({
      ...prev,
      descriptive: {
        ...prev.descriptive,
        [activeTab]: randomized,
      },
    }));
    setNotice(
      `Auto-filled randomized Lafzi Indraj for ${activeTab === 'term1' ? 'Term 1' : 'Term 2'}. You can change any field below.`
    );
  };

  const handleRandomizeSingleDescriptive = (
    field: keyof DescriptiveEntry,
    dbKey: keyof typeof REMARKS_DB
  ) => {
    const currentValue = getCurrentDescriptive()[field];
    const nextVal = pickRandomRemark(dbKey, formData.gender, currentValue ? [currentValue] : []);
    handleDescriptiveChange(field, nextVal);
  };

  const renderDatalistField = (
    label: string, 
    field: keyof DescriptiveEntry, 
    dbKey: keyof typeof REMARKS_DB,
    placeholder: string
  ) => {
    const listId = `list-${field}-${activeTab}-${formData.gender}`;
    const options = getRemarkOptions(dbKey);
    const currentValue = getCurrentDescriptive()[field] || '';
    const isPresetOption = options.includes(currentValue);

    return (
      <div className="flex flex-col gap-1.5 mb-3 bg-white/80 p-2.5 rounded-lg border border-yellow-200/80">
         <div className="flex items-center justify-between gap-2">
           <label className="font-bold text-sm text-gray-800">{label}:</label>
           <div className="flex items-center gap-1.5">
             <select
               aria-label={`Select ${label}`}
               value={isPresetOption ? currentValue : ''}
               onChange={e => {
                 if (e.target.value) handleDescriptiveChange(field, e.target.value);
               }}
               className="max-w-[170px] sm:max-w-[220px] rounded-md border border-yellow-300 bg-yellow-50/70 px-2 py-1 text-xs font-medium text-gray-700 outline-none focus:border-yellow-500"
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
               onClick={() => handleRandomizeSingleDescriptive(field, dbKey)}
               title="Randomize this field"
               aria-label={`Randomize ${label}`}
               className="inline-flex items-center gap-1 rounded-md border border-yellow-300 bg-white px-2 py-1 text-xs font-semibold text-yellow-800 hover:bg-yellow-100 transition-colors whitespace-nowrap shrink-0"
             >
               <Shuffle size={13} />
             </button>
           </div>
         </div>
         <div className="relative">
            <input 
              list={listId}
              type="text" 
              value={currentValue} 
              onChange={e => handleDescriptiveChange(field, e.target.value)} 
              className="w-full p-2.5 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-yellow-500 outline-none text-sm" 
              placeholder={placeholder} 
            />
            <datalist id={listId}>
               {options.map((opt, idx) => (
                 <option key={idx} value={opt} />
               ))}
            </datalist>
         </div>
      </div>
    );
  };

  // --- Calculation Helpers ---

  const calculateGrade = (total: number): string => {
    if (total >= 91) return 'A-1';
    if (total >= 81) return 'A-2';
    if (total >= 71) return 'B-1';
    if (total >= 61) return 'B-2';
    if (total >= 51) return 'C-1';
    if (total >= 41) return 'C-2';
    if (total >= 33) return 'D';
    if (total >= 21) return 'E-1';
    return 'E-2';
  };

  const updateCalculations = (term: TermMarks): TermMarks => {
    const sum = (obj: any) => Object.values(obj).reduce((acc: number, val: any) => acc + (parseFloat(val) || 0), 0);
    
    // 1. Calculate Obtained Totals
    const fObs = term.formative;
    const totalFormativeObs = (parseFloat(fObs.dailyObs)||0) + (parseFloat(fObs.oral)||0) + (parseFloat(fObs.practical)||0) + 
                           (parseFloat(fObs.activity)||0) + (parseFloat(fObs.project)||0) + (parseFloat(fObs.test)||0) + 
                           (parseFloat(fObs.homework)||0) + (parseFloat(fObs.other)||0);
    
    const sObs = term.summative;
    const totalSummativeObs = (parseFloat(sObs.oral)||0) + (parseFloat(sObs.practical)||0) + (parseFloat(sObs.written)||0);

    const grandTotalObs = totalFormativeObs + totalSummativeObs;

    // 2. Calculate Max Totals (Upper Line)
    const fMax = term.formativeMax;
    const totalFormativeMax = (parseFloat(fMax.dailyObs)||0) + (parseFloat(fMax.oral)||0) + (parseFloat(fMax.practical)||0) + 
                           (parseFloat(fMax.activity)||0) + (parseFloat(fMax.project)||0) + (parseFloat(fMax.test)||0) + 
                           (parseFloat(fMax.homework)||0) + (parseFloat(fMax.other)||0);
    
    const sMax = term.summativeMax;
    const totalSummativeMax = (parseFloat(sMax.oral)||0) + (parseFloat(sMax.practical)||0) + (parseFloat(sMax.written)||0);
    
    return {
      ...term,
      formative: { ...term.formative, total: totalFormativeObs > 0 ? totalFormativeObs.toString() : '' },
      summative: { ...term.summative, total: totalSummativeObs > 0 ? totalSummativeObs.toString() : '' },
      
      formativeMax: { ...term.formativeMax, total: totalFormativeMax > 0 ? totalFormativeMax.toString() : '' },
      summativeMax: { ...term.summativeMax, total: totalSummativeMax > 0 ? totalSummativeMax.toString() : '' },

      grandTotal: grandTotalObs > 0 ? grandTotalObs.toString() : '',
      grade: grandTotalObs > 0 ? calculateGrade(grandTotalObs) : ''
    };
  };

  // --- Handlers ---

  const handleMarkChange = (subjectId: string, section: 'formative' | 'summative', field: string, value: string, isMax: boolean) => {
    setFormData(prev => {
      const newMarks = prev.marks.map(m => {
        if (m.id !== subjectId) return m;

        const isSpecial = SPECIAL_SUBJECT_IDS.includes(m.id);
        // Clone current term structure
        let currentTerm = activeTab === 'term1' ? { ...m.term1 } : { ...m.term2 };
        
        // Determine which object to update
        if (section === 'formative') {
           if(isMax) {
               currentTerm.formativeMax = { ...currentTerm.formativeMax, [field]: value };
           } else {
               currentTerm.formative = { ...currentTerm.formative, [field]: value };
           }
        } else {
           if(isMax) {
               currentTerm.summativeMax = { ...currentTerm.summativeMax, [field]: value };
           } else {
               currentTerm.summative = { ...currentTerm.summative, [field]: value };
               if (autoFillFormative && !isSpecial) {
                 const autoFormative = computeProportionalFormative(currentTerm, false);
                 if (autoFormative) {
                   currentTerm = { ...currentTerm, formative: autoFormative };
                 }
               }
           }
        }

        // Recalculate - IF value is numeric. If it is 'Ab', we don't recalculate sums based on it (treated as 0 in updateCalculations)
        const updatedTerm = updateCalculations(currentTerm);
        
        // If user manually typed 'Ab', override calculation for that specific field
        if(value === 'Ab' || value === 'ab') {
             if (section === 'formative' && !isMax) updatedTerm.formative[field as keyof typeof updatedTerm.formative] = value;
             if (section === 'summative' && !isMax) updatedTerm.summative[field as keyof typeof updatedTerm.summative] = value;
             updatedTerm.grade = 'Ab';
        }

        return {
          ...m,
          [activeTab]: updatedTerm
        };
      });

      return { ...prev, marks: newMarks };
    });
  };

  const handleAutoFillAllFormative = (singleSubjectId?: string) => {
    let filled = 0;
    setFormData(prev => {
      const nextMarks = prev.marks.map(m => {
        if (singleSubjectId && m.id !== singleSubjectId) return m;
        const isSpecial = SPECIAL_SUBJECT_IDS.includes(m.id);
        if (isSpecial) return m;

        const currentTerm = activeTab === 'term1' ? m.term1 : m.term2;
        const autoFormative = computeProportionalFormative(currentTerm, false);
        if (!autoFormative) return m;

        filled += 1;
        const updatedTerm = updateCalculations({
          ...currentTerm,
          formative: autoFormative,
        });

        return { ...m, [activeTab]: updatedTerm };
      });
      return { ...prev, marks: nextMarks };
    });

    if (filled > 0) {
      setNotice(
        `Auto-filled Formative marks for ${filled} subject${filled === 1 ? '' : 's'} on Summative weightage. You can edit any mark directly.`
      );
    } else {
      setNotice('Enter Summative marks first to auto-fill Formative marks on the same ratio.');
    }
  };

  const handleDescriptiveChange = (field: keyof DescriptiveEntry, value: string) => {
    setFormData(prev => ({
      ...prev,
      descriptive: {
        ...prev.descriptive,
        [activeTab]: {
          ...prev.descriptive[activeTab],
          [field]: value
        }
      }
    }));
  };

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    saveStudent(formData, false);
    onSave();
  };

  // --- Modal Navigation ---
  const handleNextSubject = () => {
    if (!editingSubjectId) return;
    const currentIndex = formData.marks.findIndex(m => m.id === editingSubjectId);
    if (currentIndex < formData.marks.length - 1) {
      setEditingSubjectId(formData.marks[currentIndex + 1].id);
    }
  };

  const handlePrevSubject = () => {
    if (!editingSubjectId) return;
    const currentIndex = formData.marks.findIndex(m => m.id === editingSubjectId);
    if (currentIndex > 0) {
      setEditingSubjectId(formData.marks[currentIndex - 1].id);
    }
  };

  // --- Render Modal for Mobile/Focused Entry ---
  const renderEntryModal = () => {
    if (!editingSubjectId) return null;
    const mark = formData.marks.find(m => m.id === editingSubjectId);
    if (!mark) return null;
    
    const term = getCurrentTermMarks(mark);
    const isSpecial = SPECIAL_SUBJECT_IDS.includes(mark.id);

    return (
      <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-2 backdrop-blur-sm">
        <div className="bg-white w-full max-w-lg h-[90vh] flex flex-col rounded-xl shadow-2xl overflow-hidden">
          
          {/* Modal Header */}
          <div className="bg-yellow-600 p-4 flex justify-between items-center text-white shrink-0">
             <button onClick={handlePrevSubject} disabled={formData.marks.findIndex(m => m.id === editingSubjectId) === 0} className="disabled:opacity-30"><ChevronRight size={28} /></button>
             <div className="text-center">
               <h3 className="font-bold text-xl">{mark.nameUrdu}</h3>
               <span className="text-xs opacity-80">{mark.name}</span>
             </div>
             <button onClick={handleNextSubject} disabled={formData.marks.findIndex(m => m.id === editingSubjectId) === formData.marks.length - 1} className="disabled:opacity-30"><ChevronLeft size={28} /></button>
          </div>
          
          {/* Modal Body (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
             
             {/* Total Score Card */}
             <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 flex justify-between items-center">
                <div className="text-center">
                  <div className="text-xs text-gray-500">Formative</div>
                  <div className="font-bold text-blue-800">{term.formative.total} / {term.formativeMax.total}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500">Summative</div>
                  <div className="font-bold text-green-800">{term.summative.total} / {term.summativeMax.total}</div>
                </div>
                <div className="text-center bg-white p-2 rounded shadow-sm">
                  <div className="text-xs text-gray-500">Grade</div>
                  <div className="font-bold text-xl text-red-600">{term.grade || '-'}</div>
                </div>
             </div>

             {/* Formative Section */}
             <div>
               <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 mb-3 bg-blue-50 p-2 rounded">
                 <h4 className="font-bold text-blue-800">
                   (A) Formative - آکارک (Max: {term.formativeMax.total})
                 </h4>
                 {!isSpecial && (
                   <button
                     type="button"
                     onClick={() => handleAutoFillAllFormative(mark.id)}
                     className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-800 transition-colors font-sans"
                   >
                     <Sparkles size={13} /> Fill from Summative
                   </button>
                 )}
               </div>
               <div className="space-y-3">
                  {[
                    { key: 'dailyObs', label: 'دینک निरिक्षण' },
                    { key: 'oral', label: 'तोंडी काम' },
                    { key: 'practical', label: 'प्रात्य/प्रयोग' },
                    { key: 'activity', label: 'उपक्रम / कृती' },
                    { key: 'project', label: 'प्रकल्प' },
                    { key: 'test', label: 'चाचणी' },
                    { key: 'homework', label: 'स्वाध्याय' },
                    { key: 'other', label: 'إتّر' },
                  ].map((field) => (
                    <div key={field.key} className="grid grid-cols-[1fr_80px_80px] gap-2 items-center">
                       <label className="text-sm font-bold text-gray-700">{field.label}</label>
                       
                       <div className="flex flex-col">
                         <span className="text-[10px] text-gray-400 text-center">Max</span>
                         <input 
                           type="text" 
                           inputMode="decimal"
                           tabIndex={-1}
                           value={(term.formativeMax as any)[field.key]}
                           onChange={e => handleMarkChange(mark.id, 'formative', field.key, e.target.value, true)}
                           className="w-full p-2 border rounded text-center font-bold outline-none focus:ring-2 focus:ring-blue-400 bg-white border-blue-300"
                         />
                       </div>

                       <div className="flex flex-col">
                         <span className="text-[10px] text-gray-400 text-center">Obt</span>
                         <input 
                           type="text" inputMode="decimal"
                           disabled={isSpecial && field.key === 'test'}
                           value={(term.formative as any)[field.key]}
                           onChange={e => handleMarkChange(mark.id, 'formative', field.key, e.target.value, false)}
                           className={`w-full p-2 border-2 border-blue-200 rounded text-center font-bold text-lg text-blue-900 focus:border-blue-500 focus:bg-blue-50 outline-none ${isSpecial && field.key === 'test' ? 'bg-gray-200' : ''}`}
                         />
                       </div>
                    </div>
                  ))}
               </div>
             </div>

             {/* Summative Section */}
             <div className={isSpecial ? 'opacity-50 grayscale pointer-events-none' : ''}>
               <h4 className="font-bold text-green-800 border-b pb-2 mb-3 bg-green-50 p-2 rounded">
                 (B) Summative - سنکلیت (Max: {term.summativeMax.total})
               </h4>
               <div className="space-y-3">
                  {[
                    { key: 'oral', label: 'तोंडी' },
                    { key: 'practical', label: 'प्रात्य' },
                    { key: 'written', label: 'लेखी' },
                  ].map((field) => (
                    <div key={field.key} className="grid grid-cols-[1fr_80px_80px] gap-2 items-center">
                       <label className="text-sm font-bold text-gray-700">{field.label}</label>
                       
                       <div className="flex flex-col">
                         <span className="text-[10px] text-gray-400 text-center">Max</span>
                         <input 
                           type="text"
                           inputMode="decimal"
                           tabIndex={-1}
                           value={(term.summativeMax as any)[field.key]}
                           onChange={e => handleMarkChange(mark.id, 'summative', field.key, e.target.value, true)}
                           className="w-full p-2 border rounded text-center font-bold outline-none focus:ring-2 focus:ring-green-400 bg-white border-green-300"
                         />
                       </div>

                       <div className="flex flex-col">
                         <span className="text-[10px] text-gray-400 text-center">Obt</span>
                         <input 
                           type="text" inputMode="decimal"
                           value={(term.summative as any)[field.key]}
                           onChange={e => handleMarkChange(mark.id, 'summative', field.key, e.target.value, false)}
                           className="w-full p-2 border-2 border-green-200 rounded text-center font-bold text-lg text-green-900 focus:border-green-500 focus:bg-green-50 outline-none"
                         />
                       </div>
                    </div>
                  ))}
               </div>
               {isSpecial && <div className="text-center text-xs text-red-500 mt-2 font-bold">No Summative for this subject</div>}
             </div>

          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-gray-100 border-t flex justify-between items-center shrink-0">
             <button onClick={() => setEditingSubjectId(null)} className="bg-gray-500 text-white px-6 py-2.5 rounded-full font-bold shadow-md flex items-center gap-2 hover:bg-gray-600 transition-colors">
               <ArrowLeft size={20} /> واپس (Back)
             </button>
             <button onClick={() => setEditingSubjectId(null)} className="bg-gray-800 text-white px-8 py-3 rounded-full font-bold shadow-lg flex items-center gap-2 hover:bg-black transition-colors">
               <Check size={20} /> مکمل (Done)
             </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white shadow-xl rounded-lg w-full max-w-[98%] mx-auto border-t-8 border-yellow-600 my-4 pb-20 md:pb-0">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center p-4 md:p-6 border-b bg-gray-50 rounded-t gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-yellow-800 flex items-center gap-2">
            <Edit className="hidden md:block"/> اندراج نوند وہی
          </h2>
          <div className="flex flex-wrap gap-2 md:gap-4 mt-2 text-sm md:text-lg">
             <span className="font-bold text-gray-800 bg-yellow-200 px-2 rounded">{formData.name}</span>
             <span className="text-gray-600">Roll: {formData.rollNo}</span>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
           <button 
             type="button"
             onClick={() => setActiveTab('term1')}
             className={`flex-1 md:flex-none px-4 md:px-6 py-2 rounded-lg font-bold border-2 transition ${activeTab === 'term1' ? 'bg-yellow-600 text-white border-yellow-700 shadow-inner' : 'bg-white text-gray-600 border-gray-300'}`}
           >
             Term 1
           </button>
           <button 
             type="button"
             onClick={() => setActiveTab('term2')}
             className={`flex-1 md:flex-none px-4 md:px-6 py-2 rounded-lg font-bold border-2 transition ${activeTab === 'term2' ? 'bg-yellow-600 text-white border-yellow-700 shadow-inner' : 'bg-white text-gray-600 border-gray-300'}`}
           >
             Term 2
           </button>
        </div>
      </div>

      <form className="p-4 md:p-6">
        {notice && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex items-center justify-between gap-3 text-sm font-medium text-emerald-900 font-sans"
          >
            <span className="flex items-center gap-2">
              <Check size={16} className="text-emerald-700 shrink-0" />
              {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-700 hover:text-emerald-950 p-1"
              aria-label="Dismiss notice"
            >
              <X size={15} />
            </button>
          </div>
        )}
        
        {/* Descriptive Section */}
        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 mb-6 shadow-sm">
           <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-yellow-300 pb-3">
             <div>
               <h3 className="font-bold text-yellow-900 text-lg">غیر تعلیمی سرگرمیاں و ذاتی خصوصیات (لفظی اندراج)</h3>
               <p className="text-xs text-yellow-800 font-sans mt-0.5">
                 Auto-fill randomly from gender-matched dropdown remarks, then edit or pick another option anytime.
               </p>
             </div>
             <button
               type="button"
               onClick={handleAutoFillRandomDescriptive}
               className="inline-flex items-center gap-2 rounded-lg bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 font-sans whitespace-nowrap shrink-0"
             >
               <Shuffle size={15} />
               <span>Auto Random Fill</span>
               <span className="urdu-text font-normal">(خودکار لفظی اندراج)</span>
             </button>
           </div>
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1">
                 {renderDatalistField("فن (Art/Kala)", "art", "art", "لکھیں یا منتخب کریں...")}
                 {renderDatalistField("عملی تجربہ (Work Exp)", "workExp", "workExp", "لکھیں یا منتخب کریں...")}
                 {renderDatalistField("جسمانیات (Health)", "health", "health", "لکھیں یا منتخب کریں...")}
              </div>
              <div className="space-y-1">
                 {renderDatalistField("قابل ذکر ترقی", "specialProgress", "specialProgress", "لکھیں یا منتخب کریں...")}
                 {renderDatalistField("پسند / مشغلہ", "interest", "interest", "لکھیں یا منتخب کریں...")}
                 {renderDatalistField("ضروری اصلاح", "improvement", "improvement", "لکھیں یا منتخب کریں...")}
                 {renderDatalistField("شخصیت کی خوبیاں", "personality", "personality", "لکھیں یا منتخب کریں...")}
              </div>
           </div>
        </div>

        {/* Auto-Fill Formative from Summative Controls */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 font-sans" dir="ltr">
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-950 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoFillFormative}
              onChange={e => setAutoFillFormative(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-700"
            />
            <span>Auto-fill Formative marks on Summative weightage (editable)</span>
          </label>
          <button
            type="button"
            onClick={() => handleAutoFillAllFormative()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles size={14} /> Fill Formative from Summative (All Subjects)
          </button>
        </div>

        {/* --- MOBILE CARD VIEW (Visible on small screens) --- */}
        <div className="md:hidden space-y-3 mb-6">
           <div className="text-gray-500 text-sm text-center mb-2">مضمون پر کلک کر کے نمبرات درج کریں (Tap subject to enter marks)</div>
           {formData.marks.map(mark => {
              const term = getCurrentTermMarks(mark);
              return (
                <div 
                  key={mark.id} 
                  onClick={() => setEditingSubjectId(mark.id)}
                  className="bg-white border rounded-lg p-4 shadow-sm active:scale-95 transition cursor-pointer flex justify-between items-center border-l-4 border-l-blue-600"
                >
                  <div>
                    <h4 className="font-bold text-lg text-gray-800">{mark.nameUrdu}</h4>
                    <span className="text-xs text-gray-500">{mark.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-center">
                     <div>
                       <div className="text-[10px] text-gray-400">Total</div>
                       <div className="font-bold text-gray-700">{term.grandTotal || '-'}</div>
                     </div>
                     <div>
                       <div className="text-[10px] text-gray-400">Grade</div>
                       <div className={`font-bold text-lg px-2 rounded ${term.grade ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                         {term.grade || '-'}
                       </div>
                     </div>
                     <ChevronLeft className="text-gray-300" />
                  </div>
                </div>
              );
           })}
        </div>

        {/* --- DESKTOP TABLE VIEW (Hidden on Mobile) --- */}
        <div className="hidden md:block overflow-x-auto border border-gray-300 rounded mb-6">
          <table className="w-full text-center text-sm border-collapse">
            <thead>
              <tr className="bg-gray-200 text-gray-800 text-xs">
                <th className="border p-2 min-w-[50px] bg-gray-300">Edit</th>
                <th className="border p-2 min-w-[120px] bg-gray-300">विषय<br/>(Subject)</th>
                <th colSpan={9} className="border p-1 bg-blue-100">(अ) आकारिक मूल्यमापन Formative Evaluation</th>
                <th colSpan={4} className="border p-1 bg-green-100">(ब) संकलित मूल्यमापन Summative Evaluation</th>
                <th colSpan={2} className="border p-1 bg-yellow-100">(अ+ब) ایکुण</th>
              </tr>
              <tr className="text-[10px] font-bold">
                <th className="border p-1 bg-gray-300"></th>
                <th className="border p-1 bg-gray-300"></th>
                {/* Formative Cols */}
                <th className="border p-1 bg-blue-50 w-12">दैनिक<br/>निरिक्षण</th>
                <th className="border p-1 bg-blue-50 w-12">तोंडी<br/>काम</th>
                <th className="border p-1 bg-blue-50 w-12">प्रात्य/<br/>प्रयोग</th>
                <th className="border p-1 bg-blue-50 w-12">उपक्रम<br/> / कृती</th>
                <th className="border p-1 bg-blue-50 w-12">प्रकल्प</th>
                <th className="border p-1 bg-blue-50 w-12">चाचणी</th>
                <th className="border p-1 bg-blue-50 w-12">स्वाध्याय<br/>वर्ग काम</th>
                <th className="border p-1 bg-blue-50 w-12">إتّر</th>
                <th className="border p-1 bg-blue-200 w-12 font-bold text-blue-900">एकुण</th>
                {/* Summative Cols */}
                <th className="border p-1 bg-green-50 w-12">तोंडी<br/>(Zabani)</th>
                <th className="border p-1 bg-green-50 w-12">प्रात्य<br/>(Amali)</th>
                <th className="border p-1 bg-green-50 w-12">लेखी<br/>(Tehriri)</th>
                <th className="border p-1 bg-green-200 w-12 font-bold text-green-900">एकुण</th>
                {/* Total Cols */}
                <th className="border p-1 bg-yellow-50 w-14 font-bold">एकुण</th>
                <th className="border p-1 bg-yellow-50 w-10 font-bold">श्रेणी</th>
              </tr>
            </thead>
            <tbody>
              {formData.marks.map((mark) => {
                 const term = getCurrentTermMarks(mark);
                 const isSpecial = SPECIAL_SUBJECT_IDS.includes(mark.id);

                 return (
                  <React.Fragment key={mark.id}>
                    {/* Upper Row: MAX */}
                    <tr className="bg-gray-50 text-gray-400 text-[10px]">
                       <td rowSpan={2} className="border p-1 bg-white cursor-pointer hover:bg-gray-100" onClick={() => setEditingSubjectId(mark.id)}>
                          <Edit className="mx-auto text-blue-600" size={18} />
                       </td>
                       <td rowSpan={2} className="border p-2 text-right font-bold text-black text-sm border-t-2 border-gray-400 bg-white cursor-pointer hover:bg-blue-50" onClick={() => setEditingSubjectId(mark.id)}>
                         <div className="font-['Noto_Nastaliq_Urdu']">{mark.nameUrdu}</div>
                         <div className="text-[9px] text-gray-400">{mark.name}</div>
                       </td>
                       {['dailyObs', 'oral', 'practical', 'activity', 'project', 'test', 'homework', 'other'].map((field) => (
                          <td key={`max-${field}`} className="border p-0 border-b-0">
                             <input 
                               type="text"
                               inputMode="decimal"
                               tabIndex={-1}
                               className="w-full h-full text-center p-1 font-bold outline-none text-[10px] bg-white focus:bg-blue-50"
                               value={(term.formativeMax as any)[field]}
                               onChange={(e) => handleMarkChange(mark.id, 'formative', field, e.target.value, true)}
                             />
                          </td>
                       ))}
                       <td className="border p-1 font-bold bg-blue-50 text-blue-900 border-b-0">{term.formativeMax.total}</td>
                       {['oral', 'practical', 'written'].map((field) => (
                          <td key={`max-sum-${field}`} className="border p-0 border-b-0">
                             <input 
                               type="text"
                               inputMode="decimal"
                               tabIndex={-1}
                               className="w-full h-full text-center p-1 font-bold outline-none text-[10px] bg-white focus:bg-green-50"
                               value={(term.summativeMax as any)[field]}
                               onChange={(e) => handleMarkChange(mark.id, 'summative', field, e.target.value, true)}
                             />
                          </td>
                       ))}
                       <td className={`border p-1 font-bold border-b-0 ${isSpecial ? 'bg-gray-200 text-gray-400' : 'bg-green-50 text-green-900'}`}>{term.summativeMax.total}</td>
                       <td className="border p-1 bg-yellow-50 border-b-0"></td>
                       <td className="border p-1 bg-yellow-50 border-b-0"></td>
                    </tr>
                    {/* Lower Row: OBTAINED */}
                    <tr className="bg-white border-b-2 border-gray-400">
                       {['dailyObs', 'oral', 'practical', 'activity', 'project', 'test', 'homework', 'other'].map((field) => (
                          <td key={`obs-${field}`} className="border p-0">
                            <input 
                              type="text" inputMode="decimal"
                              className={`w-full h-full text-center p-1 font-bold outline-none text-xs ${(isSpecial && field === 'test') ? 'bg-gray-200 cursor-not-allowed' : 'focus:bg-blue-100'}`}
                              disabled={isSpecial && field === 'test'}
                              value={(term.formative as any)[field]}
                              onChange={(e) => handleMarkChange(mark.id, 'formative', field, e.target.value, false)}
                            />
                          </td>
                       ))}
                       <td className="border p-1 font-bold bg-blue-100 text-blue-800">{term.formative.total}</td>
                       {['oral', 'practical', 'written'].map((field) => (
                          <td key={`obs-sum-${field}`} className="border p-0">
                            <input 
                              type="text" inputMode="decimal"
                              className={`w-full h-full text-center p-1 font-bold outline-none text-xs ${isSpecial ? 'bg-gray-200 cursor-not-allowed' : 'focus:bg-green-100'}`}
                              disabled={isSpecial}
                              value={(term.summative as any)[field]}
                              onChange={(e) => handleMarkChange(mark.id, 'summative', field, e.target.value, false)}
                            />
                          </td>
                       ))}
                       <td className={`border p-1 font-bold ${isSpecial ? 'bg-gray-200 text-gray-500' : 'bg-green-100 text-green-800'}`}>{term.summative.total}</td>
                       <td className="border p-1 font-bold bg-yellow-100 text-sm">{term.grandTotal}</td>
                       <td className="border p-1 font-bold bg-yellow-100 text-red-700 text-sm">{term.grade}</td>
                    </tr>
                  </React.Fragment>
                 );
              })}
            </tbody>
          </table>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col md:flex-row gap-4 mt-8 pt-4 border-t sticky bottom-0 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.1)] p-4 items-center z-40">
           <button 
             type="button" 
             onClick={handleSave} 
             className="w-full md:flex-1 bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 shadow flex justify-center items-center gap-2"
           >
             <Save size={20} /> <span className="urdu-text">محفوظ کریں</span> (Save)
           </button>

           {onPrint && (
             <button 
                type="button" 
                onClick={onPrint} 
                className="w-full md:w-48 bg-purple-600 text-white p-3 rounded-lg font-bold hover:bg-purple-700 shadow flex justify-center items-center gap-2"
             >
                <Archive size={20} /> <span className="urdu-text">ڈاؤن لوڈ ZIP</span>
             </button>
           )}
           
           <button 
             type="button" 
             onClick={onCancel} 
             className="w-full md:w-32 bg-gray-500 text-white p-3 rounded-lg font-bold hover:bg-gray-600 shadow"
           >
             <span className="urdu-text">واپس</span> (Back)
           </button>
        </div>

      </form>
      
      {/* Entry Modal */}
      {renderEntryModal()}

    </div>
  );
};

export default NondWahi;