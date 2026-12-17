import React, { useMemo } from 'react';
import { Student, SchoolSettings, User, ClassEntity } from '../types';
import { getSchoolSettings, getSubjects, getUsers, getClasses } from '../services/storage';

interface FrontPageProps {
  students: Student[];
}

const FrontPageTemplate: React.FC<FrontPageProps> = ({ students }) => {
  const settings = getSchoolSettings();
  const subjects = getSubjects();
  const users = getUsers();
  const classes = getClasses();

  const getEnglishClass = (urduName: string) => {
    const map: Record<string, string> = {
      'اول': '1st',
      'دوم': '2nd',
      'سوم': '3rd',
      'چہارم': '4th',
      'پنجم': '5th',
      'ششم': '6th',
      'ہفتم': '7th',
      'ہشتم': '8th',
    };
    return map[urduName] || urduName;
  };

  // Find the class entity for the current students
  const currentClassName = students[0]?.class;
  const currentClass = classes.find(c => c.name === currentClassName);

  // --- Dynamic Teacher Data Fetching ---
  // Try class-specific teacher first, then fallback to user list
  const teacherNameUrdu = currentClass?.teacherNameUrdu || users.find(u => u.role === 'teacher' && u.assignedClasses?.includes(currentClassName || ''))?.nameUrdu || '-';
  const qualification = currentClass?.teacherQualification || users.find(u => u.role === 'teacher' && u.assignedClasses?.includes(currentClassName || ''))?.qualification || '-';
  const appointmentDate = currentClass?.teacherAppointmentDate || users.find(u => u.role === 'teacher' && u.assignedClasses?.includes(currentClassName || ''))?.appointmentDate || '-';

  const udiseDigits = settings.udise.split('').slice(0, 11);
  while (udiseDigits.length < 11) {
    udiseDigits.push('');
  }

  const calculateClassStats = (termKey: 'term1' | 'term2') => {
    const stats: Record<string, Record<string, number>> = {};
    
    subjects.forEach(sub => {
      stats[sub.id] = {
        'A-1': 0, 'A-2': 0, 'B-1': 0, 'B-2': 0, 
        'C-1': 0, 'C-2': 0, 'D': 0, 'E-1': 0, 'E-2': 0
      };
    });

    students.forEach(student => {
       student.marks.forEach(mark => {
          const term = termKey === 'term1' ? mark.term1 : mark.term2;
          const grade = term.grade;
          
          if (stats[mark.id] && stats[mark.id][grade] !== undefined) {
             stats[mark.id][grade]++;
          }
       });
    });

    return stats;
  };

  const term1Stats = useMemo(() => calculateClassStats('term1'), [students]);
  const term2Stats = useMemo(() => calculateClassStats('term2'), [students]);

  const grades = ['A-1', 'A-2', 'B-1', 'B-2', 'C-1', 'C-2', 'D', 'E-1', 'E-2'];

  const renderResultSummaryTable = (title: string, stats: Record<string, Record<string, number>>) => (
    <div className="mt-2">
      <div className="bg-gray-200 border border-black border-b-0 font-bold text-center py-0.5 text-sm">
        {title}
      </div>
      <div className="w-full overflow-hidden border border-black text-center text-[10px]">
        <div className="grid grid-cols-[100px_repeat(9,1fr)_50px] font-bold bg-gray-100 border-b border-black">
           <div className="border-r border-black p-0.5">مضامین</div>
           {grades.map(g => <div key={g} className="border-r border-black p-1">{g}</div>) }
           <div className="p-1">کل</div>
        </div>
        {subjects.map((sub, idx) => {
           const subStats = stats[sub.id] || {};
           const total = grades.reduce((sum, g) => sum + (subStats[g] || 0), 0);
           
           // For classes 1-4, if subject is Marathi (ID 2), show "Marathi" instead of potentially "Hindi-Marathi"
           let displayName = sub.nameUrdu;
           const englishClass = getEnglishClass(currentClassName || '');
           const classNum = parseInt(englishClass.match(/\d+/)?.[0] || '0');
           if (sub.id === '2' && classNum >= 1 && classNum <= 4) {
             displayName = 'مراٹھی';
           }
           
           return (
             <div key={sub.id} className={`grid grid-cols-[100px_repeat(9,1fr)_50px] border-b border-black last:border-b-0`}>
                <div className="border-r border-black p-0.5 font-bold bg-gray-50">{displayName}</div>
                {grades.map(g => (
                  <div key={g} className="border-r border-black p-1">
                    {subStats[g] || 0}
                  </div>
                ))}
                <div className="p-0.5 font-bold bg-gray-100">{total}</div>
             </div>
           );
        })}
      </div>
    </div>
  );

  return (
    <div className="w-[216mm] h-[356mm] mx-auto bg-white p-[10mm] relative flex flex-col justify-between printable-page" dir="ltr">
      <div className="border-4 border-black">
         <div className="bg-green-50 text-center py-1.5 border-b-2 border-black">
            <h1 className="text-xl font-bold text-black mb-0.5 uppercase">सातत्यपूर्ण सर्वकंष मूल्यमापन</h1>
            <div className="text-base font-bold urdu-text leading-[1.8]" dir="rtl">(تشکیلی و تکمیلی قدر پیمائی) اندراج بیاض</div>
         </div>
         <div className="bg-black text-white text-center py-1 flex flex-col items-center">
            <div className="urdu-text text-lg font-bold leading-[1.8]" dir="rtl">ریکارڈ فائل / رجسٹر</div>
            <div className="font-bold text-base leading-tight">नोंदपत्र व नोंदवही</div>
         </div>
         <div className="text-center font-bold text-base py-1 border-b-2 border-black flex flex-col items-center bg-gray-50">
            <div className="urdu-text text-base leading-[1.8]" dir="rtl">تعلیمی سال {settings.academicYear}</div>
            <div className="text-xs font-normal">Academic Year: {settings.academicYear}</div>
         </div>

         <div className="flex justify-center py-1 bg-white border-b-2 border-black">
            <div className="flex border-2 border-black">
               {udiseDigits.map((d, i) => (
                 <div key={i} className="w-8 h-8 flex items-center justify-center border-r-2 border-black last:border-r-0 font-bold text-lg">
                   {d}
                 </div>
               ))}
            </div>
         </div>

         <div className="px-6 py-3 space-y-2 urdu-text" dir="rtl">
            <div className="flex border-b border-black border-dashed pb-1">
               <span className="font-bold w-24 text-sm">
                 {/* اسکول کا نام */}
                 اسکول का नाम:
               </span>
               <div className="flex-1 text-center font-bold text-base">{settings.schoolNameUrdu}</div>
               <div className="w-24 font-bold text-left text-[10px]" dir="ltr">Class: {currentClassName ? getEnglishClass(currentClassName) : '-'}</div>
            </div>
            
            <div className="flex border-b border-black border-dashed pb-0.5">
               <span className="font-bold w-24 text-sm">معلم का नाम:</span>
               <div className="flex-1 text-center font-bold text-base">{teacherNameUrdu}</div>
            </div>

            <div className="flex justify-between border-b border-black border-dashed">
               <div className="flex gap-2">
                 <span className="font-bold text-sm">تعلیमी قابلیت:</span>
                 <span className="text-sm">{qualification}</span>
               </div>
               <div className="flex gap-2 text-sm" dir="ltr">
                 <span className="font-bold">Appt. Date:</span>
                 <span className="text-sm">{appointmentDate}</span>
               </div>
            </div>
         </div>
      </div>

      <div className="flex-1">
         {renderResultSummaryTable('پہلی میقات کے حاصل درجات (Term 1 Class Summary)', term1Stats)}
         {renderResultSummaryTable('دوسری میقات کے حاصل درجات (Term 2 Class Summary)', term2Stats)}
      </div>

      <div className="mt-4 flex justify-end">
         <div className="text-center w-36">
            <div className="text-xs font-bold mb-0.5">{settings.headMasterNameUrdu}</div>
            <div className="h-6"></div>
            <div className="font-bold border-t border-black pt-0.5 text-sm">صدر مدرس</div>
         </div>
      </div>
       <div className="absolute bottom-1 right-2 text-[8px] text-gray-500 font-sans italic">
         Created by: Abdul Wajid Sir ( Malegaon ) | 9271537433
       </div>
    </div>
  );
};

export default FrontPageTemplate;