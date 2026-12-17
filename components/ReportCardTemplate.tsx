import React from 'react';
import { Student } from '../types';
import { getSchoolSettings } from '../services/storage';

interface ReportCardTemplateProps {
  student: Student;
  id?: string;
}

const ReportCardTemplate: React.FC<ReportCardTemplateProps> = ({ student, id }) => {
  const settings = getSchoolSettings();

  const containerStyle: React.CSSProperties = {
    width: '210mm',
    minWidth: '210mm',
    maxWidth: '210mm',
    height: '297mm',
    minHeight: '297mm',
    flexShrink: 0,
    backgroundColor: 'white',
    margin: '0 auto',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    color: 'black',
    padding: '8mm',
    position: 'relative',
    border: '1px solid #000',
    fontFamily: "'Inter', 'Noto Sans Devanagari', 'Noto Nastaliq Urdu', 'Gulzar', sans-serif",
    overflow: 'hidden',
    direction: 'ltr',
  };

  const stripUrdu = (str: string) => str.replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, '').replace(/[()]/g, '').trim();
  const hasUrdu = (str: string) => /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(str);

  const renderMixedText = (str: string) => {
    if (!str) return '-';
    const parts = str.split(/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g);
    return parts.map((part, idx) =>
      hasUrdu(part) ? (
        <span key={idx} className="urdu-text inline-block align-baseline" style={{ lineHeight: 1.7 }} dir="rtl">
          {part}
        </span>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const tableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse',
    border: '1px solid black',
  };

  const thStyle: React.CSSProperties = {
    border: '1px solid black',
    padding: '4px 4px',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: '13px',
    lineHeight: '1.35',
  };

  const tdStyle: React.CSSProperties = {
    border: '1px solid black',
    padding: '3px 6px',
    textAlign: 'center',
    fontSize: '14px',
    minHeight: '36px',
    height: '36px',
    lineHeight: '1.35',
    verticalAlign: 'middle',
  };

  const gradeLegend = [
    { range: '९१% ते १००%', grade: 'अ-१' },
    { range: '८१% ते ९०%', grade: 'अ-२' },
    { range: '७१% ते ८०%', grade: 'ब-१' },
    { range: '६१% ते ७०%', grade: 'ब-२' },
    { range: '५१% ते ६०%', grade: 'क-१' },
    { range: '४१% ते ५०%', grade: 'क-२' },
    { range: '३३% ते ४०%', grade: 'ड' },
    { range: '२१% ते ३२%', grade: 'इ' },
    { range: '२०% व त्या पेक्षा कमी', grade: 'ई-२' },
  ];

  const displayName = student.nameMarathi || stripUrdu(student.name) || student.name;
  const displayClass = stripUrdu(student.class) || student.class;

  return (
    <div id={id || `report-card-${student.id}`} dir="ltr" style={containerStyle} className="a4-portrait-page">
      <div 
        className="printable-page flex flex-col h-full border-[1.5px] border-black p-3.5"
        style={{ fontFamily: "'Inter', 'Noto Sans Devanagari', 'Noto Nastaliq Urdu', 'Gulzar', sans-serif" }}
      >
        
        {/* School Name */}
        <div className="text-center mb-2 p-2.5 bg-blue-50 border-2 border-blue-900 rounded-lg shadow-sm">
          <h2 className="text-[20px] font-black uppercase tracking-tight text-blue-900 leading-snug">
            {renderMixedText(settings.schoolName || 'M.M.C. URDU PRIMARY SCHOOL NO. 27, MALEGAON')}
          </h2>
        </div>

        {/* Title Box */}
        <div className="flex justify-center mb-3">
          <div className="border-4 border-blue-900 rounded-[14px] px-10 py-1.5 shadow-[3px_3px_0px_rgba(30,58,138,1)] text-center bg-blue-50">
            <h1 className="text-[23px] font-bold text-blue-900 leading-snug">
              वार्षिक प्रगती पत्रक {settings.academicYear || '2025-2026'}
            </h1>
          </div>
        </div>

        {/* Student Info */}
        <div className="space-y-2 mb-3" dir="ltr">
          <div className="flex justify-between items-baseline border-b-2 border-black pb-1.5">
            <div className="text-[17px] font-bold flex gap-2 items-baseline text-blue-800">
               <span>विद्यार्थ्याचे नांव :</span>
               <span className="font-bold text-black text-[20px] ml-1">{renderMixedText(displayName)}</span>
            </div>
            <div className="text-[17px] font-bold text-blue-800 shrink-0">
              PEN ID : <span className="font-normal text-black">{student.panId || '-'}</span>
            </div>
          </div>
          
          <div className="flex justify-between items-baseline border-b-2 border-black pb-1.5">
             <div className="text-[17px] font-bold flex gap-2 items-baseline text-blue-800">
              <span>बैठक क्रमांक :</span>
              <span className="font-bold text-black text-[20px] ml-1">{student.rollNo}</span>
            </div>
            <div className="text-[17px] font-bold flex gap-2 items-baseline text-blue-800">
              <span>तुकडी :</span>
              <span className="font-bold text-black text-[20px] ml-1">{student.division || '-'}</span>
            </div>
            <div className="text-[17px] font-bold flex gap-2 items-baseline text-blue-800">
              <span>इयत्ता :</span>
              <span className="font-bold text-black text-[20px] ml-1">{renderMixedText(displayClass)}</span>
            </div>
          </div>
        </div>

        {/* Main Content Area: Table and Descriptive Remarks */}
        <div className="flex gap-0 border border-black flex-row-reverse">
          {/* Right: Marks Table */}
          <div className="w-[65%] border-l border-black">
            <table style={{ ...tableStyle, border: 'none' }}>
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: '78px', borderTop: 'none', borderLeft: 'none' }}>
                    <div className="urdu-text text-[12px] leading-[1.85] mb-0.5" dir="rtl">دوسری ششماہی</div>
                    <div className="text-[12px] font-bold">द्वितीय सत्र श्रेणी</div>
                  </th>
                  <th style={{ ...thStyle, width: '78px', borderTop: 'none' }}>
                    <div className="urdu-text text-[12px] leading-[1.85] mb-0.5" dir="rtl">پہلی ششماہی</div>
                    <div className="text-[12px] font-bold">प्रथम सत्र श्रेणी</div>
                  </th>
                  <th style={{ ...thStyle, textAlign: 'right', paddingRight: '10px', borderTop: 'none' }}>
                    <div className="urdu-text text-[12px] leading-[1.85] mb-0.5" dir="rtl">مضمون</div>
                    <div className="text-[12px] font-bold">विषय</div>
                  </th>
                  <th style={{ ...thStyle, width: '50px', borderRight: 'none', borderTop: 'none' }}>
                    <div className="urdu-text text-[11px] leading-[1.85] mb-0.5" dir="rtl">نمبر شمار</div>
                    <div className="text-[11px] font-bold">अ. नं.</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {student.marks.slice(0, 10).map((m, i) => {
                  const isLastRow = i === 9 || (student.marks.length >= 10 && i === 9);
                  const rowBorderBottom = isLastRow ? { borderBottom: 'none' } : {};
                  return (
                  <tr key={m.id}>
                    <td style={{ ...tdStyle, borderLeft: 'none', ...rowBorderBottom }} className="text-blue-900 font-bold">{m.term2.grade || '-'}</td>
                    <td style={{ ...tdStyle, ...rowBorderBottom }} className="text-blue-900 font-bold">{m.term1.grade || '-'}</td>
                    <td style={{ ...tdStyle, padding: '2px 8px', ...rowBorderBottom }}>
                      <div className="flex items-center justify-between gap-2 w-full" dir="ltr">
                        <span className="text-[11.5px] font-medium text-gray-800 text-left leading-tight min-w-0 flex-1">{m.name}</span>
                        <span className="urdu-text text-[13px] font-semibold text-right leading-[1.8] whitespace-nowrap shrink-0" dir="rtl">{m.nameUrdu}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, borderRight: 'none', ...rowBorderBottom }}>{i + 1}</td>
                  </tr>
                  );
                })}
                {/* Fill empty rows - total rows capped at 10 */}
                {Array.from({ length: Math.max(0, 10 - student.marks.length) }).map((_, i, arr) => {
                  const isLastRow = i === arr.length - 1;
                  const rowBorderBottom = isLastRow ? { borderBottom: 'none' } : {};
                  return (
                  <tr key={`empty-${i}`}>
                    <td style={{ ...tdStyle, borderLeft: 'none', ...rowBorderBottom }}></td>
                    <td style={{ ...tdStyle, ...rowBorderBottom }}></td>
                    <td style={{ ...tdStyle, ...rowBorderBottom }}></td>
                    <td style={{ ...tdStyle, borderRight: 'none', ...rowBorderBottom }}>{student.marks.length + i + 1}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Left: Descriptive Remarks */}
          <div className="w-[35%] flex flex-col">
            <div className="border-b border-black p-1 text-center font-bold">
              <div className="urdu-text text-[14px] leading-[1.85]" dir="rtl">وضاحتی نوٹ</div>
              <div className="text-[12px]">वर्णनात्मक नोंदी</div>
            </div>
            
            {/* Special Progress */}
            <div className="flex-1 border-b border-black flex flex-col justify-between min-h-[76px]">
              <div className="text-center font-bold text-[12px] py-0.5 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[12px] leading-[1.8]" dir="rtl">خصوصی ترقی</div>
                <div className="text-[11px]">विशेष प्रगती</div>
              </div>
              <div className="flex-1 px-2 py-1 text-center text-[13px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.0] overflow-hidden" dir="rtl">
                {student.descriptive.term2.specialProgress || student.descriptive.term1.specialProgress || '-'}
              </div>
            </div>

            {/* Interests */}
            <div className="flex-1 border-b border-black flex flex-col justify-between min-h-[76px]">
              <div className="text-center font-bold text-[12px] py-0.5 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[12px] leading-[1.8]" dir="rtl">پسند و مشغلہ</div>
                <div className="text-[11px]">आवड / छंद</div>
              </div>
              <div className="flex-1 px-2 py-1 text-center text-[13px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.0] overflow-hidden" dir="rtl">
                {student.descriptive.term2.interest || student.descriptive.term1.interest || '-'}
              </div>
            </div>

            {/* Improvement Needed */}
            <div className="flex-1 flex flex-col justify-between min-h-[76px]">
              <div className="text-center font-bold text-[12px] py-0.5 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[12px] leading-[1.8]" dir="rtl">اصلاح کی ضرورت</div>
                <div className="text-[11px]">सुधारणा आवश्यक</div>
              </div>
              <div className="flex-1 px-2 py-1 text-center text-[13px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.0] overflow-hidden" dir="rtl">
                {student.descriptive.term2.improvement || student.descriptive.term1.improvement || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* Grade Legend Table */}
        <div className="mt-3">
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={{ ...thStyle, backgroundColor: '#fff', fontSize: '12px' }}>गुणांचे वर्गांतर</th>
                {gradeLegend.map((g, i) => (
                  <th key={i} style={{ ...thStyle, fontWeight: 'normal', fontSize: '10px', padding: '3px 2px' }}>{g.range}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ ...tdStyle, height: '32px', fontWeight: 'bold', fontSize: '13px' }}>श्रेणी</td>
                {gradeLegend.map((g, i) => (
                  <td key={i} style={{ ...tdStyle, height: '32px', fontWeight: 'bold', fontSize: '13px' }}>{g.grade}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Reopening Info */}
        <div className="mt-3 text-[14px] font-bold border-b border-black pb-1">
          सुटीनंतर शाळा दिनांक &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp; / २०२ &nbsp;&nbsp; रोजी सकाळी &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; वाजता भरेल.
        </div>

        {/* Signatures */}
        <div className="mt-auto flex justify-between items-end pt-4 pb-2">
          <div className="text-center w-56 border-t border-black pt-1">
            <div className="urdu-text text-[14px] leading-[1.85] font-medium" dir="rtl">کلاس ٹیچر</div>
            <div className="font-bold text-[15px]">वर्ग शिक्षक</div>
          </div>
          <div className="text-center w-56 border-t border-black pt-1">
            <div className="urdu-text text-[14px] leading-[1.85] font-medium" dir="rtl">ہیڈ ماسٹر</div>
            <div className="font-bold text-[15px]">मुख्याध्यापक</div>
          </div>
        </div>

        <div className="absolute bottom-1 right-2 text-[8px] text-gray-400 font-sans italic">
          Created by: Abdul Wajid Sir ( Malegaon ) | 9271537433
        </div>
      </div>
    </div>
  );
};

export default ReportCardTemplate;
