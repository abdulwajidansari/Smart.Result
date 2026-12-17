import React from 'react';
import { Student } from '../types';
import { getSchoolSettings } from '../services/storage';

interface FinalReportCardTemplateProps {
  student: Student;
  id?: string;
}

const GRADE_ROWS = [
  { grade: 'A-1', range: '91% to 100%' },
  { grade: 'A-2', range: '81% to 90%' },
  { grade: 'B-1', range: '71% to 80%' },
  { grade: 'B-2', range: '61% to 70%' },
  { grade: 'C-1', range: '51% to 60%' },
  { grade: 'C-2', range: '41% to 50%' },
  { grade: 'D', range: '33% to 40%' },
  { grade: 'E-1', range: '21% to 32%' },
  { grade: 'E-2', range: '20% to below' },
];

const INSTRUCTIONS_URDU = [
  'سرپرستوں کا بلانے پر اسکول آنا لازمی ہے۔',
  'غیر حاضری کی تحریری اطلاع دیں۔',
  'بچے کی مکمل صفائی پر توجہ دیجیئے، یونیفارم کی پابندی ضروری ہے۔',
  'روزانہ اپنی نگرانی میں ہوم ورک کرائیے۔',
  'سرپرست حضرات اپنے بچوں کی تعلیم و کردار کی نگرانی کرتے رہیں۔',
  'بچے کے اندر اچھے اوصاف پیدا کیجیئے تا کہ بڑوں کا احترام کر سکیں۔',
  'اپنے بچے کا آدھار کارڈ بنوائیں اور خون کا گروپ جانچ لیں۔',
];

const FinalReportCardTemplate: React.FC<FinalReportCardTemplateProps> = ({ student, id }) => {
  const settings = getSchoolSettings();
  const schoolNameUrdu =
    settings.schoolNameUrdu ||
    settings.schoolName ||
    'میونسپل کارپوریشن اُردو اسکول نمبر ۲۷ مالیگاؤں ضلع ناسک';
  const academicYear = settings.academicYear || '2025-2026';

  const pageStyle: React.CSSProperties = {
    width: '297mm',
    minWidth: '297mm',
    maxWidth: '297mm',
    height: '210mm',
    minHeight: '210mm',
    flexShrink: 0,
    backgroundColor: 'white',
    margin: '0 auto',
    boxSizing: 'border-box',
    padding: '8mm',
    display: 'flex',
    flexDirection: 'row',
    gap: '10mm',
    color: 'black',
    fontFamily: "'Inter', 'Noto Sans Devanagari', 'Noto Nastaliq Urdu', 'Gulzar', sans-serif",
    overflow: 'hidden',
    direction: 'ltr',
    position: 'relative',
  };

  // Attendance covers June..April (11 months), rendered right-to-left (April on left -> June on right)
  const attendanceMonths = (student.attendance || []).slice(0, 11);
  const rtlMonths = [...attendanceMonths].reverse();

  const formatStat = (val: string | undefined, unit: string) => {
    if (!val) return '-';
    return val.toLowerCase().includes(unit.toLowerCase()) ? val : `${val}${unit}`;
  };

  const renderInfoRow = (
    enLabel: string,
    value: string,
    urLabel: string,
    valueClassName: string = 'text-black font-bold text-[12px]'
  ) => (
    <div className="flex items-end justify-between gap-2 px-3 py-1" dir="ltr">
      <span className="text-[10.5px] font-bold tracking-tight text-black whitespace-nowrap shrink-0">
        {enLabel}
      </span>
      <div className={`flex-1 text-center border-b border-black pb-0.5 min-h-[18px] leading-snug ${valueClassName}`}>
        {value || '-'}
      </div>
      <span className="urdu-text text-[11.5px] font-bold text-black whitespace-nowrap shrink-0 leading-[1.8]" dir="rtl">
        {urLabel}
      </span>
    </div>
  );

  const renderTermPanel = (termKey: 'term1' | 'term2') => {
    const isTerm1 = termKey === 'term1';
    const desc = isTerm1 ? student.descriptive.term1 : student.descriptive.term2;
    const subjects = student.marks.slice(0, 9);

    return (
      <div className="w-1/2 h-full border-[1.5px] border-black flex flex-col bg-white" dir="ltr">
        {/* Top Semester Header */}
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-black bg-white">
          <span className="text-[16px] font-bold text-black">
            {isTerm1 ? 'प्रथम सत्र' : 'द्वितीय सत्र'}
          </span>
          <span className="urdu-text text-[15px] font-bold text-black leading-[1.8]" dir="rtl">
            تشکیلی و تکمیلی قدر پیمائی
          </span>
          <span className="urdu-text text-[14px] font-bold text-black leading-[1.8]" dir="rtl">
            {isTerm1 ? 'میقات اول' : 'میقات دوم'}
          </span>
        </div>

        {/* Column Headers */}
        <div className="flex border-b border-black text-center font-bold">
          <div className="w-[56%] border-r border-black py-1 bg-white flex items-center justify-center">
            <span className="urdu-text text-[12px] leading-[1.8]" dir="rtl">لفظی اندراج</span>
          </div>
          <div
            className="w-[13%] border-r border-black py-1 flex items-center justify-center"
            style={{ backgroundColor: '#cda0a0' }}
          >
            <span className="urdu-text text-[12px] leading-[1.8]" dir="rtl">گریڈ</span>
          </div>
          <div
            className="w-[31%] py-1 flex items-center justify-center"
            style={{ backgroundColor: '#d9ccb2' }}
          >
            <span className="urdu-text text-[12px] leading-[1.8]" dir="rtl">مضامین</span>
          </div>
        </div>

        {/* Main 9-Row Body + Merged Descriptive Column */}
        <div className="flex-1 flex border-b border-black min-h-0">
          {/* Left: 3 Descriptive Sections */}
          <div className="w-[56%] border-r border-black flex flex-col">
            <div
              className="border-b border-black px-2 py-1 text-center font-bold"
              style={{ backgroundColor: '#dcebf7' }}
            >
              <div className="urdu-text text-[11.5px] leading-[1.8]" dir="rtl">
                ترقی کے قابلِ ذکر مخصوص نکات
              </div>
            </div>
            <div className="flex-1 border-b border-black px-2 py-1 flex items-center justify-center text-center">
              <span className="urdu-text text-[12px] leading-[1.9] text-black" dir="rtl">
                {desc.specialProgress || '-'}
              </span>
            </div>

            <div
              className="border-b border-black px-2 py-1 text-center font-bold"
              style={{ backgroundColor: '#dcebf7' }}
            >
              <div className="urdu-text text-[11.5px] leading-[1.8]" dir="rtl">
                دلچسپی / رغبت (شوق)
              </div>
            </div>
            <div className="flex-1 border-b border-black px-2 py-1 flex items-center justify-center text-center">
              <span className="urdu-text text-[12px] leading-[1.9] text-black" dir="rtl">
                {desc.interest || '-'}
              </span>
            </div>

            <div
              className="border-b border-black px-2 py-1 text-center font-bold"
              style={{ backgroundColor: '#dcebf7' }}
            >
              <div className="urdu-text text-[11.5px] leading-[1.8]" dir="rtl">
                ضروری اصلاح
              </div>
            </div>
            <div className="flex-1 px-2 py-1 flex items-center justify-center text-center">
              <span className="urdu-text text-[12px] leading-[1.9] text-black" dir="rtl">
                {desc.improvement || '-'}
              </span>
            </div>
          </div>

          {/* Right: 9 Subject Rows with Grade */}
          <div className="w-[44%] flex flex-col">
            {subjects.map((m, idx) => {
              const termData = isTerm1 ? m.term1 : m.term2;
              return (
                <div
                  key={m.id || idx}
                  className="flex-1 flex border-b border-black last:border-b-0 min-h-0"
                >
                  <div
                    className="w-[29.5%] border-r border-black flex items-center justify-center font-bold text-[12px]"
                    style={{ backgroundColor: '#f3e4e6' }}
                  >
                    {termData.grade || '-'}
                  </div>
                  <div
                    className="w-[70.5%] flex items-center justify-center px-1.5 text-center"
                    style={{ backgroundColor: '#e4ede9' }}
                  >
                    <span className="urdu-text text-[11.5px] font-semibold leading-[1.75] whitespace-nowrap" dir="rtl">
                      {m.nameUrdu}
                    </span>
                  </div>
                </div>
              );
            })}
            {Array.from({ length: Math.max(0, 9 - subjects.length) }).map((_, idx) => (
              <div
                key={`empty-sub-${idx}`}
                className="flex-1 flex border-b border-black last:border-b-0 min-h-0"
              >
                <div
                  className="w-[29.5%] border-r border-black flex items-center justify-center"
                  style={{ backgroundColor: '#f3e4e6' }}
                />
                <div
                  className="w-[70.5%] flex items-center justify-center"
                  style={{ backgroundColor: '#e4ede9' }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Footer: Reopening & Signatures */}
        <div className="px-3 pt-2 pb-1.5 flex flex-col justify-between min-h-[78px]">
          <div className="flex items-center justify-center gap-2 urdu-text text-[12px] leading-[1.8]" dir="rtl">
            <span>اسکول دوبارہ</span>
            <span className="inline-block border border-black px-4 py-0.5 min-w-[70px] text-center font-bold text-[12px] bg-white urdu-text leading-[1.6]" dir="auto">
              {isTerm1 ? '9 نومبر' : student.reopeningDate || '15 جون'}
            </span>
            <span>کو جاری ہوگا۔</span>
          </div>

          <div className="flex items-end justify-between text-[11px] font-bold pt-4">
            <span>Parent's Sign :-</span>
            <span>{isTerm1 ? "Class Teacher's Sign" : ''}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div id={id || `final-report-card-${student.id}`} className="final-report-wrapper flex flex-col gap-6" dir="ltr">
      {/* PAGE 1: Left (Student Profile) + Right (Attendance, Grades, Instructions) */}
      <div className="a4-landscape-page shadow-lg" style={pageStyle} dir="ltr">
        {/* LEFT HALF: Cover / Student Profile */}
        <div className="w-1/2 h-full border-[1.5px] border-black flex flex-col bg-white" dir="ltr">
          {/* School Name Urdu Banner */}
          <div
            className="border-b border-black px-3 py-1.5 text-center"
            style={{ backgroundColor: '#fbd5b5' }}
          >
            <div className="urdu-text text-[15px] font-bold text-black leading-[1.9]" dir="rtl">
              {schoolNameUrdu}
            </div>
          </div>

          {/* Bilingual Title Split */}
          <div className="flex border-b border-black">
            <div
              className="w-1/2 border-r border-black py-1.5 text-center flex items-center justify-center"
              style={{ backgroundColor: '#7f1d1d' }}
            >
              <span className="text-[20px] font-bold text-white leading-tight">
                प्रगती पत्रक
              </span>
            </div>
            <div
              className="w-1/2 py-1.5 text-center flex items-center justify-center"
              style={{ backgroundColor: '#86d3dc' }}
            >
              <span className="urdu-text text-[17px] font-bold text-black leading-[1.8]" dir="rtl">
                تعلیمی رپورٹ
              </span>
            </div>
          </div>

          {/* Academic Year */}
          <div className="border-b-2 border-black py-1 text-center bg-white">
            <span className="urdu-text text-[14px] font-bold text-black leading-[1.85]" dir="rtl">
              برائے تعلیمی سال {academicYear}
            </span>
          </div>

          {/* Student Details */}
          <div className="flex-1 flex flex-col justify-evenly py-1">
            {renderInfoRow('AADHAR NO.:-', student.aadharNo || '-', 'آدھار کارڈ نمبر')}
            {renderInfoRow("STUDENT'S SARAL ID :-", student.panId || '-', 'سرل آئی ڈی')}
            {renderInfoRow(
              'NAME:-',
              student.name || '-',
              'طالب علم / طالبہ کا نام',
              'urdu-text text-[15px] font-bold text-[#991b1b] leading-[1.85]'
            )}

            {/* Roll No, Division, Class */}
            <div className="flex items-end justify-between gap-2 px-3 py-1" dir="ltr">
              <div className="flex items-end gap-1.5 flex-1">
                <span className="text-[10.5px] font-bold whitespace-nowrap">ROLL NO.:-</span>
                <span className="flex-1 text-center border-b border-black font-bold text-[13px] pb-0.5">
                  {student.rollNo || '-'}
                </span>
              </div>
              <div className="flex items-end gap-1.5 flex-1">
                <span className="flex-1 text-center border-b border-black font-bold text-[12px] pb-0.5">
                  {student.division || '-'}
                </span>
                <span className="urdu-text text-[11px] font-bold whitespace-nowrap leading-[1.8]" dir="rtl">
                  فریق:-
                </span>
              </div>
              <div className="flex items-end gap-1.5 flex-1">
                <span className="flex-1 text-center border-b border-black urdu-text font-bold text-[12px] pb-0.5 leading-[1.8]" dir="rtl">
                  {student.class || '-'}
                </span>
                <span className="urdu-text text-[11px] font-bold whitespace-nowrap leading-[1.8]" dir="rtl">
                  جماعت :-
                </span>
              </div>
            </div>

            {/* GR No & DOB */}
            <div className="flex items-end justify-between gap-3 px-3 py-1" dir="ltr">
              <div className="flex items-end gap-2 flex-1">
                <span className="text-[10.5px] font-bold whitespace-nowrap">G.R.NO.</span>
                <span className="flex-1 text-center border-b border-black font-bold text-[14px] text-[#991b1b] pb-0.5">
                  {student.grNo || '-'}
                </span>
              </div>
              <div className="flex items-end gap-2 flex-1">
                <span className="flex-1 text-center border-b border-black font-bold text-[12px] pb-0.5">
                  {student.dob || '-'}
                </span>
                <span className="urdu-text text-[11px] font-bold whitespace-nowrap leading-[1.8]" dir="rtl">
                  تاریخ پیدائش :-
                </span>
              </div>
            </div>

            {renderInfoRow(
              "FATHER'S NAME:-",
              student.fatherName || '-',
              'والد کا نام :-',
              'urdu-text text-[12.5px] font-semibold text-black leading-[1.8]'
            )}
            {renderInfoRow(
              "MOTHER'S NAME:-",
              student.motherName || '-',
              'والدہ کا نام :-',
              'urdu-text text-[12.5px] font-semibold text-black leading-[1.8]'
            )}

            {/* Medium & Mother Tongue */}
            <div className="flex items-end justify-between gap-2 px-3 py-1" dir="ltr">
              <div className="flex items-end gap-1.5 flex-1">
                <span className="text-[10.5px] font-bold whitespace-nowrap">MEDIUM :</span>
                <span className="flex-1 text-center border-b border-black urdu-text font-bold text-[12px] pb-0.5 leading-[1.8]" dir="rtl">
                  {student.medium || 'اردو'}
                </span>
              </div>
              <span className="urdu-text text-[11px] font-bold whitespace-nowrap leading-[1.8]" dir="rtl">
                میڈیم :-
              </span>
              <div className="flex items-end gap-1.5 flex-1">
                <span className="flex-1 text-center border-b border-black urdu-text font-bold text-[12px] pb-0.5 leading-[1.8]" dir="rtl">
                  {student.motherTongue || 'اردو'}
                </span>
                <span className="urdu-text text-[11px] font-bold whitespace-nowrap leading-[1.8]" dir="rtl">
                  مادری زبان :-
                </span>
              </div>
            </div>

            {renderInfoRow(
              'ADDRESS',
              student.address || '-',
              'پتہ :-',
              'urdu-text text-[12px] font-medium text-black leading-[1.8]'
            )}
            {renderInfoRow('MOBILE NO.:-', student.mobile || '-', 'موبائل نمبر :-')}
          </div>

          {/* Physical Stats Table (2 Rows: Term 1 & Term 2) */}
          <div className="border-t-2 border-black text-[11px] font-bold">
            {[
              { label: 'میقات اول', data: student.physical1 },
              { label: 'میقات دوم', data: student.physical2 },
            ].map((row, idx) => (
              <div key={idx} className="grid grid-cols-7 border-b border-black last:border-b-0 h-[26px]">
                <div className="border-r border-black flex items-center justify-center bg-white">
                  {row.data?.age || '-'}
                </div>
                <div
                  className="border-r border-black flex items-center justify-center urdu-text leading-[1.7]"
                  style={{ backgroundColor: '#f4cccc' }}
                  dir="rtl"
                >
                  عمر
                </div>
                <div className="border-r border-black flex items-center justify-center bg-white">
                  {formatStat(row.data?.height, 'Cm')}
                </div>
                <div
                  className="border-r border-black flex items-center justify-center urdu-text leading-[1.7]"
                  style={{ backgroundColor: '#fff2cc' }}
                  dir="rtl"
                >
                  اونچائی
                </div>
                <div className="border-r border-black flex items-center justify-center bg-white">
                  {formatStat(row.data?.weight, 'kg')}
                </div>
                <div
                  className="border-r border-black flex items-center justify-center urdu-text leading-[1.7]"
                  style={{ backgroundColor: '#d9ead3' }}
                  dir="rtl"
                >
                  وزن
                </div>
                <div
                  className="flex items-center justify-center urdu-text leading-[1.7]"
                  style={{ backgroundColor: '#f4cccc' }}
                  dir="rtl"
                >
                  {row.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT HALF: Attendance + Grade Legend + Instructions */}
        <div className="w-1/2 h-full border-[1.5px] border-black flex flex-col bg-white" dir="ltr">
          {/* Top Attendance Banner */}
          <div className="flex border-b border-black">
            <div
              className="w-[78%] border-r border-black py-1.5 text-center flex items-center justify-center"
              style={{ backgroundColor: '#e07b39' }}
            >
              <span className="urdu-text text-[14px] font-bold text-white leading-[1.8]" dir="rtl">
                برائے تعلیمی سال {academicYear}
              </span>
            </div>
            <div
              className="w-[22%] py-1.5 text-center flex items-center justify-center"
              style={{ backgroundColor: '#fbd5b5' }}
            >
              <span className="urdu-text text-[14px] font-bold text-black leading-[1.8]" dir="rtl">
                حاضری
              </span>
            </div>
          </div>

          {/* Attendance Table (11 Months RTL + Label Column) */}
          <table className="w-full border-collapse text-center text-[10px]" dir="ltr">
            <thead>
              <tr style={{ height: '52px' }}>
                {rtlMonths.map((att, idx) => (
                  <th
                    key={idx}
                    className="border-b border-r border-black p-0.5 align-middle font-bold"
                    style={{ backgroundColor: '#a8d8ea', width: '7%' }}
                  >
                    <div
                      className="urdu-text text-[9.5px] leading-[1.4] mx-auto"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', maxHeight: '48px' }}
                      dir="rtl"
                    >
                      {att.monthUrdu}
                    </div>
                  </th>
                ))}
                <th
                  className="border-b border-black p-1 font-bold"
                  style={{ backgroundColor: '#fbd5b5', width: '23%' }}
                >
                  <span className="urdu-text text-[11px] leading-[1.8]" dir="rtl">مہینے</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ height: '24px' }}>
                {rtlMonths.map((att, idx) => (
                  <td key={idx} className="border-b border-r border-black font-bold text-[11px]">
                    {att.workingDays ?? 0}
                  </td>
                ))}
                <td className="border-b border-black px-1 font-bold">
                  <span className="urdu-text text-[10.5px] leading-[1.8]" dir="rtl">اسکول جاری دن</span>
                </td>
              </tr>
              <tr style={{ height: '24px' }}>
                {rtlMonths.map((att, idx) => (
                  <td key={idx} className="border-b border-r border-black font-bold text-[11px]">
                    {att.presentDays ?? 0}
                  </td>
                ))}
                <td className="border-b border-black px-1 font-bold">
                  <span className="urdu-text text-[10.5px] leading-[1.8]" dir="rtl">حاضر دن</span>
                </td>
              </tr>
              {['دستخط کلاس ٹیچر', 'دستخط سرپرست', 'دستخط ہیڈ ماسٹر'].map((signLabel, rIdx) => (
                <tr key={rIdx} style={{ height: '24px' }}>
                  {rtlMonths.map((_, idx) => (
                    <td key={idx} className="border-b border-r border-black" />
                  ))}
                  <td className="border-b border-black px-1 font-semibold">
                    <span className="urdu-text text-[10px] leading-[1.8]" dir="rtl">{signLabel}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Bottom Split: Grade Legend (Left) + Instructions (Right) */}
          <div className="flex-1 flex min-h-0">
            {/* Grade Legend Table */}
            <div className="w-[38%] border-r border-black flex flex-col">
              <div
                className="border-b border-black py-1 text-center font-bold"
                style={{ backgroundColor: '#cda0a0' }}
              >
                <span className="urdu-text text-[12px] leading-[1.8]" dir="rtl">درجہ بندی کا جدول</span>
              </div>
              <div className="flex border-b border-black text-[10.5px] font-bold">
                <div
                  className="w-[36%] border-r border-black py-0.5 text-center"
                  style={{ backgroundColor: '#cda0a0' }}
                >
                  Grade
                </div>
                <div className="w-[64%] py-0.5 text-center bg-white" />
              </div>
              <div className="flex-1 flex flex-col">
                {GRADE_ROWS.map((g) => (
                  <div key={g.grade} className="flex-1 flex border-b border-black last:border-b-0 text-[10.5px]">
                    <div
                      className="w-[36%] border-r border-black flex items-center justify-center font-bold"
                      style={{ backgroundColor: '#f3e4e6' }}
                    >
                      {g.grade}
                    </div>
                    <div className="w-[64%] flex items-center justify-center font-medium bg-white">
                      {g.range}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Instructions & Headmaster Stamp */}
            <div className="w-[62%] p-2.5 flex flex-col justify-between bg-white">
              <div>
                <div className="text-center font-bold mb-1">
                  <span className="urdu-text text-[13px] leading-[1.8]" dir="rtl">ہدایات</span>
                </div>
                <ul className="space-y-0.5 text-right pr-1" dir="rtl">
                  {INSTRUCTIONS_URDU.map((line, idx) => (
                    <li key={idx} className="urdu-text text-[10.5px] leading-[1.85] text-black flex items-start gap-1">
                      <span>•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-center pt-1">
                <div className="urdu-text text-[11px] font-bold leading-[1.7]" dir="rtl">
                  ہیڈ ماسٹر
                </div>
                <div className="urdu-text text-[9.5px] font-medium leading-[1.7]" dir="rtl">
                  {schoolNameUrdu}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PAGE 2: Left (Term 2 / میقات دوم) + Right (Term 1 / میقات اول) */}
      <div className="a4-landscape-page shadow-lg" style={pageStyle} dir="ltr">
        {renderTermPanel('term2')}
        {renderTermPanel('term1')}
      </div>
    </div>
  );
};

export default FinalReportCardTemplate;
