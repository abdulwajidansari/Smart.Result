
import React, { useState, useEffect } from 'react';
import { ClassEntity, SubjectEntity, ClassSubjectConfig, EvaluationFormative, EvaluationSummative } from '../types';
import { getSubjects, saveClass, SPECIAL_SUBJECT_IDS, getStudents, saveStudent } from '../services/storage';
import { X, Save, CheckCircle, Info, UserCircle } from 'lucide-react';

interface ClassSettingsModalProps {
  classEntity: ClassEntity;
  onClose: () => void;
  onSave: () => void;
}

const ClassSettingsModal: React.FC<ClassSettingsModalProps> = ({ classEntity, onClose, onSave }) => {
  const allSubjects = getSubjects();
  const [config, setConfig] = useState<ClassSubjectConfig[]>(() => {
    const rawConfigs = classEntity.subjectConfigs || [];
    return rawConfigs.map(c => ({
      ...c,
      term1: c.term1 || { 
        formativeMax: c.formativeMax || { dailyObs: '10', oral: '5', practical: '5', activity: '5', project: '5', test: '10', homework: '5', other: '5', total: '50' },
        summativeMax: c.summativeMax || { oral: '5', practical: '5', written: '40', total: '50' }
      },
      term2: c.term2 || { 
        formativeMax: c.formativeMax || { dailyObs: '10', oral: '5', practical: '5', activity: '5', project: '5', test: '10', homework: '5', other: '5', total: '50' },
        summativeMax: c.summativeMax || { oral: '5', practical: '5', written: '40', total: '50' }
      }
    }));
  });
  const [teacherDetails, setTeacherDetails] = useState({
    teacherName: classEntity.teacherName || '',
    teacherNameUrdu: classEntity.teacherNameUrdu || '',
    teacherQualification: classEntity.teacherQualification || '',
    teacherAppointmentDate: classEntity.teacherAppointmentDate || ''
  });
  const [loading, setLoading] = useState(false);

  const isSubjectSelected = (id: string) => config.some(c => c.subjectId === id);

  const toggleSubject = (sub: SubjectEntity) => {
    if (isSubjectSelected(sub.id)) {
      setConfig(prev => prev.filter(c => c.subjectId !== sub.id));
    } else {
      const isSpecial = SPECIAL_SUBJECT_IDS.includes(sub.id);
      const defaultFormative = { dailyObs: '10', oral: '5', practical: '5', activity: '5', project: '5', test: isSpecial ? '-' : '10', homework: '5', other: '5', total: '50' };
      const defaultSummative = { oral: isSpecial ? '-' : '5', practical: isSpecial ? '-' : '5', written: isSpecial ? '-' : '40', total: isSpecial ? '' : '50' };
      
      const newSubConfig: ClassSubjectConfig = {
        subjectId: sub.id,
        term1: {
          formativeMax: { ...defaultFormative },
          summativeMax: { ...defaultSummative }
        },
        term2: {
          formativeMax: { ...defaultFormative },
          summativeMax: { ...defaultSummative }
        }
      };
      setConfig(prev => [...prev, newSubConfig]);
    }
  };

  const handleMaxMarkChange = (subId: string, term: 'term1' | 'term2', section: 'formative' | 'summative', field: string, value: string) => {
    setConfig(prev => prev.map(c => {
      if (c.subjectId !== subId) return c;
      const updated = { ...c };
      const termKey = term;
      
      if (section === 'formative') {
        updated[termKey].formativeMax = { ...updated[termKey].formativeMax, [field]: value };
        // Recalculate total
        const f = updated[termKey].formativeMax;
        const total = (parseFloat(f.dailyObs)||0) + (parseFloat(f.oral)||0) + (parseFloat(f.practical)||0) + (parseFloat(f.activity)||0) + (parseFloat(f.project)||0) + (parseFloat(f.test)||0) + (parseFloat(f.homework)||0) + (parseFloat(f.other)||0);
        updated[termKey].formativeMax.total = total.toString();
      } else {
        updated[termKey].summativeMax = { ...updated[termKey].summativeMax, [field]: value };
        const s = updated[termKey].summativeMax;
        const total = (parseFloat(s.oral)||0) + (parseFloat(s.practical)||0) + (parseFloat(s.written)||0);
        updated[termKey].summativeMax.total = total > 0 ? total.toString() : '';
      }
      return updated;
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const updatedClass: ClassEntity = { 
      ...classEntity, 
      subjectConfigs: config,
      ...teacherDetails
    };
    saveClass(updatedClass);

    // Apply to existing students in this class if confirmed
    if (confirm("کیا آپ یہ تبدیلیاں اس جماعت کے موجودہ طلباء پر بھی لاگو کرنا چاہتے ہیں؟ (Apply to all students in this class?)")) {
      const students = getStudents().filter(s => s.class === classEntity.name);
      students.forEach(s => {
        // We need to rebuild their marks list based on new config
        const newMarks = config.map(c => {
           const existingMark = s.marks.find(m => m.id === c.subjectId);
           const sub = allSubjects.find(subObj => subObj.id === c.subjectId);
           if (existingMark) {
              return {
                 ...existingMark,
                 term1: { ...existingMark.term1, formativeMax: c.term1.formativeMax, summativeMax: c.term1.summativeMax },
                 term2: { ...existingMark.term2, formativeMax: c.term2.formativeMax, summativeMax: c.term2.summativeMax }
              };
           }
           // New subject added to class
           return {
              id: c.subjectId,
              name: sub?.name || 'Unknown',
              nameUrdu: sub?.nameUrdu || 'نامعلوم',
              term1: { 
                 formative: { dailyObs: '', oral: '', practical: '', activity: '', project: '', test: '', homework: '', other: '', total: '' },
                 formativeMax: c.term1.formativeMax,
                 summative: { oral: '', practical: '', written: '', total: '' },
                 summativeMax: c.term1.summativeMax,
                 grandTotal: '', grade: ''
              },
              term2: { 
                 formative: { dailyObs: '', oral: '', practical: '', activity: '', project: '', test: '', homework: '', other: '', total: '' },
                 formativeMax: c.term2.formativeMax,
                 summative: { oral: '', practical: '', written: '', total: '' },
                 summativeMax: c.term2.summativeMax,
                 grandTotal: '', grade: ''
              }
           };
        });
        saveStudent({ ...s, marks: newMarks }, false);
      });
    }

    setLoading(false);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border-t-8 border-indigo-600">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 shrink-0">
          <h2 className="text-xl font-bold flex items-center gap-2 text-indigo-800">
            جماعت کی ترتیب (Class Config: {classEntity.name})
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-red-100 text-gray-400 hover:text-red-600 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
           <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex gap-3 text-blue-800">
             <Info className="shrink-0" />
             <p className="text-sm">یہاں آپ اس جماعت کے مضامین منتخب کر سکتے ہیں اور ان کے کل نمبرات (Max Marks) کی ترتیب بدل سکتے ہیں۔</p>
           </div>

           <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-8">
                 {/* Class Teacher Details Section */}
                 <section className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-200">
                    <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-indigo-700">
                       <UserCircle size={20} /> کلاس ٹیچر کی تفصیلات (Class Teacher Details)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">کلاس ٹیچر کا نام (Urdu)</label>
                          <input 
                            type="text" 
                            value={teacherDetails.teacherNameUrdu}
                            onChange={e => setTeacherDetails({...teacherDetails, teacherNameUrdu: e.target.value})}
                            className="w-full p-2 border rounded text-right font-bold focus:ring-2 focus:ring-indigo-400 outline-none"
                            placeholder="ٹیچر کا نام یہاں لکھیں"
                          />
                       </div>
                       <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">Teacher Name (English)</label>
                          <input 
                            type="text" 
                            value={teacherDetails.teacherName}
                            onChange={e => setTeacherDetails({...teacherDetails, teacherName: e.target.value})}
                            className="w-full p-2 border rounded font-bold focus:ring-2 focus:ring-indigo-400 outline-none"
                            placeholder="Enter Teacher Name"
                            dir="ltr"
                          />
                       </div>
                       <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">Qualification</label>
                          <input 
                            type="text" 
                            value={teacherDetails.teacherQualification}
                            onChange={e => setTeacherDetails({...teacherDetails, teacherQualification: e.target.value})}
                            className="w-full p-2 border rounded font-bold focus:ring-2 focus:ring-indigo-400 outline-none"
                            placeholder="e.g. M.A. B.Ed"
                          />
                       </div>
                       <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">Appointment Date</label>
                          <input 
                            type="date" 
                            value={teacherDetails.teacherAppointmentDate}
                            onChange={e => setTeacherDetails({...teacherDetails, teacherAppointmentDate: e.target.value})}
                            className="w-full p-2 border rounded font-bold focus:ring-2 focus:ring-indigo-400 outline-none"
                          />
                       </div>
                    </div>
                 </section>

                 <section>
                    <h3 className="font-bold text-lg mb-4 border-b pb-2 text-gray-700">مضامین کا انتخاب (Subject Assignment)</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                       {allSubjects.map(sub => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleSubject(sub)}
                            className={`p-3 rounded-xl border-2 text-right transition-all flex items-center justify-between gap-2 ${isSubjectSelected(sub.id) ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-sm' : 'bg-white border-gray-100 text-gray-500 opacity-60'}`}
                          >
                             <div className="flex flex-col text-right">
                                <span className="font-bold">{sub.nameUrdu}</span>
                                <span className="text-[10px] opacity-70">{sub.nameMarathi}</span>
                             </div>
                             {isSubjectSelected(sub.id) && <CheckCircle size={18} className="text-indigo-600" />}
                          </button>
                       ))}
                    </div>
                 </section>

                 {config.length > 0 && (
                   <section>
                      <h3 className="font-bold text-lg mb-4 border-b pb-2 text-gray-700">کل نمبرات کی ترتیب (Max Marks Config)</h3>
                      <div className="space-y-6">
                         {config.map(c => {
                            const sub = allSubjects.find(s => s.id === c.subjectId);
                            const isSpecial = SPECIAL_SUBJECT_IDS.includes(c.subjectId);
                            return (
                               <div key={c.subjectId} className="border rounded-xl p-4 bg-white shadow-sm hover:border-indigo-300 transition-colors">
                                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                                     <div className="flex flex-col">
                                        <span className="font-bold text-lg text-indigo-700 leading-tight">{sub?.nameUrdu}</span>
                                        <span className="text-sm font-bold text-gray-500">{sub?.nameMarathi}</span>
                                     </div>
                                     <span className="text-xs text-gray-400 font-sans uppercase">ID: {c.subjectId}</span>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                                     {/* Term 1 Configuration */}
                                     <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                       <h4 className="font-bold text-indigo-600 mb-4 border-b pb-1 text-center">پہلی ششماہی (First Term)</h4>
                                       <div className="space-y-4">
                                         {/* Formative T1 */}
                                         <div className="bg-blue-50 p-3 rounded-lg">
                                             <div className="font-bold text-blue-800 mb-3 text-sm flex justify-between">
                                               <span>تشکیلی (Formative)</span>
                                               <span>Total: {c.term1.formativeMax.total}</span>
                                             </div>
                                             <div className="grid grid-cols-4 gap-2">
                                               {['dailyObs', 'oral', 'practical', 'activity', 'project', 'test', 'homework', 'other'].map(field => (
                                                   <div key={field}>
                                                     <label className="block text-[10px] text-gray-500 text-center mb-1">{field}</label>
                                                     <input 
                                                       type="text" 
                                                       value={(c.term1.formativeMax as any)[field]} 
                                                       onChange={e => handleMaxMarkChange(c.subjectId, 'term1', 'formative', field, e.target.value)}
                                                       className="w-full p-1 border rounded text-center text-xs font-bold"
                                                       disabled={isSpecial && field === 'test'}
                                                     />
                                                   </div>
                                               ))}
                                             </div>
                                         </div>

                                         {/* Summative T1 */}
                                         <div className={`bg-green-50 p-3 rounded-lg ${isSpecial ? 'opacity-30' : ''}`}>
                                             <div className="font-bold text-green-800 mb-3 text-sm flex justify-between">
                                               <span>تکمیلی (Summative)</span>
                                               <span>Total: {c.term1.summativeMax.total}</span>
                                             </div>
                                             <div className="grid grid-cols-3 gap-4">
                                               {['oral', 'practical', 'written'].map(field => (
                                                   <div key={field}>
                                                     <label className="block text-[10px] text-gray-500 text-center mb-1">{field}</label>
                                                     <input 
                                                       type="text" 
                                                       value={(c.term1.summativeMax as any)[field]} 
                                                       onChange={e => handleMaxMarkChange(c.subjectId, 'term1', 'summative', field, e.target.value)}
                                                       className="w-full p-1 border rounded text-center text-xs font-bold"
                                                       disabled={isSpecial}
                                                     />
                                                   </div>
                                               ))}
                                             </div>
                                         </div>
                                       </div>
                                     </div>

                                     {/* Term 2 Configuration */}
                                     <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                       <h4 className="font-bold text-amber-600 mb-4 border-b pb-1 text-center">دوسری ششماہی (Second Term)</h4>
                                       <div className="space-y-4">
                                         {/* Formative T2 */}
                                         <div className="bg-blue-50 p-3 rounded-lg">
                                             <div className="font-bold text-blue-800 mb-3 text-sm flex justify-between">
                                               <span>تشکیلی (Formative)</span>
                                               <span>Total: {c.term2.formativeMax.total}</span>
                                             </div>
                                             <div className="grid grid-cols-4 gap-2">
                                               {['dailyObs', 'oral', 'practical', 'activity', 'project', 'test', 'homework', 'other'].map(field => (
                                                   <div key={field}>
                                                     <label className="block text-[10px] text-gray-500 text-center mb-1">{field}</label>
                                                     <input 
                                                       type="text" 
                                                       value={(c.term2.formativeMax as any)[field]} 
                                                       onChange={e => handleMaxMarkChange(c.subjectId, 'term2', 'formative', field, e.target.value)}
                                                       className="w-full p-1 border rounded text-center text-xs font-bold"
                                                       disabled={isSpecial && field === 'test'}
                                                     />
                                                   </div>
                                               ))}
                                             </div>
                                         </div>

                                         {/* Summative T2 */}
                                         <div className={`bg-green-50 p-3 rounded-lg ${isSpecial ? 'opacity-30' : ''}`}>
                                             <div className="font-bold text-green-800 mb-3 text-sm flex justify-between">
                                               <span>تکمیلی (Summative)</span>
                                               <span>Total: {c.term2.summativeMax.total}</span>
                                             </div>
                                             <div className="grid grid-cols-3 gap-4">
                                               {['oral', 'practical', 'written'].map(field => (
                                                   <div key={field}>
                                                     <label className="block text-[10px] text-gray-500 text-center mb-1">{field}</label>
                                                     <input 
                                                       type="text" 
                                                       value={(c.term2.summativeMax as any)[field]} 
                                                       onChange={e => handleMaxMarkChange(c.subjectId, 'term2', 'summative', field, e.target.value)}
                                                       className="w-full p-1 border rounded text-center text-xs font-bold"
                                                       disabled={isSpecial}
                                                     />
                                                   </div>
                                               ))}
                                             </div>
                                         </div>
                                       </div>
                                     </div>
                                  </div>
                               </div>
                            );
                         })}
                      </div>
                   </section>
                 )}
              </div>

              <div className="mt-8 flex justify-end gap-3 sticky bottom-0 bg-white py-4 border-t">
                 <button 
                   type="button" 
                   onClick={onClose}
                   className="px-6 py-2 bg-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-300 transition"
                 >
                   منسوخ کریں
                 </button>
                 <button 
                   type="submit" 
                   disabled={loading}
                   className="px-10 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg flex items-center gap-2 transition disabled:opacity-50"
                 >
                   {loading ? 'انتظار کریں...' : <><Save size={18} /> محفوظ کریں (Save Config)</>}
                 </button>
              </div>
           </form>
        </div>
      </div>
    </div>
  );
};

export default ClassSettingsModal;
