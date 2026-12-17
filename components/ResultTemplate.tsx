
import React from 'react';
import { Student } from '../types';
import { SPECIAL_SUBJECT_IDS } from '../services/storage';

interface ResultTemplateProps {
  student: Student;
  id?: string;
}

const ResultTemplate: React.FC<ResultTemplateProps> = ({ student, id }) => {
  
  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '30px 1fr repeat(8, 30px) 35px repeat(3, 30px) 35px 40px 40px',
    width: '100%',
    borderTop: '2px solid black',
    borderLeft: '2px solid black',
    direction: 'ltr',
    fontSize: '11px',
    fontFamily: "'Inter', 'Noto Nastaliq Urdu', 'Noto Sans Devanagari', 'Gulzar', sans-serif",
  };

  const cellStyle = "border-r border-b border-black flex items-center justify-center text-center leading-tight";
  const headerStyle = `${cellStyle} font-bold text-[9px] bg-gray-100 p-0.5`;
  
  const VerticalHeader = ({ top, bottom }: { top: string, bottom?: string }) => (
    <div className="flex flex-col justify-end items-center h-full w-full pb-0.5 leading-3">
      <span>{top}</span>
      {bottom && <span>{bottom}</span>}
    </div>
  );

  const renderDescriptiveSection = (termKey: 'term1' | 'term2') => {
    const desc = termKey === 'term1' ? student.descriptive.term1 : student.descriptive.term2;
    const rowHeight = "min-h-[56px] py-1"; 

    return (
      <div className="border-2 border-black mb-1 text-[11px]" dir="ltr">
        <div className={`flex border-b border-black ${rowHeight}`}>
           <div className="w-1/2 border-r border-black flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">कला</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">فنون لطیفہ</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.art || '-'}
              </div>
           </div>
           <div className="w-1/2 flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">कार्यानुभव</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">عملی تجربہ</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.workExp || '-'}
              </div>
           </div>
        </div>

        <div className={`flex border-b border-black ${rowHeight}`}>
           <div className="w-full flex">
              <div className="w-48 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">शा.शिक्षण व आरोग्य</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">جسمانیات</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.health || '-'}
              </div>
           </div>
        </div>

        <div className={`flex border-b border-black ${rowHeight}`}>
           <div className="w-1/2 border-r border-black flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">विशेष प्रगती</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">قابل ذکر ترقی</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.specialProgress || '-'}
              </div>
           </div>
           <div className="w-1/2 flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">आवड / छंद</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">پسند / مشغلہ</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.interest || '-'}
              </div>
           </div>
        </div>

        <div className={`flex ${rowHeight}`}>
           <div className="w-1/2 border-r border-black flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">सुधारणा आवश्यक</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">ضروری اصلاح</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.improvement || '-'}
              </div>
           </div>
           <div className="w-1/2 flex">
              <div className="w-24 border-r border-black bg-gray-50 flex flex-col justify-center text-center p-1">
                 <div className="font-bold">व्यक्तिमत्व <br/> गुण-विशेष</div>
                 <div className="text-[10px] urdu-text leading-[1.8]" dir="rtl">شخصیت کی خوبیاں</div>
              </div>
              <div className="flex-1 p-1 flex items-center justify-center text-center urdu-text text-[15px] leading-relaxed" dir="rtl">
                 {desc.personality || '-'}
              </div>
           </div>
        </div>
      </div>
    );
  };

  const renderMarksTable = (termKey: 'term1' | 'term2') => (
    <div style={gridStyle} className="font-sans">
      <div className={`${headerStyle} flex-col`}>
        <div className="urdu-text text-[10px]" dir="rtl">نمبر شمار</div>
        <span>अ.क्र.</span>
      </div>
      <div className={`${headerStyle} flex-col`}>
        <div className="urdu-text text-[10px]" dir="rtl">مضمون</div>
        <span>तपशील</span>
        <div className="w-full border-t border-black mt-0.5 pt-0.5">विषय</div>
      </div>
      <div className={`${cellStyle} col-span-9 flex-col bg-gray-100 p-0`}>
         <div className="w-full border-b border-black p-0.5 font-bold text-[9px]">
            <span className="urdu-text text-[11px] ml-2" dir="rtl">(الف) تشکیلی قدر پیمائی</span>
            (अ) आकारिक मूल्यमापन Formative Evaluation
         </div>
         <div className="flex w-full h-full">
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="दैनिक" bottom="निरिक्षण" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="तोंडी" bottom="काम" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="प्रात्य/" bottom="प्रयोग" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="उपक्रम" bottom="/ कृती" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="प्रकल्प" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="चाचणी" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="स्वाध्याय" bottom="वर्ग काम" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="इतर" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 p-0 bg-gray-200`}><VerticalHeader top="एकुण" /></div>
         </div>
      </div>
      <div className={`${cellStyle} col-span-4 flex-col bg-gray-100 p-0`}>
         <div className="w-full border-b border-black p-0.5 font-bold text-[9px]">
            <span className="urdu-text text-[11px] ml-2" dir="rtl">(ب) تکمیلی قدر پیمائی</span>
            (ब) संकलित मूल्यमापन Summative Evaluation
         </div>
         <div className="flex w-full h-full">
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="तोंडी" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="प्रात्य" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 border-r p-0`}><VerticalHeader top="लेखी" /></div>
            <div className={`flex-1 ${cellStyle} border-b-0 p-0 bg-gray-200`}><VerticalHeader top="एकुण" /></div>
         </div>
      </div>
      <div className={`${headerStyle} flex-col`}>
        <div className="urdu-text text-[9px]" dir="rtl">(الف+ب) کل</div>
        <VerticalHeader top="(अ+ब)" bottom="एकुण" />
      </div>
      <div className={`${headerStyle} flex-col`}>
        <div className="urdu-text text-[9px]" dir="rtl">گریڈ</div>
        <VerticalHeader top="श्रेणी" />
      </div>
      {student.marks.slice(0, 10).map((mark, i) => {
         const term = termKey === 'term1' ? mark.term1 : mark.term2;
         const isSpecial = SPECIAL_SUBJECT_IDS.includes(mark.id);
         const rowClass = "h-9"; 
         const maxBg = "bg-gray-50 text-gray-500 font-sans text-[8px]";
         const obtBg = "bg-white font-bold text-black text-[11px]";
         const totalMaxBg = "bg-gray-200 font-bold text-gray-600 text-[9px]";
         const totalObtBg = "bg-gray-200 font-bold text-black text-[11px]";

         return (
            <React.Fragment key={mark.id}>
              <div className={`${cellStyle} row-span-2 font-bold`}>{i + 1}</div>
              <div className={`${cellStyle} ${rowClass} px-1 ${maxBg} !justify-between flex-row`}>
                <span className="text-[7px] transform -rotate-90">mark</span>
                <span className="font-bold text-black text-[10px]">{mark.name}</span>
              </div>
              {[term.formativeMax.dailyObs, term.formativeMax.oral, term.formativeMax.practical, term.formativeMax.activity, 
                term.formativeMax.project, isSpecial ? '-' : term.formativeMax.test, term.formativeMax.homework, term.formativeMax.other]
                .map((val, idx) => (
                  <div key={`fm-${idx}`} className={`${cellStyle} ${rowClass} ${maxBg}`}>{val}</div>
              ))}
              <div className={`${cellStyle} ${rowClass} ${totalMaxBg}`}>{term.formativeMax.total}</div>
              {[isSpecial ? '-' : term.summativeMax.oral, isSpecial ? '-' : term.summativeMax.practical, isSpecial ? '-' : term.summativeMax.written]
                .map((val, idx) => (
                  <div key={`sm-${idx}`} className={`${cellStyle} ${rowClass} ${maxBg}`}>{val}</div>
              ))}
              <div className={`${cellStyle} ${rowClass} ${totalMaxBg}`}>{term.summativeMax.total || '-'}</div>
              <div className={`${cellStyle} ${rowClass} ${totalMaxBg}`}>
                 {term.formativeMax.total && term.summativeMax.total ? (parseInt(term.formativeMax.total) + parseInt(term.summativeMax.total)) : '-'}
              </div>
              <div className={`${cellStyle} row-span-2 text-base font-bold`}>{term.grade}</div>
              <div className={`${cellStyle} ${rowClass} px-1 bg-white !justify-between flex-row`}>
                <span className="text-[7px] text-gray-400 font-sans transform -rotate-90">obtain</span>
                <span className="font-bold text-[13px] urdu-text leading-[1.8]" dir="rtl">{mark.nameUrdu}</span>
              </div>
               {[term.formative.dailyObs, term.formative.oral, term.formative.practical, term.formative.activity, 
                term.formative.project, isSpecial ? '-' : term.formative.test, term.formative.homework, term.formative.other]
                .map((val, idx) => (
                  <div key={`fo-${idx}`} className={`${cellStyle} ${rowClass} ${obtBg}`}>{val}</div>
              ))}
              <div className={`${cellStyle} ${rowClass} ${totalObtBg}`}>{term.formative.total}</div>
              {[isSpecial ? '-' : term.summative.oral, isSpecial ? '-' : term.summative.practical, isSpecial ? '-' : term.summative.written]
                .map((val, idx) => (
                  <div key={`so-${idx}`} className={`${cellStyle} ${rowClass} ${obtBg}`}>{val}</div>
              ))}
              <div className={`${cellStyle} ${rowClass} ${totalObtBg}`}>{term.summative.total || '-'}</div>
              <div className={`${cellStyle} ${rowClass} ${totalObtBg}`}>{term.grandTotal}</div>
            </React.Fragment>
         );
      })}
      <div className={`${cellStyle} justify-end px-2 font-bold h-10`} style={{ gridColumn: 'span 15' }}>
         टक्केवारी (Percentage): {(() => {
            const marks = termKey === 'term1' ? student.marks.map(m => m.term1) : student.marks.map(m => m.term2);
            const totalObt = marks.reduce((sum, m) => sum + (parseFloat(m.grandTotal) || 0), 0);
            const totalMax = marks.reduce((sum, m) => {
                const f = parseFloat(m.formativeMax.total) || 0;
                const s = parseFloat(m.summativeMax.total) || 0;
                return sum + f + s;
            }, 0);
            return totalMax > 0 ? ((totalObt / totalMax) * 100).toFixed(2) : '';
         })()} %
      </div>
      <div className={`${cellStyle} justify-between px-2 h-10`} style={{ gridColumn: 'span 2' }}>
         <span className="text-[10px] font-bold">एकुण:</span>
         <span className="font-bold text-xl">
           {(() => {
             const marks = termKey === 'term1' ? student.marks.map(m => m.term1) : student.marks.map(m => m.term2);
             return marks.reduce((sum, m) => sum + (parseFloat(m.grandTotal) || 0), 0);
           })()}
         </span>
      </div>
    </div>
  );

  const pageStyle: React.CSSProperties = {
    width: '216mm',
    height: '356mm', 
    padding: '10mm', 
    boxSizing: 'border-box',
    backgroundColor: 'white',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden'
  };

  return (
    <div id={id || `result-${student.id}`}>
      <div style={{ ...pageStyle, pageBreakAfter: 'always' }} className="printable-page">
            <div className="text-center font-bold text-lg mb-1 border-2 border-black p-1 relative" dir="ltr">
               <div className="absolute left-2 top-2 border-2 border-black px-2 py-0.5 text-xs">
                  रोल नं: <span className="text-lg font-bold">{student.rollNo}</span>
               </div>
               <div>सातत्यपूर्ण सर्वकंष मूल्यमापन नोंदपत्रक- प्रथम सत्र - 2025-26</div>
               <div className="text-base font-normal mt-0.5 flex justify-center gap-4">
                  <span>विद्यार्थ्याचे नाव :- <span className="font-bold px-2">{student.nameMarathi}</span></span>
               </div>
            </div>
            {renderDescriptiveSection('term1')}
            <div className="text-center font-bold bg-gray-200 border-2 border-black border-b-0 py-0.5 text-xs mt-1">प्रथम सत्र</div>
            {renderMarksTable('term1')}
            <div className="absolute bottom-1 right-2 text-[8px] text-gray-400 font-sans italic">
              Created by: Abdul Wajid Sir ( Malegaon ) | 9271537433
            </div>
      </div>
      <div style={pageStyle} className="printable-page">
            <div className="text-center font-bold text-lg mb-1 border-2 border-black p-1" dir="ltr">
               <div>सातत्यपूर्ण सर्वकंष मूल्यमापन नोंदपत्रक</div>
               <div className="flex justify-between items-center px-1 mt-1">
                   <div className="border-2 border-black px-2 py-0.5 text-xs flex items-center gap-1">
                      Gr.No: <span className="text-base font-bold">{student.grNo}</span>
                   </div>
                   <div className="text-sm font-bold">द्वितीय सत्र - 2025-26</div>
                   <div className="border-2 border-black px-2 py-0.5 text-xs flex items-center gap-1">
                      DOB: <span className="text-base font-bold">{student.dob}</span>
                   </div>
               </div>
            </div>
            {renderDescriptiveSection('term2')}
            <div className="text-center font-bold bg-gray-200 border-2 border-black border-b-0 py-0.5 text-xs mt-1">द्वितीय सत्र</div>
            {renderMarksTable('term2')}
            <div className="absolute bottom-1 right-2 text-[8px] text-gray-400 font-sans italic">
              Created by: Abdul Wajid Sir ( Malegaon ) | 9271537433
            </div>
      </div>
    </div>
  );
};

export default ResultTemplate;
