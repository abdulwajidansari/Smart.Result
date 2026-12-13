
import React from 'react';
import { Student, Gender, SubjectEntity, User, ClassEntity } from '../types';
import { getSubjects, getSchoolSettings, SPECIAL_SUBJECT_IDS, getUsers, getClasses } from '../services/storage';

interface AntimNikalTemplateProps {
  students: Student[];
}

const AntimNikalTemplate: React.FC<AntimNikalTemplateProps> = ({ students }) => {
  const settings = getSchoolSettings();
  const allSubjects = getSubjects();
  const users = getUsers();
  const classes = getClasses();

  const currentClassName = students[0]?.class;
  const currentClass = classes.find(c => c.name === currentClassName);

  const teacherName = currentClass?.teacherName || users.find((u: User) => {
    if (u.role !== 'teacher') return false;
    const assigned = u.assignedClasses;
    if (!assigned || !Array.isArray(assigned)) return false;
    return assigned.indexOf(currentClassName || '') !== -1;
  })?.name || settings.headMasterName; 

  const teacherQual = currentClass?.teacherQualification || users.find(u => u.assignedClasses?.includes(currentClassName || ''))?.qualification || '';
  const teacherAppt = currentClass?.teacherAppointmentDate || users.find(u => u.assignedClasses?.includes(currentClassName || ''))?.appointmentDate || '';
  
  const boysCount = students.filter(s => s.gender === Gender.BOY).length;
  const girlsCount = students.filter(s => s.gender === Gender.GIRL).length;
  const totalCount = students.length;

  const PAGE_1_SUB_IDS = ['1', '2'];
  const subjectsPage1 = allSubjects.filter((s: SubjectEntity) => PAGE_1_SUB_IDS.indexOf(s.id) !== -1);

  const PAGE_2_SUB_IDS = ['3', '4', '5', '6', '7', '8', '9'];
  const subjectsPage2 = allSubjects.filter((s: SubjectEntity) => PAGE_2_SUB_IDS.indexOf(s.id) !== -1);

  const STUDENTS_PER_PAGE = 18;
  
  const pages: (Student | null)[][] = [];
  if (students.length === 0) {
      const emptyPage = Array(STUDENTS_PER_PAGE).fill(null);
      pages.push(emptyPage); 
  } else {
      for (let i = 0; i < students.length; i += STUDENTS_PER_PAGE) {
        const chunk = students.slice(i, i + STUDENTS_PER_PAGE);
        const typedChunk: (Student | null)[] = [...chunk];
        while(typedChunk.length < STUDENTS_PER_PAGE) {
            typedChunk.push(null);
        }
        pages.push(typedChunk);
      }
  }

  const getMarathiSubjectName = (id: string) => {
    switch(id) {
      case '1': return 'उर्दू';
      case '2': return 'मराठी';
      case '3': return 'इंग्रजी';
      case '4': return 'गणित';
      case '5': return 'सा.विज्ञान';
      case '6': return 'समाज';
      case '7': return 'कला';
      case '8': return 'कार्य';
      case '9': return 'शा.शि';
      default: return '';
    }
  };

  const getSubjectTermStats = (student: Student, subjectId: string, termKey: 'term1' | 'term2') => {
    const mark = student.marks.find(m => m.id === subjectId);
    if (!mark) return { f: '-', s: '-', t: '-', g: '-' };

    const term = termKey === 'term1' ? mark.term1 : mark.term2;
    const fDisplay = term.formative.total || '-';
    const sDisplay = term.summative.total || '-';
    const tDisplay = term.grandTotal || '-';
    const gDisplay = term.grade || '-';

    return { f: fDisplay, s: sDisplay, t: tDisplay, g: gDisplay };
  };

  const getStudentTermTotal = (student: Student, termKey: 'term1' | 'term2') => {
    let totalObt = 0;
    let totalMax = 0; 
    
    allSubjects.forEach(sub => {
       const mark = student.marks.find(m => m.id === sub.id);
       if(mark) {
           const term = termKey === 'term1' ? mark.term1 : mark.term2;
           const gt = parseFloat(term.grandTotal);
           if(!isNaN(gt)) {
               totalObt += gt;
               totalMax += 100;
           }
       }
    });

    const percentage = totalMax > 0 ? ((totalObt / totalMax) * 100).toFixed(0) : '0';
    
    let grade = '';
    const pctVal = parseFloat(percentage);
    if (totalMax === 0) grade = '-';
    else if (pctVal >= 91) grade = 'A1';
    else if (pctVal >= 81) grade = 'A2';
    else if (pctVal >= 71) grade = 'B1';
    else if (pctVal >= 61) grade = 'B2';
    else if (pctVal >= 51) grade = 'C1';
    else if (pctVal >= 41) grade = 'C2';
    else if (pctVal >= 33) grade = 'D';
    else if (pctVal >= 21) grade = 'E1';
    else grade = 'E2';

    return { total: totalObt, pct: percentage, grade, max: totalMax };
  };

  const getAbsentCount = (term: 'term1' | 'term2', gender?: Gender) => {
    return students.filter(s => {
       if (gender && s.gender !== gender) return false;
       const isAbsent = s.marks.every(m => {
           const t = term === 'term1' ? m.term1 : m.term2;
           return t.grade === 'Ab' || t.grade === 'AB' || t.grade === 'ab';
       });
       return isAbsent;
    }).length;
  };

  const cellClass = "border border-black text-center align-middle leading-tight p-0.5 bg-white";
  const vTextContainer = "h-16 w-full flex flex-col items-center justify-center overflow-hidden";
  const vTextStyle: React.CSSProperties = { transform: 'rotate(-90deg)', whiteSpace: 'nowrap' };

  const CreatedByFooter = () => (
    <div className="absolute bottom-1 right-2 text-[8px] text-gray-500 font-sans italic print-only">
      Created by: Abdul Wajid Sir ( Malegaon ) | 9271537433
    </div>
  );

  const ReportHeader = () => (
      <div className="flex flex-col justify-center" dir="ltr" style={{ direction: 'ltr', height: '18mm' }}>
         <div className="text-center border-b-2 border-black pb-0.5 flex justify-center items-center">
             <h1 className="text-lg font-bold text-black unicode-bidi-isolate flex items-center justify-center gap-2">
               <span className="urdu-text text-[20px]" dir="rtl">مسلسل و ہمہ جہت قدر پیمائی</span>
               <span>सातत्यपूर्ण सर्वकष मूल्यमापन पध्दती ({settings.academicYear})</span>
             </h1>
         </div>
         <div className="text-left font-bold text-xs mt-0.5 pl-1">
            शिक्षकाचे नाव :- {teacherName}
         </div>
      </div>
  );

  const renderFrontPage = () => {
     const udiseDigits = settings.udise.split('').slice(0, 11);
     while (udiseDigits.length < 11) udiseDigits.push('');
     const tableHeaderClass = "border-2 border-black bg-gray-100 p-2 font-bold text-center text-sm"; 

     const t1AbsBoys = getAbsentCount('term1', Gender.BOY);
     const t1AbsGirls = getAbsentCount('term1', Gender.GIRL);
     const t1AbsTotal = t1AbsBoys + t1AbsGirls;
     const t1PresBoys = boysCount - t1AbsBoys;
     const t1PresGirls = girlsCount - t1AbsGirls;
     const t1PresTotal = totalCount - t1AbsTotal;

     const t2AbsBoys = getAbsentCount('term2', Gender.BOY);
     const t2AbsGirls = getAbsentCount('term2', Gender.GIRL);
     const t2AbsTotal = t2AbsBoys + t2AbsGirls;
     const t2PresBoys = boysCount - t2AbsBoys;
     const t2PresGirls = girlsCount - t2AbsGirls;
     const t2PresTotal = totalCount - t2AbsTotal;

     return (
      <div className="sheet-page" dir="ltr" style={{ direction: 'ltr' }}>
        <div className="border-[3px] border-black flex flex-col p-2 h-full">
          <div className="text-center mb-2">
            <h1 className="text-2xl font-bold mt-2">सातत्यपूर्ण सर्वकष मूल्यमापन पध्दती</h1>
            <h2 className="text-3xl font-bold pt-1 leading-relaxed urdu-text" dir="rtl">مسلسل و ہمہ جہت قدر پیمائی</h2>
            <p className="text-[11px] font-bold mt-1">
              महाराष्ट्र शासन निर्णय शालेय शिक्षण व क्रिडा विभाग, शासन निर्णय क्र.पीआरई./2010/(136/10)प्राशी-5, दि.20-08-2010
            </p>
          </div>
          <div className="bg-blue-100 border-y-2 border-black text-center py-2">
            <h2 className="text-2xl font-bold">अंतिम पत्रक {settings.academicYear}</h2>
            <h2 className="text-2xl font-bold urdu-text" dir="rtl">فائنل رزلٹ شیٹ {settings.academicYear}</h2>
            <p className="text-sm">Continuous & Comprehensive Evaluation Sheet</p>
          </div>
          <div className="bg-blue-200 border-b-2 border-black flex items-center justify-center py-2 mb-4">
             <h2 className="text-3xl font-bold pt-1 leading-relaxed urdu-text" dir="rtl">مسلسل व ہمہ جہت قدر پیمائی اندراج</h2>
          </div>
          <div className="flex justify-between items-center mb-6 px-4">
             <div className="w-24 h-24 rounded-full border-2 border-black flex items-center justify-center text-center p-2 text-xs font-bold text-gray-400">
                शाळेचा<br/>शिक्का
             </div>
             <div className="flex flex-col items-center flex-1 mx-4">
                <div className="flex border-2 border-black bg-white mb-2">
                   {udiseDigits.map((d, i) => (
                     <div key={i} className="w-8 h-10 flex items-center justify-center border-r-2 border-black last:border-r-0 font-bold text-xl">
                       {d}
                     </div>
                   ))}
                </div>
                <div className="border-2 border-black px-6 py-2 font-bold text-xl w-full text-center urdu-text" style={{ fontFamily: 'Jameel Noori Nastaleeq' }}>
                   {settings.schoolNameUrdu || 'میونسیپل کارپوریشن اردو اسکول'}
                </div>
             </div>
             <div className="w-24 h-24 rounded-full border-[3px] border-black flex items-center justify-center text-center p-2 text-xl font-bold">
                इयत्ता<br/>{currentClassName || '५ वी'}
             </div>
          </div>
          <div className="px-2 mb-6 text-sm font-bold space-y-3" dir="ltr">
             <div className="border-b border-black pb-1 flex items-center">
                <span className="w-32">शिक्षकाचे नाव :-</span>
                <span className="flex-1 text-left px-2 font-bold text-base">{teacherName}</span>
             </div>
             <div className="flex justify-between border-b border-black pb-1 items-center">
                <div className="flex flex-1 items-center">
                   <span className="w-24">पात्रता :-</span>
                   <span className="text-left px-2 font-bold">{teacherQual}</span>
                </div>
                <div className="flex flex-1 items-center">
                   <span className="w-24">प्रवेश दि. :-</span>
                   <span className="text-left px-2 font-bold">{teacherAppt}</span>
                </div>
             </div>
          </div>
          <div className="bg-blue-50 border-y-2 border-black text-center font-bold text-xl py-1 mb-0">प्रथम सत्र</div>
          <div className="mb-6 px-4 py-4 border-b border-black" dir="ltr" style={{ direction: 'ltr' }}>
             <div className="flex gap-4">
                <div className="flex-1">
                   <div className="text-center font-bold mb-1 text-sm">पटावर विद्यार्थी</div>
                   <div className="grid grid-cols-3 border-2 border-black text-sm">
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुले</div>
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुली</div>
                      <div className="p-2 bg-gray-100 font-bold">एकूण</div>
                      <div className="border-t border-r border-black p-2 font-bold">{boysCount}</div>
                      <div className="border-t border-r border-black p-2 font-bold">{girlsCount}</div>
                      <div className="border-t border-black p-2 font-bold">{totalCount}</div>
                   </div>
                </div>
                <div className="flex-1">
                   <div className="text-center font-bold mb-1 text-sm">उपस्थित विद्यार्थी</div>
                   <div className="grid grid-cols-3 border-2 border-black text-sm">
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुले</div>
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुली</div>
                      <div className="p-2 bg-gray-100 font-bold">एकूण</div>
                      <div className="border-t border-r border-black p-2 font-bold">{t1PresBoys}</div>
                      <div className="border-t border-r border-black p-2 font-bold">{t1PresGirls}</div>
                      <div className="border-t border-black p-2 font-bold">{t1PresTotal}</div>
                   </div>
                </div>
                <div className="flex-1">
                   <div className="text-center font-bold mb-1 text-sm">गैरहजर विद्यार्थी</div>
                   <div className="grid grid-cols-3 border-2 border-black text-sm">
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुले</div>
                      <div className="border-r border-black p-2 bg-gray-100 font-bold">मुली</div>
                      <div className="p-2 bg-gray-100 font-bold">एकूण</div>
                      <div className="border-t border-r border-black p-2 font-bold">{t1AbsBoys}</div>
                      <div className="border-t border-r border-black p-2 font-bold">{t1AbsGirls}</div>
                      <div className="border-t border-black p-2 font-bold">{t1AbsTotal}</div>
                   </div>
                </div>
             </div>
             <div className="mt-12 text-right">
                <div className="font-bold text-sm inline-block mr-8 border-t border-black pt-1 px-4">वर्ग शिक्षक सही</div>
             </div>
          </div>
          <div className="bg-blue-50 border-y-2 border-black text-center font-bold text-xl py-1 mb-0">द्वितीय सत्र</div>
          <div className="mb-2 px-1 py-4">
             <div className="grid grid-cols-5 border-2 border-black text-sm">
                  <div className={tableHeaderClass}>३० सप्टेंबर {settings.academicYear.split('-')[0]}<br/>पट संख्या</div>
                  <div className={tableHeaderClass}>आज पटावर<br/>०१-०४-{settings.academicYear.split('-')[1]}</div>
                  <div className={tableHeaderClass}>उपस्थिती विद्यार्थी</div>
                  <div className={tableHeaderClass}>गैरहजर विद्यार्थी</div>
                  <div className={tableHeaderClass}>पुढील वर्गात<br/>दाखल पात्र</div>
                  {[1,2,3,4,5].map(i => (
                     <div key={i} className="grid grid-cols-3 border-t border-black bg-gray-100">
                        <div className="border-r border-black p-1 text-center font-bold">मुले</div>
                        <div className="border-r border-black p-1 text-center font-bold">मुली</div>
                        <div className="p-1 text-center font-bold">एकूण</div>
                     </div>
                  ))}
                  <div className="grid grid-cols-3 border-t border-black border-r">
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{boysCount}</div>
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{girlsCount}</div>
                     <div className="p-2 text-center font-bold h-10 pt-2">{totalCount}</div>
                  </div>
                  <div className="grid grid-cols-3 border-t border-black border-r">
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{boysCount}</div>
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{girlsCount}</div>
                     <div className="p-2 text-center font-bold h-10 pt-2">{totalCount}</div>
                  </div>
                  <div className="grid grid-cols-3 border-t border-black border-r">
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{t2PresBoys}</div>
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{t2PresGirls}</div>
                     <div className="p-2 text-center font-bold h-10 pt-2">{t2PresTotal}</div>
                  </div>
                  <div className="grid grid-cols-3 border-t border-black border-r">
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{t2AbsBoys}</div>
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{t2AbsGirls}</div>
                     <div className="p-2 text-center font-bold h-10 pt-2">{t2AbsTotal}</div>
                  </div>
                  <div className="grid grid-cols-3 border-t border-black">
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{boysCount}</div>
                     <div className="border-r border-black p-2 text-center font-bold h-10 pt-2">{girlsCount}</div>
                     <div className="p-2 text-center font-bold h-10 pt-2">{totalCount}</div>
                  </div>
             </div>
          </div>
          <div className="flex gap-4 mt-4 px-4 mb-4 justify-center">
             <div className="border-2 border-black p-2 w-36 h-24 flex flex-col items-center justify-center">
                <div className="text-sm font-bold mb-2 text-center">पटावर विद्यार्थी</div>
                <div className="text-2xl font-bold">{totalCount}</div>
             </div>
             <div className="border-2 border-black p-2 w-36 h-24 flex flex-col items-center justify-center">
                <div className="text-sm font-bold mb-2 text-center">उपस्थित विद्यार्थी</div>
                <div className="text-2xl font-bold">{t2PresTotal}</div>
             </div>
             <div className="border-2 border-black p-2 w-36 h-24 flex flex-col items-center justify-center">
                <div className="text-sm font-bold mb-2 text-center">गैरहजर विद्यार्थी</div>
                <div className="text-2xl font-bold">{t2AbsTotal}</div>
             </div>
             <div className="border-2 border-black p-2 w-36 h-24 flex flex-col items-center justify-center">
                <div className="text-sm font-bold mb-2 text-center">पुढील वर्गात<br/>दाखल</div>
                <div className="text-2xl font-bold">{totalCount}</div>
             </div>
          </div>
          <div className="mt-auto px-4 pb-8 flex justify-between items-end font-bold text-base">
             <div className="text-center w-40">
               <div className="border-t border-black pt-2">वर्ग शिक्षक</div>
             </div>
             <div className="text-center w-48">
               <div className="border-t border-black pt-2">मुख्याध्यापक</div>
               <div className="mt-1 text-xs">{settings.headMasterName}</div>
             </div>
             <div className="text-center w-48">
               <div className="border-t border-black pt-2">समुह प्रमुख /पर्यवेक्षक</div>
             </div>
          </div>
          <CreatedByFooter />
        </div>
      </div>
     );
  };

  const renderBackCover = () => {
    const grades = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D', 'E1', 'E2'];
    const calculateStats = (term: 'term1' | 'term2') => {
        const data: any = {};
        allSubjects.forEach(sub => {
            data[sub.id] = { grades: {}, totalBoys: 0, totalGirls: 0 };
            grades.forEach(g => { data[sub.id].grades[g] = { b: 0, g: 0 }; });
        });
        students.forEach(std => {
             std.marks.forEach(mark => {
                 const t = term === 'term1' ? mark.term1 : mark.term2;
                 const grade = (t.grade || '').replace('-', '');
                 if (data[mark.id]) {
                     if (data[mark.id].grades[grade]) {
                         if (std.gender === Gender.BOY) data[mark.id].grades[grade].b++;
                         else data[mark.id].grades[grade].g++;
                     }
                     if (grade && grade.toLowerCase() !== 'ab') {
                         if (std.gender === Gender.BOY) data[mark.id].totalBoys++;
                         else data[mark.id].totalGirls++;
                     }
                 }
             });
        });
        return data;
    };
    const term1Data = calculateStats('term1');
    const term2Data = calculateStats('term2');
    const t1Abs = getAbsentCount('term1');
    const t1Pres = totalCount - t1Abs;
    const t2Abs = getAbsentCount('term2');
    const t2Pres = totalCount - t2Abs;

    const tableHeaderStyle = "border border-black p-1 text-[11px] font-bold font-sans";
    const tableCellStyle = "border border-black p-1 text-[12px] font-sans";

    const renderSection = (title: string, data: any, present: number, absent: number) => (
        <div className="mb-6">
             <table className="w-full border-collapse border-2 border-black text-center table-fixed font-sans">
                 <colgroup>
                     <col width="60px" />
                     {grades.map(g => <React.Fragment key={g}><col width="18px" /><col width="18px" /></React.Fragment>)}
                     <col width="20px" /><col width="20px" /><col width="24px" />
                 </colgroup>
                 <thead>
                     <tr>
                        <th colSpan={22} className="bg-gray-200 border-b-2 border-black text-center font-bold text-lg py-2 font-sans">
                            {title}
                        </th>
                     </tr>
                     <tr className="h-9">
                         <th rowSpan={2} className={`${tableHeaderStyle} bg-white align-middle text-left pl-2`}>विषय</th>
                         {grades.map(g => (
                             <th key={g} colSpan={2} className={tableHeaderStyle}>{g.replace(/(\d)/, '-$1')}</th>
                         ))}
                         <th colSpan={3} className={tableHeaderStyle}>एकूण</th>
                     </tr>
                     <tr className="h-9">
                         {grades.map(g => (
                             <React.Fragment key={`${g}-sub`}>
                                  <th className={`${tableHeaderStyle} bg-gray-50`}>मुले</th>
                                  <th className={`${tableHeaderStyle} bg-gray-50`}>मुली</th>
                             </React.Fragment>
                         ))}
                         <th className={`${tableHeaderStyle} bg-gray-100`}>मुले</th>
                         <th className={`${tableHeaderStyle} bg-gray-100`}>मुली</th>
                         <th className={`${tableHeaderStyle} bg-gray-200`}>एकूण</th>
                     </tr>
                 </thead>
                 <tbody>
                     {allSubjects.map(sub => {
                         const subData = data[sub.id];
                         return (
                             <tr key={sub.id} className="h-10">
                                 <td className={`${tableCellStyle} font-bold text-left pl-2 whitespace-nowrap overflow-hidden`}>{getMarathiSubjectName(sub.id)}</td>
                                 {grades.map(g => (
                                     <React.Fragment key={`${sub.id}-${g}`}>
                                         <td className={tableCellStyle}>{subData.grades[g].b || 0}</td>
                                         <td className={tableCellStyle}>{subData.grades[g].g || 0}</td>
                                     </React.Fragment>
                                 ))}
                                 <td className={`${tableCellStyle} font-bold bg-gray-50`}>{subData.totalBoys}</td>
                                 <td className={`${tableCellStyle} font-bold bg-gray-50`}>{subData.totalGirls}</td>
                                 <td className={`${tableCellStyle} font-bold bg-gray-100`}>{subData.totalBoys + subData.totalGirls}</td>
                             </tr>
                         )
                     })}
                 </tbody>
             </table>
             <div className="flex border-2 border-black border-t-0 text-sm font-bold bg-white font-sans">
                  <div className="flex-1 flex border-r border-black"><div className="px-3 py-1.5 bg-gray-100 border-r border-black">पटावर</div><div className="px-3 py-1.5 flex-1 text-center text-base">{totalCount}</div></div>
                  <div className="flex-1 flex border-r border-black"><div className="px-3 py-1.5 bg-gray-100 border-r border-black">उपस्थित</div><div className="px-3 py-1.5 flex-1 text-center text-base">{present}</div></div>
                  <div className="flex-1 flex"><div className="px-3 py-1.5 bg-gray-100 border-r border-black">गैरहजर</div><div className="px-3 py-1.5 flex-1 text-center text-base">{absent}</div></div>
             </div>
             <div className="flex justify-between mt-24 px-8 text-xs font-bold">
                 <div className="text-center"><div className="border-t border-black pt-1 w-64 inline-block">वर्ग शिक्षक</div></div>
                 <div className="text-center"><div className="border-t border-black pt-1 w-64 inline-block">मुख्याध्यापक</div></div>
             </div>
        </div>
    );

    return (
        <div className="sheet-page" dir="ltr" style={{ direction: 'ltr' }}>
            <div className="bg-blue-100 border-2 border-black text-center py-2 mb-8">
                 <h1 className="text-xl font-bold">अंतिम पत्रक - {settings.academicYear}</h1>
            </div>
            {renderSection('{ First Semester Class Grade }', term1Data, t1Pres, t1Abs)}
            {renderSection('{ Second Semester Class Grade }', term2Data, t2Pres, t2Abs)}
            <CreatedByFooter />
        </div>
    );
  };

  return (
    <div id="antim-nikal-container" dir="ltr" style={{ direction: 'ltr', textAlign: 'left', background: 'white', display: 'block' }}>
      <style>{`
        #antim-nikal-container {
            width: 216mm;
            background: white;
            margin: 0;
            padding: 0;
        }
        .sheet-page {
           display: block;
           width: 216mm;
           height: 356mm;
           padding: 10mm; 
           background: white;
           box-sizing: border-box;
           position: relative;
           overflow: hidden;
           margin: 0;
        }
        .sheet-page:not(:last-child) {
           page-break-after: always;
           break-after: page;
        }
        @media print {
           #antim-nikal-container { width: 216mm; }
           .sheet-page { 
              page-break-after: always; 
              break-after: page; 
           }
           .sheet-page:last-child {
              page-break-after: avoid;
              break-after: avoid;
           }
        }
      `}</style>
      {renderFrontPage()}
      {pages.map((pageStudents, pageIndex) => (
        <React.Fragment key={pageIndex}>
            <div className="sheet-page">
              <ReportHeader />
              <div className="w-full" style={{ height: '317mm' }}>
                <table className="w-full border-collapse border-b-2 border-x-2 border-black text-center table-fixed">
                   <colgroup>
                      <col style={{width: '4%'}} />
                      <col style={{width: '6%'}} />
                      <col style={{width: '25%'}} />
                      <col style={{width: '5%'}} />
                      {subjectsPage1.map(s => <React.Fragment key={s.id}>
                          <col style={{width: '7.5%'}} /><col style={{width: '7.5%'}} /><col style={{width: '7.5%'}} /><col style={{width: '7.5%'}} />
                      </React.Fragment>)}
                   </colgroup>
                   <thead>
                      <tr className="bg-white" style={{ height: '9mm' }}>
                         <th className={`${cellClass} border-b-0`}></th>
                         <th className={`${cellClass} border-b-0`}></th>
                         <th className={`${cellClass} border-b-0`}></th>
                         <th className={`${cellClass} border-b-0`}></th>
                         {subjectsPage1.map(sub => (
                               <th key={sub.id} colSpan={4} className={`${cellClass} font-bold text-[12px]`}>
                                  <div className="urdu-text" dir="rtl">{sub.nameUrdu}</div>
                                  {getMarathiSubjectName(sub.id)}
                               </th>
                         ))}
                      </tr>
                      <tr className="bg-white" style={{ height: '22mm' }}>
                         <th className={`${cellClass} border-y-0 font-bold text-[8px]`}>
                            <div className="urdu-text text-[10px]">نمبر شمار</div>
                            अ.क्र.
                         </th>
                         <th className={`${cellClass} border-y-0 font-bold text-[8px]`}>
                            <div className="urdu-text text-[10px]">जी आर नंबर</div>
                            जी.आर.<br/>क्र.
                         </th>
                         <th className={`${cellClass} border-y-0 font-bold text-[8px]`}>
                            <div className="urdu-text text-[10px]">नाम</div>
                            नाव
                         </th>
                         <th className={`${cellClass} border-y-0 font-bold text-[8px]`}>
                            <div className="urdu-text text-[10px]">سیشن</div>
                            सत्र
                         </th>
                         {subjectsPage1.map(sub => (
                               <React.Fragment key={`sub-h-${sub.id}`}>
                                  <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">تشکیلی</span><span style={vTextStyle}>आकारिक</span></div></th>
                                  <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">تکمیلی</span><span style={vTextStyle}>संकलित</span></div></th>
                                  <th className={`${cellClass} font-bold text-[9px]`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">کل</span><span style={vTextStyle}>एकूण</span></div></th>
                                  <th className={`${cellClass} font-bold text-[9px]`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">گریड</span><span style={vTextStyle}>श्रेणी</span></div></th>
                               </React.Fragment>
                         ))}
                      </tr>
                      <tr className="bg-gray-100 font-bold text-[9px]" style={{ height: '8mm' }}>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         {subjectsPage1.map(sub => (
                               <React.Fragment key={`sub-max-${sub.id}`}>
                                  <th className={`${cellClass} text-blue-800`}>50</th>
                                  <th className={`${cellClass} text-green-800`}>50</th>
                                  <th className={`${cellClass} text-red-800`}>100</th>
                                  <th className={cellClass}></th>
                               </React.Fragment>
                         ))}
                      </tr>
                   </thead>
                   <tbody>
                      {pageStudents.map((student, idx) => {
                         const rowStyle = "text-[13px]"; 
                         const rowHeight = { height: '7.7mm' };
                         const serialNo = (pageIndex * STUDENTS_PER_PAGE) + idx + 1;
                         if (!student) {
                            return (
                               <React.Fragment key={`empty-${idx}`}>
                                  <tr className={`${rowStyle} border-t-2 border-black`} style={rowHeight}>
                                     <td rowSpan={2} className={`${cellClass} font-bold`}>{serialNo}</td>
                                     <td rowSpan={2} className={cellClass}></td>
                                     <td rowSpan={2} className={cellClass}></td>
                                     <td className={`${cellClass} font-bold text-[9px]`}>I</td>
                                     {subjectsPage1.map(sub => <React.Fragment key={`empty-p1-${idx}-${sub.id}-t1`}><td className={cellClass}></td><td className={cellClass}></td><td className={`${cellClass} bg-gray-50`}></td><td className={cellClass}></td></React.Fragment>)}
                                  </tr>
                                  <tr className={`${rowStyle} border-b border-black`} style={rowHeight}>
                                     <td className={`${cellClass} font-bold text-[9px]`}>II</td>
                                     {subjectsPage1.map(sub => <React.Fragment key={`empty-p1-${idx}-${sub.id}-t2`}><td className={cellClass}></td><td className={cellClass}></td><td className={`${cellClass} bg-gray-50`}></td><td className={cellClass}></td></React.Fragment>)}
                                  </tr>
                               </React.Fragment>
                            );
                         }
                         return (
                           <React.Fragment key={student.id}>
                              <tr className={`${rowStyle} border-t-2 border-black`} style={rowHeight}>
                                 <td rowSpan={2} className={`${cellClass} font-bold`}>{serialNo}</td>
                                 <td rowSpan={2} className={`${cellClass} font-bold`}>{student.grNo}</td>
                                 <td rowSpan={2} className={`${cellClass} text-left px-1 font-bold leading-tight`}>
                                    {student.nameMarathi}
                                 </td>
                                 <td className={`${cellClass} font-bold text-[9px]`}>I</td>
                                 {subjectsPage1.map(sub => {
                                    const stats = getSubjectTermStats(student, sub.id, 'term1');
                                    return (
                                      <React.Fragment key={`p1-s-${student.id}-${sub.id}-t1`}>
                                         <td className={`${cellClass} text-blue-800`}>{stats.f}</td>
                                         <td className={`${cellClass} text-green-800`}>{stats.s}</td>
                                         <td className={`${cellClass} font-bold text-red-800 bg-gray-50`}>{stats.t}</td>
                                         <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                      </React.Fragment>
                                    );
                                 })}
                              </tr>
                              <tr className={`${rowStyle} border-b border-black`} style={rowHeight}>
                                 <td className={`${cellClass} font-bold text-[9px]`}>II</td>
                                 {subjectsPage1.map(sub => {
                                    const stats = getSubjectTermStats(student, sub.id, 'term2');
                                    return (
                                      <React.Fragment key={`p1-s-${student.id}-${sub.id}-t2`}>
                                         <td className={`${cellClass} text-blue-800`}>{stats.f}</td>
                                         <td className={`${cellClass} text-green-800`}>{stats.s}</td>
                                         <td className={`${cellClass} font-bold text-red-800 bg-gray-50`}>{stats.t}</td>
                                         <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                      </React.Fragment>
                                    );
                                 })}
                              </tr>
                           </React.Fragment>
                         );
                      })}
                   </tbody>
                </table>
             </div>
             <CreatedByFooter />
           </div>
           <div className="sheet-page">
              <ReportHeader />
              <div className="w-full" style={{ height: '317mm' }}>
                <table className="w-full border-collapse border-b-2 border-x-2 border-black text-center table-fixed">
                   <colgroup>
                       <col style={{width: '3%'}} />
                       {subjectsPage2.map(s => {
                          if(SPECIAL_SUBJECT_IDS.indexOf(s.id) !== -1) return <React.Fragment key={s.id}><col style={{width: '3.7%'}} /><col style={{width: '3.7%'}} /></React.Fragment>;
                          return <React.Fragment key={s.id}><col style={{width: '3.7%'}} /><col style={{width: '3.7%'}} /><col style={{width: '3.7%'}} /><col style={{width: '3.7%'}} /></React.Fragment>;
                       })}
                       <col style={{width: '4%'}} /> 
                       <col style={{width: '4%'}} /> 
                       <col style={{width: '4%'}} /> 
                   </colgroup>
                   <thead>
                      <tr className="bg-white" style={{ height: '9mm' }}>
                         <th className={`${cellClass} border-b-0`}></th>
                         {subjectsPage2.map(sub => (
                               <th key={sub.id} colSpan={SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1 ? 2 : 4} className={`${cellClass} font-bold text-[12px]`}>
                                  <div className="urdu-text" dir="rtl">{sub.nameUrdu}</div>
                                  {getMarathiSubjectName(sub.id)}
                               </th>
                         ))}
                         <th colSpan={3} className={`${cellClass} font-bold border-b-0`}></th>
                      </tr>
                      <tr className="bg-white" style={{ height: '22mm' }}>
                         <th className={`${cellClass} border-y-0 font-bold text-[8px]`}>
                            <div className="urdu-text text-[10px]">نمبر شمار</div>
                            अ.क्र.
                         </th> 
                         {subjectsPage2.map(sub => {
                            const isSpecial = SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1;
                            if (isSpecial) {
                               return (
                                   <React.Fragment key={`sub-h2-${sub.id}`}>
                                      <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">کل</span><span style={vTextStyle}>एकूण</span></div></th>
                                      <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">گریڈ</span><span style={vTextStyle}>श्रेणी</span></div></th>
                                   </React.Fragment>
                               );
                            }
                            return (
                               <React.Fragment key={`sub-h2-${sub.id}`}>
                                  <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">تشकीली</span><span style={vTextStyle}>आकारिक</span></div></th>
                                  <th className={`${cellClass} text-[9px] font-bold`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">تکمیلی</span><span style={vTextStyle}>संकलित</span></div></th>
                                  <th className={`${cellClass} font-bold text-[9px]`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">کل</span><span style={vTextStyle}>एकूण</span></div></th>
                                  <th className={`${cellClass} font-bold text-[9px]`}><div className="h-[20mm] w-full flex flex-col items-center justify-center overflow-hidden"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">گریڈ</span><span style={vTextStyle}>श्रेणी</span></div></th>
                               </React.Fragment>
                            );
                         })}
                          <th className={`${cellClass} border-y-0 font-bold`}><div className="h-4 w-full flex justify-center items-center"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">کل</span><span style={vTextStyle}>एकूण</span></div></th>
                          <th className={`${cellClass} border-y-0 font-bold`}><div className="h-4 w-full flex justify-center items-center"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">फीصد</span><span style={vTextStyle}>%</span></div></th>
                          <th className={`${cellClass} border-y-0 font-bold`}><div className="h-4 w-full flex justify-center items-center"><span style={vTextStyle} className="urdu-text text-[10px] mb-1">گریڈ</span><span style={vTextStyle}>श्रेणी</span></div></th>
                      </tr>
                      <tr className="bg-gray-100 font-bold text-[9px]" style={{ height: '8mm' }}>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         {subjectsPage2.map(sub => {
                            const isSpecial = SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1;
                            if (isSpecial) {
                               return (
                                   <React.Fragment key={`sub-max2-${sub.id}`}>
                                      <th className={cellClass}>100</th>
                                      <th className={cellClass}></th>
                                   </React.Fragment>
                               );
                            }
                            return (
                               <React.Fragment key={`sub-max2-${sub.id}`}>
                                  <th className={`${cellClass} text-blue-800`}>50</th>
                                  <th className={`${cellClass} text-green-800`}>50</th>
                                  <th className={`${cellClass} text-red-800`}>100</th>
                                  <th className={cellClass}></th>
                               </React.Fragment>
                            );
                         })}
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                         <th className={`${cellClass} border-t-0 bg-white`}></th>
                      </tr>
                   </thead>
                   <tbody>
                      {pageStudents.map((student, idx) => {
                         const rowStyle = "text-[13px]";
                         const rowHeight = { height: '7.7mm' };
                         const serialNo = (pageIndex * STUDENTS_PER_PAGE) + idx + 1;
                         if(!student) {
                            return (
                               <React.Fragment key={`empty-p2-${idx}`}>
                                  <tr className={`${rowStyle} border-t-2 border-black`} style={rowHeight}>
                                     <td rowSpan={2} className={`${cellClass} font-bold`}>{serialNo}</td>
                                     {subjectsPage2.map(sub => {
                                        if(SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1) return <React.Fragment key={`e-p2-${idx}-${sub.id}-t1`}><td className={cellClass}></td><td className={cellClass}></td></React.Fragment>;
                                        return <React.Fragment key={`e-p2-${idx}-${sub.id}-t1`}><td className={cellClass}></td><td className={cellClass}></td><td className={`${cellClass} bg-gray-50`}></td><td className={cellClass}></td></React.Fragment>;
                                     })}
                                     <td className={`${cellClass} bg-yellow-50`}></td><td className={`${cellClass} bg-yellow-50`}></td><td className={`${cellClass} bg-green-50`}></td>
                                  </tr>
                                  <tr className={`${rowStyle} border-b border-black`} style={rowHeight}>
                                     {subjectsPage2.map(sub => {
                                        if(SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1) return <React.Fragment key={`e-p2-${idx}-${sub.id}-t2`}><td className={cellClass}></td><td className={cellClass}></td></React.Fragment>;
                                        return <React.Fragment key={`e-p2-${idx}-${sub.id}-t2`}><td className={cellClass}></td><td className={cellClass}></td><td className={`${cellClass} bg-gray-50`}></td><td className={cellClass}></td></React.Fragment>;
                                     })}
                                     <td className={`${cellClass} bg-yellow-50`}></td><td className={`${cellClass} bg-yellow-50`}></td><td className={`${cellClass} bg-green-50`}></td>
                                  </tr>
                               </React.Fragment>
                            );
                         }
                         const t1Final = getStudentTermTotal(student, 'term1');
                         const t2Final = getStudentTermTotal(student, 'term2');
                         return (
                           <React.Fragment key={student.id}>
                              <tr className={`${rowStyle} border-t-2 border-black`} style={rowHeight}>
                                 <td rowSpan={2} className={`${cellClass} font-bold`}>{serialNo}</td>
                                 {subjectsPage2.map(sub => {
                                    const stats = getSubjectTermStats(student, sub.id, 'term1');
                                    const isSpecial = SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1;
                                    if (isSpecial) {
                                      return (
                                          <React.Fragment key={`p2-s-${student.id}-${sub.id}-t1`}>
                                             <td className={`${cellClass} font-bold`}>{stats.t}</td>
                                             <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                          </React.Fragment>
                                      );
                                    }
                                    return (
                                      <React.Fragment key={`p2-s-${student.id}-${sub.id}-t1`}>
                                         <td className={`${cellClass} text-blue-800`}>{stats.f}</td>
                                         <td className={`${cellClass} text-green-800`}>{stats.s}</td>
                                         <td className={`${cellClass} font-bold text-red-800 bg-gray-50`}>{stats.t}</td>
                                         <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                      </React.Fragment>
                                    );
                                 })}
                                 <td className={`${cellClass} font-bold bg-yellow-50`}>{t1Final.total}</td>
                                 <td className={`${cellClass} font-bold bg-yellow-50`}>{t1Final.pct}</td>
                                 <td className={`${cellClass} font-bold bg-green-50`}>{t1Final.grade}</td>
                              </tr>
                              <tr className={`${rowStyle} border-b border-black`} style={rowHeight}>
                                 {subjectsPage2.map(sub => {
                                    const stats = getSubjectTermStats(student, sub.id, 'term2');
                                    const isSpecial = SPECIAL_SUBJECT_IDS.indexOf(sub.id) !== -1;
                                    if (isSpecial) {
                                      return (
                                          <React.Fragment key={`p2-s-${student.id}-${sub.id}-t2`}>
                                             <td className={`${cellClass} font-bold`}>{stats.t}</td>
                                             <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                          </React.Fragment>
                                      );
                                    }
                                    return (
                                      <React.Fragment key={`p2-s-${student.id}-${sub.id}-t2`}>
                                         <td className={`${cellClass} text-blue-800`}>{stats.f}</td>
                                         <td className={`${cellClass} text-green-800`}>{stats.s}</td>
                                         <td className={`${cellClass} font-bold text-red-800 bg-gray-50`}>{stats.t}</td>
                                         <td className={`${cellClass} font-bold`}>{stats.g}</td>
                                      </React.Fragment>
                                    );
                                 })}
                                 <td className={`${cellClass} font-bold bg-yellow-50`}>{t2Final.total}</td>
                                 <td className={`${cellClass} font-bold bg-yellow-50`}>{t2Final.pct}</td>
                                 <td className={`${cellClass} font-bold bg-green-50`}>{t2Final.grade}</td>
                              </tr>
                           </React.Fragment>
                         );
                      })}
                   </tbody>
                </table>
             </div>
             <CreatedByFooter />
           </div>
        </React.Fragment>
      ))}
      {renderBackCover()}
    </div>
  );
};

export default AntimNikalTemplate;
