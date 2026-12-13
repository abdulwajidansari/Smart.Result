
import React, { useState } from 'react';
import { Student } from '../types';
import { saveStudent } from '../services/storage';
import { X, Save, Calendar } from 'lucide-react';

interface AttendanceModalProps {
  student: Student;
  onClose: () => void;
  onSave: () => void;
}

const AttendanceModal: React.FC<AttendanceModalProps> = ({ student, onClose, onSave }) => {
  const [formData, setFormData] = useState<Student>(student);

  const handleAttendanceChange = (index: number, field: 'workingDays' | 'presentDays', value: string) => {
    const newAttendance = [...formData.attendance];
    newAttendance[index] = { ...newAttendance[index], [field]: parseInt(value) || 0 };
    setFormData(prev => ({ ...prev, attendance: newAttendance }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Pass false because changing attendance should not impact other students' marks patterns
    saveStudent(formData, false);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 font-['Noto_Nastaliq_Urdu']">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border-t-8 border-blue-800">
        
        <div className="flex justify-between items-center p-4 border-b bg-gray-50">
          <h2 className="text-xl font-bold text-blue-800 flex items-center gap-2">
            <Calendar /> حاضری کا اندراج (Attendance Entry)
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-red-600">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6 bg-blue-50 p-3 rounded border border-blue-200 text-center">
            <span className="font-bold text-lg">{formData.name}</span> | رول نمبر: {formData.rollNo}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {formData.attendance.map((att, idx) => (
              <div key={idx} className="border border-gray-300 rounded-lg p-3 bg-white shadow-sm hover:shadow-md transition">
                <div className="bg-gray-200 text-gray-800 font-bold text-center py-1 rounded mb-3">
                  {att.monthUrdu}
                </div>
                
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-gray-500">کل دن (Working)</label>
                    <input 
                      type="number" 
                      value={att.workingDays || ''} 
                      onChange={e => handleAttendanceChange(idx, 'workingDays', e.target.value)} 
                      className="w-16 p-1 border rounded text-center font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-gray-500">حاضر (Present)</label>
                    <input 
                      type="number" 
                      value={att.presentDays || ''} 
                      onChange={e => handleAttendanceChange(idx, 'presentDays', e.target.value)} 
                      className="w-16 p-1 border rounded text-center font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-end gap-4 border-t pt-4">
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-2 bg-gray-500 text-white rounded font-bold hover:bg-gray-600 transition"
            >
              منسوخ کریں
            </button>
            <button 
              type="submit" 
              className="px-6 py-2 bg-blue-700 text-white rounded font-bold hover:bg-blue-800 transition flex items-center gap-2"
            >
              <Save size={18} /> محفوظ کریں
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AttendanceModal;
