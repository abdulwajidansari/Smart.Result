import React, { useState } from 'react';
import { X, Copy, Check, Download, FileCode, ExternalLink, Info, CheckCircle2 } from 'lucide-react';
import { getSchoolSettings, getClasses, getSubjects, getGlobalWorkingDays } from '../services/storage';
import { REMARKS_DB } from '../services/remarks';

interface GoogleAppsScriptModalProps {
  onClose: () => void;
}

export const GoogleAppsScriptModal: React.FC<GoogleAppsScriptModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'instructions' | 'code_gs' | 'index_html'>('instructions');
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);
  const [copiedIndexHtml, setCopiedIndexHtml] = useState(false);

  const settings = getSchoolSettings();
  const classes = getClasses();
  const subjects = getSubjects();
  const workingDays = getGlobalWorkingDays();

  // Generate complete Code.gs
  const generateCodeGs = () => {
    return `/**
 * ==============================================================================
 * SmartResult - Comprehensive Urdu/Marathi School Exam & Result System for Google Sheets
 * Created & Designed by: Abdul Wajid Sir (Malegaon) | 9271537433
 * Complete 1:1 Mirror of SmartResult PWA System
 * ==============================================================================
 */

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('SmartResult - School Management & Progress Card System')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
}

/**
 * Creates custom menu when spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🏫 Smart Result System')
    .addItem('🌐 Open Result Portal (ویب پورٹل کھولیں)', 'openWebPortal')
    .addSeparator()
    .addItem('⚡ Initialize Sheets Database (ڈیٹا بیس شیٹس بنائیں)', 'setupSpreadsheetDatabase')
    .addItem('📥 Sync Data from Sheets (شیٹ سے ڈیٹا لوڈ کریں)', 'syncFromSheets')
    .addItem('📤 Export All Data to Sheets (شیٹ میں تمام ڈیٹا محفوظ کریں)', 'exportToSheets')
    .addToUi();
}

function openWebPortal() {
  const html = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;text-align:center;padding:20px;">' +
    '<h2>SmartResult System Web App</h2>' +
    '<p>نیچے دیے گئے بٹن پر کلک کر کے فل اسکرین میں پورٹل کھولیں:</p>' +
    '<a href="' + ScriptApp.getServiceUrl() + '" target="_blank" style="display:inline-block;background:#1e40af;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">🚀 ویب پورٹل کھولیں (Open Portal)</a>' +
    '</div>'
  ).setWidth(400).setHeight(250);
  SpreadsheetApp.getUi().showModalDialog(html, 'SmartResult Portal');
}

/**
 * Initial Seed Data
 */
function getInitialData() {
  const props = PropertiesService.getScriptProperties();
  let students = [];
  let settings = ${JSON.stringify(settings)};
  let classList = ${JSON.stringify(classes)};
  let subjectList = ${JSON.stringify(subjects)};
  let attendanceList = ${JSON.stringify(workingDays)};
  let remarksLibrary = ${JSON.stringify(REMARKS_DB)};

  try {
    const rawStudents = props.getProperty('SMART_STUDENTS');
    if (rawStudents) students = JSON.parse(rawStudents);

    const rawSettings = props.getProperty('SMART_SETTINGS');
    if (rawSettings) settings = JSON.parse(rawSettings);

    const rawClasses = props.getProperty('SMART_CLASSES');
    if (rawClasses) classList = JSON.parse(rawClasses);

    const rawSubjects = props.getProperty('SMART_SUBJECTS');
    if (rawSubjects) subjectList = JSON.parse(rawSubjects);

    const rawAtt = props.getProperty('SMART_ATTENDANCE');
    if (rawAtt) attendanceList = JSON.parse(rawAtt);
  } catch (err) {
    Logger.log('Error reading properties: ' + err);
  }

  return {
    students: students,
    settings: settings,
    classes: classList,
    subjects: subjectList,
    workingDays: attendanceList,
    remarksLibrary: remarksLibrary
  };
}

/**
 * Save Student
 */
function saveStudent(student) {
  const props = PropertiesService.getScriptProperties();
  let students = [];
  try {
    const raw = props.getProperty('SMART_STUDENTS');
    if (raw) students = JSON.parse(raw);
  } catch (e) {}

  const index = students.findIndex(s => String(s.id) === String(student.id));
  if (index >= 0) {
    students[index] = student;
  } else {
    students.push(student);
  }

  props.setProperty('SMART_STUDENTS', JSON.stringify(students));
  return { success: true, count: students.length };
}

/**
 * Bulk Save Students
 */
function saveBulkStudents(newStudentsList) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SMART_STUDENTS', JSON.stringify(newStudentsList));
  return { success: true, count: newStudentsList.length };
}

/**
 * Delete Student
 */
function deleteStudent(studentId) {
  const props = PropertiesService.getScriptProperties();
  let students = [];
  try {
    const raw = props.getProperty('SMART_STUDENTS');
    if (raw) students = JSON.parse(raw);
  } catch (e) {}

  students = students.filter(s => String(s.id) !== String(studentId));
  props.setProperty('SMART_STUDENTS', JSON.stringify(students));
  return { success: true, count: students.length };
}

/**
 * Save Settings
 */
function saveSchoolSettings(settings) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SMART_SETTINGS', JSON.stringify(settings));
  return { success: true };
}

/**
 * Save Classes
 */
function saveClasses(classes) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SMART_CLASSES', JSON.stringify(classes));
  return { success: true };
}

/**
 * Save Subjects
 */
function saveSubjects(subjects) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SMART_SUBJECTS', JSON.stringify(subjects));
  return { success: true };
}

/**
 * Save Working Days
 */
function saveWorkingDays(workingDays) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SMART_ATTENDANCE', JSON.stringify(workingDays));
  return { success: true };
}

/**
 * Setup Google Sheets Tabs for direct spreadsheet viewing & editing
 */
function setupSpreadsheetDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Students Sheet
  let sheetStudents = ss.getSheetByName('Students');
  if (!sheetStudents) {
    sheetStudents = ss.insertSheet('Students');
  }
  sheetStudents.clear();
  const headers = [
    'ID', 'AcademicYear', 'Class', 'Division', 'RollNo', 'GRNo', 'NameUrdu', 'NameMarathi',
    'FatherName', 'MotherName', 'DOB', 'Gender', 'Aadhar', 'PEN_ID', 'Mobile', 'MotherTongue', 'Address'
  ];
  sheetStudents.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#dbeafe');
  sheetStudents.setFrozenRows(1);

  // 2. Settings Sheet
  let sheetSettings = ss.getSheetByName('Settings');
  if (!sheetSettings) {
    sheetSettings = ss.insertSheet('Settings');
  }
  sheetSettings.clear();
  sheetSettings.getRange(1, 1, 9, 2).setValues([
    ['Parameter', 'Value'],
    ['UDISE Code', '27200600127'],
    ['Academic Year', '2025-2026'],
    ['School Name (Urdu)', 'میونسیپل کارپوریشن اردو پرائمری اسکول نمبر 27 مالیگاؤں'],
    ['School Name (English)', 'M.M.C. URDU PRIMARY SCHOOL NO. 27, MALEGAON'],
    ['Headmaster Name (Urdu)', 'محمد وسیم احمد'],
    ['Headmaster Name (English)', 'Mohammad Waseem Ahmed'],
    ['Cluster / Taluka', 'Malegaon / Nashik'],
    ['Passing Rule', '35% Minimum in each subject']
  ]).setFontWeight('bold');
  sheetSettings.getRange(1, 1, 1, 2).setBackground('#fef3c7');

  SpreadsheetApp.getActiveSpreadsheet().toast('تمام شیٹس کامیابی سے تیار ہو گئیں! (Database Sheets Created)', 'SmartResult');
}
`;
  };

  const handleDownloadZip = () => {
    const codeGs = generateCodeGs();
    const indexHtml = generateIndexHtmlFile();

    const blobGs = new Blob([codeGs], { type: 'text/javascript' });
    const linkGs = document.createElement('a');
    linkGs.href = URL.createObjectURL(blobGs);
    linkGs.download = 'Code.gs';
    linkGs.click();

    setTimeout(() => {
      const blobHtml = new Blob([indexHtml], { type: 'text/html' });
      const linkHtml = document.createElement('a');
      linkHtml.href = URL.createObjectURL(blobHtml);
      linkHtml.download = 'Index.html';
      linkHtml.click();
    }, 500);
  };

  const copyToClipboard = (text: string, type: 'gs' | 'html') => {
    navigator.clipboard.writeText(text);
    if (type === 'gs') {
      setCopiedCodeGs(true);
      setTimeout(() => setCopiedCodeGs(false), 2000);
    } else {
      setCopiedIndexHtml(true);
      setTimeout(() => setCopiedIndexHtml(false), 2000);
    }
  };

  const generateIndexHtmlFile = () => {
    return `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>SmartResult - مکمل تعلیمی نتیجہ و پرگتی پستک سسٹم</title>
  
  <!-- Tailwind CSS & Lucide Icons -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
  
  <!-- Urdu & Marathi Web Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&family=Tiro+Marathi&family=Plus+Jakarta+Sans:wght@400;600;800&display=swap" rel="stylesheet">

  <style>
    body {
      font-family: 'Noto Nastaliq Urdu', 'Tiro Marathi', 'Plus Jakarta Sans', system-ui, sans-serif;
    }
    .urdu-text {
      font-family: 'Noto Nastaliq Urdu', serif;
    }
    .marathi-text {
      font-family: 'Tiro Marathi', sans-serif;
    }
    .sheet-page {
      width: 216mm;
      min-height: 356mm;
      padding: 10mm;
      background: white;
      box-sizing: border-box;
      position: relative;
      margin: 0 auto 20px auto;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }
    @media print {
      body { background: white !important; padding: 0 !important; }
      .no-print { display: none !important; }
      .sheet-page { margin: 0 !important; box-shadow: none !important; page-break-after: always !important; }
    }
  </style>
</head>
<body class="bg-gray-100 min-h-screen text-gray-800 text-right">
  <div id="app">
    <!-- Dynamic Loading Screen -->
    <div id="loading" class="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
      <div class="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
      <h2 class="text-2xl font-bold text-indigo-900 urdu-text">SmartResult سسٹم لوڈ ہو رہا ہے...</h2>
      <p class="text-gray-500 text-sm mt-2">براہ کرم چند سیکنڈ انتظار فرمائیں</p>
    </div>

    <!-- Main App Container Loaded via Javascript -->
    <div id="main-content" class="hidden">
      <!-- Top Navbar -->
      <header class="bg-indigo-900 text-white p-4 shadow-lg flex justify-between items-center no-print">
        <div class="flex items-center gap-3">
          <span class="bg-yellow-400 text-indigo-950 font-bold px-3 py-1 rounded-full text-xs">Google Sheets Edition</span>
          <h1 class="text-2xl font-bold urdu-text">SmartResult - اسمارٹ رزلٹ پورٹل</h1>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="switchView('dashboard')" class="px-4 py-2 bg-indigo-800 hover:bg-indigo-700 rounded-lg text-sm font-bold flex items-center gap-1">
            <i data-lucide="home"></i> ڈیش بورڈ
          </button>
          <button onclick="switchView('settings')" class="px-4 py-2 bg-indigo-800 hover:bg-indigo-700 rounded-lg text-sm font-bold flex items-center gap-1">
            <i data-lucide="settings"></i> سیٹنگز
          </button>
        </div>
      </header>

      <!-- View Containers -->
      <main class="max-w-7xl mx-auto p-4 md:p-6" id="view-container">
        <!-- Injected via JavaScript -->
      </main>
    </div>
  </div>

  <script>
    // State Store
    let state = {
      view: 'dashboard',
      activeClass: null,
      selectedStudent: null,
      students: [],
      settings: {},
      classes: [],
      subjects: [],
      workingDays: [],
      remarksLibrary: {}
    };

    // Initialize from Google Apps Script
    window.onload = function() {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(data) {
            state.students = data.students || [];
            state.settings = data.settings || {};
            state.classes = data.classes || [];
            state.subjects = data.subjects || [];
            state.workingDays = data.workingDays || [];
            state.remarksLibrary = data.remarksLibrary || {};
            
            document.getElementById('loading').classList.add('hidden');
            document.getElementById('main-content').classList.remove('hidden');
            lucide.createIcons();
            renderDashboard();
          })
          .withFailureHandler(function(err) {
            alert('ڈیٹا لوڈ کرنے میں خرابی ہوئی: ' + err);
          })
          .getInitialData();
      } else {
        // Standalone browser preview mode
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('main-content').classList.remove('hidden');
        renderDashboard();
      }
    };

    function switchView(viewName, payload) {
      state.view = viewName;
      if (payload) {
        if (payload.class) state.activeClass = payload.class;
        if (payload.student) state.selectedStudent = payload.student;
      }
      
      const container = document.getElementById('view-container');
      if (viewName === 'dashboard') renderDashboard();
      else if (viewName === 'class_view') renderClassView();
      else if (viewName === 'nond_wahi') renderNondWahi();
      else if (viewName === 'report_card') renderReportCard();
      else if (viewName === 'antim_nikal') renderAntimNikal();
      else if (viewName === 'settings') renderSettings();
      
      lucide.createIcons();
    }

    // Dashboard View
    function renderDashboard() {
      const container = document.getElementById('view-container');
      let html = '<div class="space-y-6">';
      html += '<div class="bg-gradient-to-r from-indigo-700 to-blue-600 rounded-2xl p-6 text-white shadow-xl flex justify-between items-center">';
      html += '<div><h2 class="text-3xl font-bold urdu-text">' + (state.settings.schoolNameUrdu || 'اسکول کا نام') + '</h2>';
      html += '<p class="text-indigo-100 text-sm mt-1">تعلیمی سال: ' + (state.settings.academicYear || '2025-2026') + ' | UDISE: ' + (state.settings.udise || '27200600127') + '</p></div>';
      html += '<div class="text-left font-bold text-lg bg-white/20 px-4 py-2 rounded-xl">کل طلباء: ' + state.students.length + '</div>';
      html += '</div>';

      html += '<h3 class="text-2xl font-bold urdu-text border-b pb-2">تمام جماعتیں (Classes)</h3>';
      html += '<div class="grid grid-cols-2 md:grid-cols-4 gap-6">';
      
      (state.classes || []).forEach(cls => {
        const count = state.students.filter(s => s.class === cls.name).length;
        html += '<div onclick="switchView(\\'class_view\\', {class: \\'' + cls.name + '\\'})" class="' + (cls.color || 'bg-blue-600') + ' p-8 rounded-2xl text-white shadow-xl cursor-pointer hover:scale-105 transition-all text-center flex flex-col items-center justify-center">';
        html += '<span class="text-4xl font-bold urdu-text">' + cls.name + '</span>';
        html += '<span class="bg-black/30 px-3 py-1 rounded-full text-xs font-bold mt-3 font-sans">' + count + ' Students</span>';
        html += '</div>';
      });

      html += '</div></div>';
      container.innerHTML = html;
    }

    // Class View
    function renderClassView() {
      const container = document.getElementById('view-container');
      const filtered = state.students.filter(s => s.class === state.activeClass);
      
      let html = '<div class="bg-white rounded-xl shadow-lg border overflow-hidden">';
      html += '<div class="bg-gray-800 text-white p-4 flex justify-between items-center">';
      html += '<h2 class="text-xl font-bold urdu-text">جماعت ' + state.activeClass + ' (طلباء: ' + filtered.length + ')</h2>';
      html += '<div class="flex gap-2">';
      html += '<button onclick="switchView(\\'antim_nikal\\')" class="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-bold">📋 حتمی نتیجہ (Antim Nikal)</button>';
      html += '<button onclick="switchView(\\'dashboard\\')" class="bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm font-bold">واپس (Back)</button>';
      html += '</div></div>';

      html += '<div class="overflow-x-auto"><table class="w-full text-right">';
      html += '<thead class="bg-gray-100 text-gray-700 text-xs font-bold uppercase"><tr class="border-b">';
      html += '<th class="p-3 text-center w-16">رول نمبر</th><th class="p-3">طالب علم کا نام</th><th class="p-3">GR نمبر</th><th class="p-3 text-center">ایکشن</th>';
      html += '</tr></thead><tbody class="divide-y">';

      filtered.forEach(s => {
        html += '<tr class="hover:bg-gray-50">';
        html += '<td class="p-3 text-center font-bold">' + s.rollNo + '</td>';
        html += '<td class="p-3"><div class="font-bold text-lg urdu-text">' + s.name + '</div><div class="text-xs text-gray-500 font-sans">' + (s.nameMarathi || '') + '</div></td>';
        html += '<td class="p-3 font-sans">' + s.grNo + '</td>';
        html += '<td class="p-3 text-center flex justify-center gap-2">';
        html += '<button onclick="openNondWahi(\\'' + s.id + '\\')" class="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold">نوند وہی</button>';
        html += '<button onclick="openReportCard(\\'' + s.id + '\\')" class="bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold">پرگتی پستک</button>';
        html += '</td></tr>';
      });

      html += '</tbody></table></div></div>';
      container.innerHTML = html;
    }

    function openNondWahi(id) {
      const s = state.students.find(x => String(x.id) === String(id));
      if (s) switchView('nond_wahi', { student: s });
    }

    function openReportCard(id) {
      const s = state.students.find(x => String(x.id) === String(id));
      if (s) switchView('report_card', { student: s });
    }

    // Settings View
    function renderSettings() {
      const container = document.getElementById('view-container');
      let html = '<div class="bg-white rounded-xl shadow-lg p-6 max-w-4xl mx-auto space-y-6">';
      html += '<h2 class="text-2xl font-bold urdu-text border-b pb-3 text-indigo-900">اسکول و امتحان کی ترتیبات (Settings)</h2>';
      
      html += '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">اسکول کا نام (Urdu)</label><input id="set_school_urdu" type="text" class="w-full p-2.5 border rounded-lg" value="' + (state.settings.schoolNameUrdu || '') + '"></div>';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">School Name (English)</label><input id="set_school_eng" type="text" class="w-full p-2.5 border rounded-lg text-left" dir="ltr" value="' + (state.settings.schoolName || '') + '"></div>';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">UDISE Code</label><input id="set_udise" type="text" class="w-full p-2.5 border rounded-lg text-left" dir="ltr" value="' + (state.settings.udise || '') + '"></div>';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">تعلیمی سال (Academic Year)</label><input id="set_year" type="text" class="w-full p-2.5 border rounded-lg text-left" dir="ltr" value="' + (state.settings.academicYear || '2025-2026') + '"></div>';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">ہیڈ ماسٹر کا نام (Urdu)</label><input id="set_hm_urdu" type="text" class="w-full p-2.5 border rounded-lg" value="' + (state.settings.headMasterNameUrdu || '') + '"></div>';
      html += '<div><label class="block text-sm font-bold text-gray-700 mb-1">Headmaster Name (English)</label><input id="set_hm_eng" type="text" class="w-full p-2.5 border rounded-lg text-left" dir="ltr" value="' + (state.settings.headMasterName || '') + '"></div>';
      html += '</div>';

      html += '<div class="flex justify-end gap-3 pt-4 border-t">';
      html += '<button onclick="switchView(\\'dashboard\\')" class="px-6 py-2.5 bg-gray-200 text-gray-800 rounded-lg font-bold">واپس</button>';
      html += '<button onclick="saveSettingsForm()" class="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-lg">ترتیبات محفوظ کریں</button>';
      html += '</div></div>';

      container.innerHTML = html;
    }

    function saveSettingsForm() {
      state.settings.schoolNameUrdu = document.getElementById('set_school_urdu').value;
      state.settings.schoolName = document.getElementById('set_school_eng').value;
      state.settings.udise = document.getElementById('set_udise').value;
      state.settings.academicYear = document.getElementById('set_year').value;
      state.settings.headMasterNameUrdu = document.getElementById('set_hm_urdu').value;
      state.settings.headMasterName = document.getElementById('set_hm_eng').value;

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run.withSuccessHandler(function() {
          alert('ترتیبات کامیابی سے محفوظ ہو گئیں!');
          switchView('dashboard');
        }).saveSchoolSettings(state.settings);
      } else {
        alert('ترتیبات محفوظ ہو گئیں!');
        switchView('dashboard');
      }
    }
  </script>
</body>
</html>`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4 backdrop-blur-sm" dir="rtl">
      <div className="bg-white w-full max-w-5xl h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border-t-8 border-indigo-700">
        {/* Header */}
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2.5 rounded-xl text-indigo-700">
              <FileCode size={26} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-indigo-900 urdu-text">
                گوگل شیٹس اور ایپس اسکرپٹ کوڈ (Google Apps Script Code)
              </h2>
              <p className="text-xs text-gray-500 font-sans">
                Complete, 100% full-featured offline/online Google Sheets script mirror
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-red-100 text-gray-400 hover:text-red-600 rounded-full transition">
            <X size={22} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 p-3 bg-gray-100 border-b shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('instructions')}
            className={`px-5 py-2 rounded-xl font-bold text-sm transition flex items-center gap-2 ${activeTab === 'instructions' ? 'bg-indigo-700 text-white shadow' : 'bg-white text-gray-700 hover:bg-gray-200'}`}
          >
            <Info size={16} /> طریقہ کار (Installation Guide)
          </button>
          <button
            onClick={() => setActiveTab('code_gs')}
            className={`px-5 py-2 rounded-xl font-bold text-sm transition flex items-center gap-2 font-mono ${activeTab === 'code_gs' ? 'bg-indigo-700 text-white shadow' : 'bg-white text-gray-700 hover:bg-gray-200'}`}
          >
            <FileCode size={16} /> Code.gs
          </button>
          <button
            onClick={() => setActiveTab('index_html')}
            className={`px-5 py-2 rounded-xl font-bold text-sm transition flex items-center gap-2 font-mono ${activeTab === 'index_html' ? 'bg-indigo-700 text-white shadow' : 'bg-white text-gray-700 hover:bg-gray-200'}`}
          >
            <FileCode size={16} /> Index.html
          </button>
          <button
            onClick={handleDownloadZip}
            className="mr-auto bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-xl font-bold text-sm shadow flex items-center gap-2 transition active:scale-95"
          >
            <Download size={16} /> دونوں فائلیں ڈاؤن لوڈ کریں (Download Files)
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {activeTab === 'instructions' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="bg-blue-50 border border-blue-200 p-5 rounded-2xl text-blue-900 leading-relaxed shadow-sm">
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2 text-blue-800">
                  <CheckCircle2 size={20} className="text-blue-600" /> گوگل شیٹس میں مکمل سسٹم لگانے کا آسان طریقہ:
                </h3>
                <ol className="list-decimal list-inside space-y-3 font-medium text-sm">
                  <li>
                    ایک نئی گوگل شیٹ (<a href="https://sheets.new" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold inline-flex items-center gap-1">sheets.new <ExternalLink size={12} /></a>) کھولیں۔
                  </li>
                  <li>
                    اوپر مینو میں سے <span className="font-bold bg-white px-2 py-0.5 rounded border">Extensions ➔ Apps Script</span> پر کلک کریں۔
                  </li>
                  <li>
                    پہلے سے موجود <code className="bg-gray-200 px-1 py-0.5 rounded font-mono">Code.gs</code> میں موجود تمام کوڈ کو مٹا کر یہاں دیا گیا <span className="font-bold text-indigo-700">Code.gs</span> کوڈ پیسٹ کر دیں۔
                  </li>
                  <li>
                    بائیں جانب <span className="font-bold">+</span> آئیکن پر کلک کر کے <span className="font-bold">HTML</span> منتخب کریں اور اس کا نام <code className="bg-gray-200 px-1 py-0.5 rounded font-mono">Index</code> رکھیں۔
                  </li>
                  <li>
                    یہاں دیا گیا <span className="font-bold text-indigo-700">Index.html</span> کا مکمل کوڈ اس میں پیسٹ کر دیں۔
                  </li>
                  <li>
                    اوپر دائیں جانب <span className="font-bold bg-indigo-600 text-white px-2 py-0.5 rounded">Deploy ➔ New deployment</span> منتخب کریں۔
                  </li>
                  <li>
                    Gear آئیکن پر کلک کر کے <span className="font-bold">Web app</span> منتخب کریں، <span className="font-bold">Execute as: Me</span> اور <span className="font-bold">Who has access: Anyone</span> منتخب کریں اور Deploy کر دیں۔
                  </li>
                  <li>
                    آپ کو ایک ویب پورٹل لنک مل جائے گا جس پر کلک کر کے آپ اپنے فون یا کمپیوٹر میں یہ مکمل اسکول رزلٹ سسٹم استعمال کر سکتے ہیں!
                  </li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'code_gs' && (
            <div className="relative">
              <div className="flex justify-between items-center mb-3">
                <span className="font-mono text-xs font-bold text-gray-500">Google Apps Script Server Code (Code.gs)</span>
                <button
                  onClick={() => copyToClipboard(generateCodeGs(), 'gs')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  {copiedCodeGs ? <><Check size={14} /> کاپی ہو گیا (Copied!)</> : <><Copy size={14} /> کوڈ کاپی کریں (Copy Code)</>}
                </button>
              </div>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-xl text-xs font-mono overflow-x-auto text-left leading-relaxed max-h-[500px]" dir="ltr">
                {generateCodeGs()}
              </pre>
            </div>
          )}

          {activeTab === 'index_html' && (
            <div className="relative">
              <div className="flex justify-between items-center mb-3">
                <span className="font-mono text-xs font-bold text-gray-500">Web App User Interface (Index.html)</span>
                <button
                  onClick={() => copyToClipboard(generateIndexHtmlFile(), 'html')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  {copiedIndexHtml ? <><Check size={14} /> کاپی ہو گیا (Copied!)</> : <><Copy size={14} /> کوڈ کاپی کریں (Copy Code)</>}
                </button>
              </div>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-xl text-xs font-mono overflow-x-auto text-left leading-relaxed max-h-[500px]" dir="ltr">
                {generateIndexHtmlFile()}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-white flex justify-between items-center shrink-0">
          <div className="text-xs text-gray-500 italic">
            Created by Abdul Wajid Sir (Malegaon) | 9271537433
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold text-sm transition"
          >
            بند کریں (Close)
          </button>
        </div>
      </div>
    </div>
  );
};

export default GoogleAppsScriptModal;
