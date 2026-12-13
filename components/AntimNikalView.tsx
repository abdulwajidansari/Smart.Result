
import React, { useState } from 'react';
import { Student } from '../types';
import AntimNikalTemplate from './AntimNikalTemplate';
import { ArrowLeft, Download, Loader2, Image as ImageIcon, FileText, Printer } from 'lucide-react';
import { getSubjects } from '../services/storage';
import { generateHighQualityPDF, captureElementToJpeg } from '../services/pdfService';

interface AntimNikalViewProps {
  students: Student[];
  academicYear: string;
  onBack: () => void;
}

const AntimNikalView: React.FC<AntimNikalViewProps> = ({ students, academicYear, onBack }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const allSubjects = getSubjects();

  const handleDownloadPNG = async () => {
    const container = document.getElementById('antim-nikal-container');
    if (!container) return;

    const pages = container.querySelectorAll('.sheet-page');
    if (pages.length === 0) return;

    setIsProcessing(true);
    setProgress({ current: 0, total: pages.length });
    
    // Save scroll position
    const originalScrollY = window.scrollY;
    window.scrollTo(0, 0);

    try {
      // Ensure fonts are loaded
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      
      await new Promise(resolve => setTimeout(resolve, 300));

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        setProgress({ current: i + 1, total: pages.length });

        const image = await captureElementToJpeg(page, 2.2);
        const link = document.createElement('a');
        link.download = `Antim Nikal page${i + 1}.jpeg`;
        link.href = image;
        link.click();
        
        if (i < pages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 400));
        }
      }
      
      setIsProcessing(false);
      window.scrollTo(0, originalScrollY);
    } catch (error) {
      console.error('Image Generation Error:', error);
      alert('تصویر تیار کرنے میں غلطی ہوئی (Error generating images).');
      setIsProcessing(false);
      window.scrollTo(0, originalScrollY);
    }
  };

  const handleDownloadPDF = async () => {
    setIsProcessing(true);
    setProgress({ current: 0, total: 1 });

    try {
      await generateHighQualityPDF({
        elementId: 'antim-nikal-container',
        filename: `Antim_Nikal_${academicYear}.pdf`,
        orientation: 'portrait',
        format: 'legal',
        onProgress: (current, total) => {
          setProgress({ current, total });
        }
      });
    } catch (err: any) {
      console.error('PDF Generation Error:', err);
      alert('PDF تیار کرنے میں غلطی ہوئی: ' + (err?.message || ''));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDirectPrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-200 font-sans">
      <div className="bg-gray-800 text-white p-4 shadow-lg no-print flex flex-wrap justify-between items-center sticky top-0 z-50 gap-2">
         <div className="flex flex-wrap items-center gap-2">
            <button 
              onClick={handleDirectPrint}
              className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded font-bold flex items-center gap-2 shadow transition-all active:scale-95 text-sm md:text-base border-2 border-purple-400"
              title="Print via Browser (Ctrl+P / Save to PDF)"
            >
              <Printer size={18} />
              <span>Print / Save PDF</span>
            </button>
            <button 
              onClick={handleDownloadPDF}
              disabled={isProcessing}
              className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-bold flex items-center gap-2 shadow transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base border-2 border-red-400"
            >
              {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
              <span>{isProcessing ? `Exporting (${progress.current}/${progress.total})...` : 'Download PDF'}</span>
            </button>
            <button 
              onClick={handleDownloadPNG} 
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded font-bold flex items-center gap-2 shadow transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base border-2 border-green-400"
            >
              <ImageIcon size={18} />
              <span>PNG Images</span>
            </button>
         </div>
         
         <div className="flex-1 flex justify-center text-center">
            <h2 className="text-lg md:text-xl font-bold unicode-bidi-isolate" style={{ direction: 'ltr' }}>
              Antim Nikal ({academicYear})
            </h2>
         </div>
         
         <div className="flex justify-end">
            <button onClick={onBack} className="flex items-center gap-2 hover:text-yellow-400 transition-colors text-sm md:text-base bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-600">
               <ArrowLeft size={18} /> 
               <span className="font-['Noto_Nastaliq_Urdu']">واپس (Back)</span>
            </button>
         </div>
      </div>

      {isProcessing && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-[100] flex flex-col items-center justify-center text-white font-bold gap-4 backdrop-blur-sm">
           <div className="bg-gray-900 p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-6 border-2 border-green-500">
              <div className="relative">
                 <Loader2 size={64} className="animate-spin text-green-400" />
                 <div className="absolute inset-0 flex items-center justify-center text-xs">
                    {progress.total > 0 ? `${Math.round((progress.current / progress.total) * 100)}%` : ''}
                 </div>
              </div>
              <div className="text-center space-y-2">
                 <h3 className="text-xl font-bold text-white urdu-text">فائل تیار کی جا رہی ہے...</h3>
                 <p className="text-gray-400 text-sm font-sans">
                    Page {progress.current} of {progress.total}
                 </p>
                 <div className="w-48 bg-gray-800 h-2 rounded-full overflow-hidden border border-gray-700">
                    <div 
                      className="bg-green-500 h-full transition-all duration-300" 
                      style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
                    />
                 </div>
              </div>
           </div>
        </div>
      )}

      <div className="overflow-auto p-4 md:p-8 flex justify-center">
         <AntimNikalTemplate students={students} />
      </div>
    </div>
  );
};

export default AntimNikalView;
