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
    width: '216mm',
    minWidth: '216mm',
    maxWidth: '216mm',
    height: '356mm',
    minHeight: '356mm',
    flexShrink: 0,
    backgroundColor: 'white',
    margin: '0 auto',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    color: 'black',
    padding: '12mm',
    position: 'relative',
    border: '1px solid #000',
    fontFamily: "'Inter', 'Noto Sans Devanagari', 'Noto Nastaliq Urdu', 'Gulzar', sans-serif",
    overflow: 'hidden',
    direction: 'ltr',
  };

  const stripUrdu = (str: string) => str.replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, '').replace(/[()]/g, '').trim();

  const tableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse',
    border: '1px solid black',
  };

  const thStyle: React.CSSProperties = {
    border: '1px solid black',
    padding: '6px 4px',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: '14px',
    lineHeight: '1.4',
  };

  const tdStyle: React.CSSProperties = {
    border: '1px solid black',
    padding: '6px 8px',
    textAlign: 'center',
    fontSize: '15px',
    height: '44px',
    lineHeight: '1.4',
  };

  const gradeLegend = [
    { range: '९१% ते १००%', grade: 'अ-१' },
    { range: '८१% ते ९०%', grade: 'अ-२' },
    { range: '७१% ते ८०%', grade: 'ब-१' },
    { range: '६۱% ते ७०%', grade: 'ब-२' },
    { range: '५१% ते ६०%', grade: 'क-१' },
    { range: '४१% ते ५०%', grade: 'क-२' },
    { range: '३३% ते ४०%', grade: 'ड' },
    { range: '२१% ते ३२%', grade: 'इ' },
    { range: '२०% व त्या पेक्षा कमी', grade: 'ई-२' },
  ];

  return (
    <div id={id || `report-card-${student.id}`} style={containerStyle} className="a4-portrait-page">
      <div 
        className="printable-page flex flex-col h-full border-[1.5px] border-black p-4"
        style={{ fontFamily: "'Inter', 'Noto Nastaliq Urdu', 'Noto Sans Devanagari', 'Gulzar', sans-serif" }}
      >
        
        {/* School Name */}
        <div className="text-center mb-3 p-4 bg-blue-50 border-2 border-blue-900 rounded-lg shadow-sm">
          <h2 className="text-[23px] font-black uppercase tracking-tight text-blue-900">
            {settings.schoolName || 'M.M.C. URDU PRIMARY SCHOOL NO. 27, MALEGAON'}
          </h2>
        </div>

        {/* Title Box */}
        <div className="flex justify-center mb-5">
          <div className="border-4 border-blue-900 rounded-[15px] px-12 py-2 shadow-[3px_3px_0px_rgba(30,58,138,1)] text-center bg-blue-50">
            <h1 className="text-[26px] font-bold text-blue-900">
              वार्षिक प्रगती पत्रक {settings.academicYear || '2025-2026'}
            </h1>
          </div>
        </div>

        {/* Student Info */}
        <div className="space-y-3 mb-4" dir="ltr">
          <div className="flex justify-between items-end border-b-2 border-black pb-1">
            <div className="text-[19px] font-bold flex gap-3 items-center text-blue-800">
               <span>विद्यार्थ्याचे नांव :</span>
               <span className="font-bold text-black text-[23px] ml-2">{student.nameMarathi || stripUrdu(student.name)}</span>
            </div>
            <div className="text-[19px] font-bold text-blue-800">
              PEN ID : <span className="font-normal text-black">{student.panId || '-'}</span>
            </div>
          </div>
          
          <div className="flex justify-between items-end border-b-2 border-black pb-1">
             <div className="text-[19px] font-bold flex gap-3 items-center text-blue-800">
              <span>बैठक क्रमांक :</span>
              <span className="font-bold text-black text-[23px] ml-2">{student.rollNo}</span>
            </div>
            <div className="text-[19px] font-bold flex gap-3 items-center text-blue-800">
              <span>तुकडी :</span>
              <span className="font-bold text-black text-[23px] ml-2">{student.division || '-'}</span>
            </div>
            <div className="text-[19px] font-bold flex gap-3 items-center text-blue-800">
              <span>इयत्ता :</span>
              <span className="font-bold text-black text-[23px] ml-2">{stripUrdu(student.class)}</span>
            </div>
          </div>
        </div>

        {/* Main Content Area: Table and Descriptive Remarks */}
        <div className="flex gap-0 border-t border-l border-r border-black flex-row-reverse">
          {/* Right: Marks Table */}
          <div className="w-[65%] border-l border-black">
            <table style={{ ...tableStyle, border: 'none' }}>
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: '85px', borderTop: 'none', borderLeft: 'none' }}>
                    <div className="urdu-text text-[13px] leading-normal mb-1">دوسری ششماہی</div>
                    <div className="text-[13px] font-bold">द्वितीय सत्र श्रेणी</div>
                  </th>
                  <th style={{ ...thStyle, width: '85px', borderTop: 'none' }}>
                    <div className="urdu-text text-[13px] leading-normal mb-1">پہلی ششماہی</div>
                    <div className="text-[13px] font-bold">प्रथम सत्र श्रेणी</div>
                  </th>
                  <th style={{ ...thStyle, textAlign: 'right', paddingRight: '12px', borderTop: 'none' }}>
                    <div className="urdu-text text-[13px] leading-normal mb-1" dir="rtl">مضمون</div>
                    <div className="text-[13px] font-bold">विषय</div>
                  </th>
                  <th style={{ ...thStyle, width: '55px', borderRight: 'none', borderTop: 'none' }}>
                    <div className="urdu-text text-[11px] leading-normal mb-1">نمبر شمار</div>
                    <div className="text-[12px] font-bold">अ. नं.</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {student.marks.slice(0, 10).map((m, i) => (
                  <tr key={m.id}>
                    <td style={{ ...tdStyle, borderLeft: 'none' }} className="text-blue-900 font-bold">{m.term2.grade || '-'}</td>
                    <td style={tdStyle} className="text-blue-900 font-bold">{m.term1.grade || '-'}</td>
                    <td style={{ ...tdStyle, textAlign: 'right', paddingRight: '12px' }}>
                      <span className="urdu-text text-[15px] font-semibold ml-2 inline-block" dir="rtl">{m.nameUrdu}</span>
                      <span className="text-[14px] font-medium text-gray-800">{m.name}</span>
                    </td>
                    <td style={{ ...tdStyle, borderRight: 'none' }}>{i + 1}</td>
                  </tr>
                ))}
                {/* Fill empty rows - total rows capped at 10 */}
                {Array.from({ length: Math.max(0, 10 - student.marks.length) }).map((_, i) => (
                  <tr key={`empty-${i}`}>
                    <td style={{ ...tdStyle, borderLeft: 'none' }}></td>
                    <td style={tdStyle}></td>
                    <td style={tdStyle}></td>
                    <td style={{ ...tdStyle, borderRight: 'none' }}>{student.marks.length + i + 1}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Left: Descriptive Remarks */}
          <div className="w-[35%] flex flex-col">
            <div className="border-b border-black p-1 text-center font-bold">
              <div className="urdu-text text-[16px] leading-normal" dir="rtl">وضاحتی نوٹ</div>
              <div className="text-[13px]">वर्णनात्मक नोंदी</div>
            </div>
            
            {/* Special Progress */}
            <div className="flex-1 border-b border-black flex flex-col justify-between min-h-[95px]">
              <div className="text-center font-bold text-[13px] py-1 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[13px] leading-tight" dir="rtl">خصوصی ترقی</div>
                <div className="text-[12px]">विशेष प्रगती</div>
              </div>
              <div className="flex-1 p-2 text-center text-[14px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.2] overflow-hidden" dir="rtl">
                {student.descriptive.term2.specialProgress || student.descriptive.term1.specialProgress || '-'}
              </div>
            </div>

            {/* Interests */}
            <div className="flex-1 border-b border-black flex flex-col justify-between min-h-[95px]">
              <div className="text-center font-bold text-[13px] py-1 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[13px] leading-tight" dir="rtl">پسند و مشغلہ</div>
                <div className="text-[12px]">आवड / छंद</div>
              </div>
              <div className="flex-1 p-2 text-center text-[14px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.2] overflow-hidden" dir="rtl">
                {student.descriptive.term2.interest || student.descriptive.term1.interest || '-'}
              </div>
            </div>

            {/* Improvement Needed */}
            <div className="flex-1 flex flex-col justify-between min-h-[95px]">
              <div className="text-center font-bold text-[13px] py-1 bg-gray-50 text-blue-900 border-b border-gray-200">
                <div className="urdu-text text-[13px] leading-tight" dir="rtl">اصلاح کی ضرورت</div>
                <div className="text-[12px]">सुधारणा आवश्यक</div>
              </div>
              <div className="flex-1 p-2 text-center text-[14px] flex items-center justify-center urdu-text text-blue-950 font-medium leading-[2.2] overflow-hidden" dir="rtl">
                {student.descriptive.term2.improvement || student.descriptive.term1.improvement || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* Grade Legend Table */}
        <div className="mt-5">
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={{ ...thStyle, backgroundColor: '#fff' }}>गुणांचे वर्गांतर</th>
                {gradeLegend.map((g, i) => (
                  <th key={i} style={{ ...thStyle, fontWeight: 'normal', fontSize: '11px' }}>{g.range}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ ...tdStyle, fontWeight: 'bold' }}>श्रेणी</td>
                {gradeLegend.map((g, i) => (
                  <td key={i} style={{ ...tdStyle, fontWeight: 'bold' }}>{g.grade}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Reopening Info */}
        <div className="mt-4 text-[15px] font-bold border-b border-black pb-1">
          सुटीनंतर शाळा दिनांक &nbsp;&nbsp;&nbsp;&nbsp; / &nbsp;&nbsp;&nbsp;&nbsp; / २०२ &nbsp;&nbsp; रोजी सकाळी &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; वाजता भरेल.
        </div>

        {/* Signatures */}
        <div className="mt-auto flex justify-between items-end pt-8">
          <div className="text-center w-64 border-t border-black pt-1">
            <div className="urdu-text text-[16px] leading-normal font-medium">کلاس ٹیچر</div>
            <div className="font-bold text-[16px]">वर्ग शिक्षक</div>
          </div>
          <div className="text-center w-64 border-t border-black pt-1">
            <div className="urdu-text text-[16px] leading-normal font-medium">ہیڈ ماسٹر</div>
            <div className="font-bold text-[16px]">मुख्याध्यापक</div>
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
