
import React, { useState } from 'react';
import { Student, Gender, DEFAULT_ATTENDANCE } from '../types';
import { saveStudent, getInitialMarks, getInitialDescriptive, getSchoolSettings, getInitialPhysical, getClasses, getGlobalWorkingDays } from '../services/storage';

interface StudentFormProps {
  existingStudent?: Student;
  onSave: () => void;
  onCancel: () => void;
}

const StudentForm: React.FC<StudentFormProps> = ({ existingStudent, onSave, onCancel }) => {
  const currentSettings = getSchoolSettings();
  const currentAcademicYear = currentSettings.academicYear || '2025-2026';
  const availableClasses = getClasses();

  const [formData, setFormData] = useState<Student>(existingStudent || {
    id: Date.now().toString(),
    academicYear: currentAcademicYear, 
    name: '',
    nameMarathi: '',
    fatherName: '',
    motherName: '',
    aadharNo: '',
    panId: '', 
    rollNo: '',
    grNo: '',
    dob: '',
    age: '',
    weight: '',
    height: '',
    physical1: getInitialPhysical(),
    physical2: getInitialPhysical(),
    medium: 'اردو',
    motherTongue: 'اردو',
    address: '',
    mobile: '',
    class: availableClasses[0]?.name || 'پنجم', 
    division: '',
    gender: Gender.BOY,
    attendance: getGlobalWorkingDays(),
    marks: getInitialMarks(),
    teacherName: '',
    headMasterName: '',
    issueDate: new Date().toISOString().split('T')[0],
    reopeningDate: '',
    descriptive: {
        term1: getInitialDescriptive(),
        term2: getInitialDescriptive()
    }
  });

  const handleChange = (field: keyof Student, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhysicalChange = (term: 1 | 2, field: 'age' | 'height' | 'weight', value: string) => {
    const key = term === 1 ? 'physical1' : 'physical2';
    setFormData(prev => ({
      ...prev,
      [key]: { ...prev[key]!, [field]: value }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingStudent) {
        formData.marks = getInitialMarks();
    }
    if (!formData.nameMarathi) {
        formData.nameMarathi = formData.name;
    }
    saveStudent(formData, false);
    onSave();
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 w-full max-w-4xl mx-auto border-t-8 border-red-800">
      <h2 className="text-2xl font-bold mb-6 text-red-800 border-b pb-2 flex justify-between items-center">
        <span className="urdu-text">{existingStudent ? 'پروفائل میں ترمیم' : 'نیا طالب علم'} <span className="text-sm font-sans">({existingStudent ? 'Edit Profile' : 'New Admission'})</span></span>
        <span className="text-sm bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full border border-yellow-300 font-sans">
          Year: {formData.academicYear}
        </span>
      </h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div className="col-span-full bg-gray-50 p-4 rounded border">
          <h3 className="font-bold mb-4 text-blue-800 border-b pb-2"><span className="urdu-text">ذاتی معلومات</span> (Personal Details)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">نام</span> (Name - Urdu)</label>
               <input required type="text" value={formData.name} onChange={e => handleChange('name', e.target.value)} className="w-full p-2 border rounded text-right urdu-text" placeholder="طالب علم کا نام" />
            </div>
            <div>
               <label className="block text-sm font-medium">نام (Name - Marathi)</label>
               <input required type="text" value={formData.nameMarathi} onChange={e => handleChange('nameMarathi', e.target.value)} className="w-full p-2 border rounded" placeholder="विद्यार्थ्याचे नाव (मराठी)" dir="ltr" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">والد کا نام</span> (Father's Name)</label>
               <input required type="text" value={formData.fatherName} onChange={e => handleChange('fatherName', e.target.value)} className="w-full p-2 border rounded text-right urdu-text" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">والدہ کا نام</span> (Mother's Name)</label>
               <input required type="text" value={formData.motherName} onChange={e => handleChange('motherName', e.target.value)} className="w-full p-2 border rounded text-right urdu-text" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">جنس</span> (Gender)</label>
               <select value={formData.gender} onChange={e => handleChange('gender', e.target.value)} className="w-full p-2 border rounded text-right bg-white urdu-text">
                 <option value={Gender.BOY}>لڑکا (Boy)</option>
                 <option value={Gender.GIRL}>لڑکی (Girl)</option>
               </select>
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">مادری زبان</span> (Mother Tongue)</label>
               <input type="text" value={formData.motherTongue} onChange={e => handleChange('motherTongue', e.target.value)} className="w-full p-2 border rounded text-right urdu-text" placeholder="اردو" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">تاریخ پیدائش</span> (Date of Birth)</label>
               <input type="date" value={formData.dob} onChange={e => handleChange('dob', e.target.value)} className="w-full p-2 border rounded text-right" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">موبائل نمبر</span> (Mobile)</label>
               <input type="text" value={formData.mobile} onChange={e => handleChange('mobile', e.target.value)} className="w-full p-2 border rounded text-right font-mono" placeholder="0000000000" />
            </div>
             <div className="md:col-span-3">
               <label className="block text-sm font-medium"><span className="urdu-text">پتہ</span> (Address)</label>
               <textarea rows={1} value={formData.address} onChange={e => handleChange('address', e.target.value)} className="w-full p-2 border rounded text-right urdu-text" />
            </div>
          </div>
        </div>

        <div className="col-span-full bg-gray-50 p-4 rounded border">
           <h3 className="font-bold mb-4 text-blue-800 border-b pb-2"><span className="urdu-text">جسمانی معلومات</span> (Physical Stats)</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2 border-r pr-4">
                 <h4 className="font-bold text-center bg-gray-200 py-1 urdu-text">اول (Term 1)</h4>
                 <div className="grid grid-cols-3 gap-2">
                    <input placeholder="عمر" className="p-1 border text-center urdu-text" value={formData.physical1?.age} onChange={e => handlePhysicalChange(1, 'age', e.target.value)} />
                    <input placeholder="اونچائی" className="p-1 border text-center urdu-text" value={formData.physical1?.height} onChange={e => handlePhysicalChange(1, 'height', e.target.value)} />
                    <input placeholder="وزن" className="p-1 border text-center urdu-text" value={formData.physical1?.weight} onChange={e => handlePhysicalChange(1, 'weight', e.target.value)} />
                 </div>
              </div>
              <div className="space-y-2">
                 <h4 className="font-bold text-center bg-gray-200 py-1 urdu-text">دوم (Term 2)</h4>
                 <div className="grid grid-cols-3 gap-2">
                    <input placeholder="عمر" className="p-1 border text-center urdu-text" value={formData.physical2?.age} onChange={e => handlePhysicalChange(2, 'age', e.target.value)} />
                    <input placeholder="اونچائی" className="p-1 border text-center urdu-text" value={formData.physical2?.height} onChange={e => handlePhysicalChange(2, 'height', e.target.value)} />
                    <input placeholder="وزن" className="p-1 border text-center urdu-text" value={formData.physical2?.weight} onChange={e => handlePhysicalChange(2, 'weight', e.target.value)} />
                 </div>
              </div>
           </div>
        </div>

        <div className="col-span-full bg-gray-50 p-4 rounded border">
          <h3 className="font-bold mb-4 text-blue-800 border-b pb-2"><span className="urdu-text">تعلیمی معلومات</span> (Academic)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             <div>
               <label className="block text-sm font-medium"><span className="urdu-text">جی آر نمبر</span> (GR No)</label>
               <input required type="text" value={formData.grNo} onChange={e => handleChange('grNo', e.target.value)} className="w-full p-2 border rounded" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">رول نمبر</span> (Roll No)</label>
               <input required type="text" value={formData.rollNo} onChange={e => handleChange('rollNo', e.target.value)} className="w-full p-2 border rounded" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">جماعت</span> (Class)</label>
               <select 
                 value={formData.class} 
                 onChange={e => handleChange('class', e.target.value)} 
                 className="w-full p-2 border rounded text-right bg-white font-bold"
               >
                 {availableClasses.map(cls => (
                   <option key={cls.id} value={cls.name}>{cls.name}</option>
                 ))}
               </select>
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">میڈیم</span> (Medium)</label>
               <input type="text" value={formData.medium} onChange={e => handleChange('medium', e.target.value)} className="w-full p-2 border rounded text-right" />
            </div>
            <div>
               <label className="block text-sm font-medium"><span className="urdu-text">دوبارہ اسکول کھلنا</span></label>
               <input type="text" value={formData.reopeningDate} onChange={e => handleChange('reopeningDate', e.target.value)} className="w-full p-2 border rounded text-right" placeholder="15 June 2026" />
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded border">
           <label className="block text-sm font-medium"><span className="urdu-text">آدھار نمبر</span> (Aadhar)</label>
           <input type="text" value={formData.aadharNo} onChange={e => handleChange('aadharNo', e.target.value)} className="w-full p-2 border rounded" />
        </div>
        <div className="bg-gray-50 p-4 rounded border">
           <label className="block text-sm font-medium">PEN ID</label>
           <input type="text" value={formData.panId} onChange={e => handleChange('panId', e.target.value)} className="w-full p-2 border rounded" />
        </div>

        <div className="col-span-full flex gap-4 mt-6">
           <button type="submit" className="flex-1 bg-green-600 text-white p-3 rounded font-bold hover:bg-green-700 shadow text-lg"><span className="urdu-text">محفوظ کریں</span> (Save Profile)</button>
           <button type="button" onClick={onCancel} className="flex-1 bg-gray-500 text-white p-3 rounded font-bold hover:bg-gray-600 shadow"><span className="urdu-text">منسوخ کریں</span> (Cancel)</button>
        </div>
      </form>
    </div>
  );
};

export default StudentForm;
