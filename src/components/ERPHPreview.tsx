
import React, { useRef, useState } from 'react';
import { ERPHData, ERPHStatus } from '../types';
import { Printer, X, FileText, Calendar, Clock, BookOpen, Layers, CheckCircle2, SendHorizontal, Loader2, ChevronLeft } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface ERPHPreviewProps {
  erphs: ERPHData[];
  onBack: () => void;
  onSubmit?: (week: number, pdfBase64: string) => Promise<void>;
  hideModal?: boolean;
}

const ERPHPreview: React.FC<ERPHPreviewProps> = ({ erphs, onBack, onSubmit, hideModal = false }) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const generatePDFBase64 = async (): Promise<string> => {
    if (!printRef.current) return "";

    const pdf = new jsPDF('p', 'mm', 'a4');
    const a4Width = pdf.internal.pageSize.getWidth();
    const a4Height = pdf.internal.pageSize.getHeight();
    const targetWidth = a4Width * 0.95; // Use 95% of A4 width

    const rphElements = Array.from(printRef.current.querySelectorAll('.a4-page'));

    for (let i = 0; i < rphElements.length; i++) {
      const element = rphElements[i] as HTMLElement;
      const canvas = await html2canvas(element, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: element.offsetWidth,
        height: element.offsetHeight,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.8);
      const imgProps = pdf.getImageProperties(imgData);
      const ratio = imgProps.height / imgProps.width;
      const targetHeight = targetWidth * ratio;

      const xOffset = (a4Width - targetWidth) / 2; // Center horizontally
      
      // Check if it fits, otherwise scale down height as well
      let finalHeight = targetHeight;
      if (targetHeight > a4Height * 0.95) {
          finalHeight = a4Height * 0.95;
      }
      const yOffset = (a4Height - finalHeight) / 2; // Center vertically

      if (i > 0) {
        pdf.addPage();
      }

      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, targetWidth, finalHeight);
    }

    return pdf.output('datauristring');
  };

  const handleBulkSubmit = async () => {
    if (!onSubmit || erphs.length === 0) return;
    
    setIsGenerating(true);
    try {
      const pdfBase64 = await generatePDFBase64();
      await onSubmit(erphs[0].week, pdfBase64);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      alert("Gagal menjana PDF. Sila cuba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (erphs.length === 0) return null;

  const content = (
    <div ref={printRef} className={`flex-1 overflow-y-auto p-6 md:p-12 space-y-12 bg-slate-50/30 custom-scrollbar print:p-0 print:bg-white print:overflow-visible ${hideModal ? 'bg-white' : ''}`}>
      {erphs.map((erph, idx) => (
        <div key={erph.id || idx} className="a4-page bg-white p-10 shadow-lg relative overflow-hidden print:shadow-none print:border-none print:p-0 print:m-0 print:break-after-page max-w-[210mm] mx-auto border border-slate-200">
          

          {/* Formal Header */}
          <div className="flex items-center gap-6 mb-8 border-b-4 border-slate-900 pb-6">
            <img 
              src="https://lh3.googleusercontent.com/d/1tyJ5QLBbqarYBYAzkFmPJ7ZBZ0fYp97u" 
              alt="Logo SSEMJ" 
              className="h-24 w-24 object-contain"
            />
            <div className="flex-1 text-center pr-24">
              <h1 className="text-2xl font-black text-slate-900 leading-tight uppercase tracking-wider">
                SEKOLAH SENI MALAYSIA JOHOR
              </h1>
              <h2 className="text-lg font-bold text-slate-700 uppercase mt-1">
                Rancangan Pengajaran Harian (M{erph.week})
              </h2>
            </div>
          </div>

          {/* Formal Table Layout */}
          <table className="w-full border-collapse text-[11px]" dir="ltr">
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 w-[25%] uppercase text-slate-500">
                  NAMA GURU
                </td>
                <td colSpan={3} className="p-3 font-semibold uppercase text-slate-800">{erph.teacherName}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 w-[25%] uppercase text-slate-500">
                  MATA PELAJARAN
                </td>
                <td className="p-3 font-semibold uppercase text-slate-800 w-[35%]">{erph.subject}</td>
                <td className="p-3 font-bold bg-slate-50 w-[15%] uppercase text-center text-slate-500">
                  KELAS
                </td>
                <td className="p-3 font-semibold uppercase text-slate-800">{erph.className} ({erph.classTitle})</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 w-[25%] uppercase text-slate-500">
                  TARIKH / HARI
                </td>
                <td className="p-3 font-semibold uppercase text-slate-800 w-[35%]">{erph.date} ({erph.day})</td>
                <td className="p-3 font-bold bg-slate-50 w-[15%] uppercase text-center text-slate-500">
                  MASA
                </td>
                <td className="p-3 font-semibold uppercase text-slate-800">{erph.startTime} - {erph.endTime}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase text-slate-500">
                  TEMA / TAJUK
                </td>
                <td colSpan={3} className="p-3 font-semibold uppercase leading-relaxed text-slate-800">{erph.field} / {erph.title}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase text-slate-500">
                  STANDARD KANDUNGAN
                </td>
                <td colSpan={3} className="p-3 font-semibold uppercase leading-relaxed text-slate-800">{erph.sk}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase text-slate-500">
                  STANDARD PEMBELAJARAN
                </td>
                <td colSpan={3} className="p-3 font-semibold uppercase leading-relaxed text-slate-800">{erph.sp}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase align-top text-slate-500">
                  OBJEKTIF PDP
                </td>
                <td colSpan={3} className={`p-3 font-medium leading-relaxed whitespace-pre-wrap text-slate-800 ${erph.language === 'JAWI' ? 'font-jawi text-lg' : ''}`} dir={erph.language === 'JAWI' ? 'rtl' : 'ltr'}>{erph.objective}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase align-top text-slate-500">
                  AKTIVITI PDP
                </td>
                <td colSpan={3} className={`p-3 font-medium leading-relaxed whitespace-pre-wrap text-slate-800 ${erph.language === 'JAWI' ? 'font-jawi text-lg' : ''}`} dir={erph.language === 'JAWI' ? 'rtl' : 'ltr'}>{erph.activities}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-3 font-bold bg-slate-50 uppercase align-top text-slate-500">
                  BAHAN BANTU MENGAJAR
                </td>
                <td colSpan={3} className={`p-3 font-medium leading-relaxed whitespace-pre-wrap text-slate-800 ${erph.language === 'JAWI' ? 'font-jawi text-lg' : ''}`} dir={erph.language === 'JAWI' ? 'rtl' : 'ltr'}>{erph.bbm}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50 uppercase align-top text-slate-500">
                  REFLEKSI
                </td>
                <td colSpan={3} className={`p-3 font-medium leading-relaxed whitespace-pre-wrap text-slate-800 ${erph.language === 'JAWI' ? 'font-jawi text-lg' : ''}`} dir={erph.language === 'JAWI' ? 'rtl' : 'ltr'}>{erph.reflection}</td>
              </tr>
              {(erph.status === ERPHStatus.REVIEWED || erph.status === ERPHStatus.SELESAI) && erph.reviewComment && (
                <tr className="border-t-2 border-emerald-100 bg-emerald-50/30">
                  <td className="p-3 font-bold bg-emerald-50/50 uppercase align-top text-emerald-700">
                    ULASAN PENCERAPAN
                  </td>
                  <td colSpan={3} className="p-4">
                    <div className="flex flex-col gap-3">
                      <p className="font-medium italic text-emerald-800 whitespace-pre-wrap leading-relaxed">"{erph.reviewComment}"</p>
                      <div className="flex items-center gap-4 mt-2 pt-3 border-t border-emerald-100/50">
                        {erph.reviewSignature && erph.reviewSignature.trim() !== "" && (
                          <img src={erph.reviewSignature} alt="Tandatangan" className="h-12 object-contain mix-blend-multiply" />
                        )}
                        <div>
                          <p className="text-xs font-black uppercase tracking-widest text-emerald-900">{erph.reviewedBy || 'PENTADBIR'}</p>
                          {erph.reviewerDesignation && (
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">{erph.reviewerDesignation}</p>
                          )}
                          {erph.reviewedAt && (
                            <p className="text-[9px] font-medium text-emerald-500 mt-0.5">{new Date(erph.reviewedAt).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );

  if (hideModal) return content;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8 animate-fadeIn">
      <div className="bg-white w-full max-w-5xl h-full rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl flex flex-col overflow-hidden border border-white/20">
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10 print:hidden">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold text-xs uppercase transition-all"
          >
            <ChevronLeft size={18} /> KEMBALI
          </button>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase hover:bg-slate-800 transition-all shadow-lg"
            >
              <Printer size={16} /> cetak
            </button>
            
            {onSubmit && (
              <button 
                onClick={handleBulkSubmit}
                disabled={isGenerating}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50"
              >
                {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <SendHorizontal size={16} />} 
                {isGenerating ? 'MENJANA...' : `Sah& Hantar`}
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {content}

        {/* Footer Actions */}
        <div className="p-6 md:p-8 border-t border-slate-100 bg-slate-50/50 flex flex-col md:flex-row items-center justify-center gap-4 print:hidden">
           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Sistem Rekod Pengajaran Harian Pintar &copy; 2026</p>
        </div>
      </div>
    </div>
  );
};

export default ERPHPreview;
