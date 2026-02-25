
import React, { useState, useMemo, useRef, useCallback } from 'react';
import { UserProfile, ERPHData, WeeklyBundle, MasterData, ERPHStatus } from '../types';
import { 
  Users, FileText, CheckCircle2, Clock, Search, RefreshCw, Settings, 
  ShieldCheck, AlertCircle, Eye, ArrowUpRight, Download, ChevronRight,
  LogOut, Loader2, X, MessageSquare, ChevronLeft, Calendar, BookOpen, BarChart3, Mail
} from 'lucide-react';
import SignaturePad from './SignaturePad';
import ERPHPreview from './ERPHPreview';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

import ReviewForm from './ReviewForm';

interface AdminDashboardProps {
  user: UserProfile;
  teachers: any[];
  erphs: ERPHData[];
  bundles: WeeklyBundle[];
  masterData: MasterData;
  setMasterData: (data: MasterData) => void;
  onReview: (id: string, status: ERPHStatus, comment: string, signature: string) => void;
  onReviewBundle: (bundleId: string, status: string, comment: string, signature: string, reviewedBy: string, reviewedPdfBase64?: string) => void;
  onSyncMaster: (data: MasterData) => Promise<boolean>;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
  onNavigate: (view: string) => void;
}

const TeacherInfoCard: React.FC<{ teacher: any; bundles: WeeklyBundle[]; onBack: () => void }> = ({ teacher, bundles, onBack }) => {
  const teacherBundles = bundles.filter(b => 
    (String(b.teacherId || "").trim().toLowerCase() === String(teacher.id || "").trim().toLowerCase()) ||
    (String(b.teacherName || "").trim().toLowerCase() === String(teacher.name || "").trim().toLowerCase())
  );
  const pending = teacherBundles.filter(b => b.status_proses !== 'DISEMAK');
  const reviewed = teacherBundles.filter(b => b.status_proses === 'DISEMAK');

  return (
    <div className="bg-white rounded-[2.5rem] border-2 border-indigo-100 p-8 animate-fadeIn space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {teacher.photoUrl && teacher.photoUrl.trim() !== "" ? (
            <img 
              src={teacher.photoUrl} 
              className="w-16 h-16 rounded-2xl object-cover border-4 border-white shadow-lg" 
              alt={teacher.name} 
              referrerPolicy="no-referrer"
              onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name || 'U')}&background=random`; }}
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-black text-2xl">
              {(teacher.name || 'U').charAt(0)}
            </div>
          )}
          <div>
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{teacher.name}</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2 mt-1">
              <Mail size={12} /> {teacher.email || 'Tiada Email'}
            </p>
          </div>
        </div>
        <button onClick={onBack} className="p-3 bg-slate-50 rounded-full hover:bg-slate-100 transition-all">
          <ChevronLeft size={20} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="bg-slate-50/70 p-4 rounded-2xl">
          <p className="text-3xl font-black text-slate-900">{teacherBundles.length}</p>
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Jumlah Hantaran</p>
        </div>
        <div className="bg-amber-50/70 p-4 rounded-2xl">
          <p className="text-3xl font-black text-amber-600">{pending.length}</p>
          <p className="text-[9px] font-bold text-amber-500 uppercase tracking-widest">Menunggu</p>
        </div>
        <div className="bg-emerald-50/70 p-4 rounded-2xl">
          <p className="text-3xl font-black text-emerald-600">{reviewed.length}</p>
          <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest">Disemak</p>
        </div>
      </div>

      <div>
        <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest mb-3">Sejarah Hantaran</h4>
        <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
          {teacherBundles.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(b => (
            <div key={b.id_minggu} className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
              <div>
                <p className="text-[10px] font-bold text-indigo-600 uppercase">{b.week}</p>
                <p className="text-[9px] font-medium text-slate-400">{new Date(b.timestamp).toLocaleDateString('ms-MY')}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${b.status_proses === 'DISEMAK' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                {b.status_proses}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  user, teachers, erphs, bundles, masterData, setMasterData, onReview, onReviewBundle, onSyncMaster, onRefresh, onLogout, onNavigate

}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<any | null>(null);
  const [reviewingBundle, setReviewingBundle] = useState<WeeklyBundle | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSignature, setReviewSignature] = useState('');
  const [reviewerInfo, setReviewerInfo] = useState({ name: user.name, designation: user.designation });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isBulkReviewing, setIsBulkReviewing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedBundleIds, setSelectedBundleIds] = useState<string[]>([]);
  const [bulkComment, setBulkComment] = useState('');
  const [bulkSignature, setBulkSignature] = useState('');
  const [bulkReviewerInfo, setBulkReviewerInfo] = useState({ name: user.name, designation: user.designation });
  const [bulkActiveBundle, setBulkActiveBundle] = useState<WeeklyBundle | null>(null);

  const handleReviewerInfoChange = useCallback((name: string, designation: string) => {
    setReviewerInfo({ name, designation });
  }, []);

  const handleBulkReviewerInfoChange = useCallback((name: string, designation: string) => {
    setBulkReviewerInfo({ name, designation });
  }, []);

  const getBundleRPHs = useCallback((bundle: WeeklyBundle, comment: string, signature: string, reviewerName: string) => {
    try {
      const rphIds = JSON.parse(bundle.rphIds || "[]");
      return erphs.filter(e => rphIds.includes(e.id)).map(e => ({
        ...e,
        status: ERPHStatus.REVIEWED,
        reviewComment: comment,
        reviewSignature: signature,
        reviewedBy: reviewerName
      }));
    } catch (e) {
      return [];
    }
  }, [erphs]);

  const [isSyncing, setIsSyncing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  
  const hiddenPreviewRef = useRef<HTMLDivElement>(null);

  const stats = useMemo(() => {
    return {
      totalTeachers: teachers.length,
      pendingReviews: bundles.filter(b => b.status_proses !== 'DISEMAK' && (!b.linkPdfSelesai || b.linkPdfSelesai.trim() === "")).length,
      totalErphs: erphs.length,
      completedReviews: bundles.filter(b => b.status_proses === 'DISEMAK' || (b.linkPdfSelesai && b.linkPdfSelesai.trim() !== "")).length
    };
  }, [teachers, bundles, erphs]);

  const filteredTeachers = teachers.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const bundleRPHs = useMemo(() => {
    if (!reviewingBundle) return [];
    try {
      const rphIds = JSON.parse(reviewingBundle.rphIds || "[]");
      return erphs.filter(e => rphIds.includes(e.id)).map(e => ({
        ...e,
        status: ERPHStatus.REVIEWED,
        reviewComment: reviewComment,
        reviewSignature: reviewSignature,
        reviewedBy: user.name
      }));
    } catch (e) {
      return [];
    }
  }, [reviewingBundle, erphs, reviewComment, reviewSignature, user.name]);

  const generateRasmiPDF = async (signatureData: string, bundleToUse?: WeeklyBundle, commentToUse?: string, reviewerToUse?: {name: string, designation: string}): Promise<string> => {
    const activeBundle = bundleToUse || reviewingBundle;
    const activeComment = commentToUse || reviewComment;
    const activeReviewer = reviewerToUse || reviewerInfo;

    if (!hiddenPreviewRef.current || !activeBundle) return "";

    await new Promise(resolve => setTimeout(resolve, 500));

    const pdf = new jsPDF('p', 'mm', 'a4');
    const a4Width = pdf.internal.pageSize.getWidth();
    const a4Height = pdf.internal.pageSize.getHeight();
    const targetWidth = a4Width * 0.95; // Use 95% of A4 width

    const rphElements = Array.from(hiddenPreviewRef.current.querySelectorAll('.a4-page'));

    for (let i = 0; i < rphElements.length; i++) {
      const element = rphElements[i] as HTMLElement;
      const canvas = await html2canvas(element, {
        scale: 2,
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

      const xOffset = (a4Width - targetWidth) / 2;
      let finalHeight = targetHeight;
      if (targetHeight > a4Height * 0.95) {
        finalHeight = a4Height * 0.95;
      }
      const yOffset = (a4Height - finalHeight) / 2;

      if (i > 0) {
        pdf.addPage();
      }
      pdf.addImage(imgData, 'JPEG', xOffset, yOffset, targetWidth, finalHeight);
    }

    // Add the review summary page at the end
    pdf.addPage();
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('PENGESAHAN PENYEMAKAN RPH', a4Width / 2, 20, { align: 'center' });

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Nama Guru: ${activeBundle.teacherName}`, 20, 40);
    pdf.text(`Minggu: ${activeBundle.week}`, 20, 50);
    pdf.text(`Tarikh Semakan: ${new Date().toLocaleDateString('ms-MY', { day: '2-digit', month: 'long', year: 'numeric' })}`, 20, 60);

    pdf.line(20, 70, a4Width - 20, 70);

    pdf.setFont('helvetica', 'bold');
    pdf.text('MAKLUMAT PENYEMAK', 20, 80);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Disemak Oleh: ${activeReviewer.name}`, 20, 90);
    pdf.text(`Jawatan: ${activeReviewer.designation}`, 20, 100);

    pdf.setFont('helvetica', 'bold');
    pdf.text('ULASAN / MAKLUM BALAS:', 20, 120);
    pdf.setFont('helvetica', 'normal');
    const splitComment = pdf.splitTextToSize(activeComment, a4Width - 40);
    pdf.text(splitComment, 20, 130);

    if (signatureData && signatureData.startsWith('data:image')) {
      try {
        pdf.setFont('helvetica', 'bold');
        pdf.text('TANDATANGAN DIGITAL:', 20, 180);
        pdf.addImage(signatureData, 'PNG', 20, 190, 60, 30);
      } catch (e) {
        console.error('Error adding signature image to PDF:', e);
      }
    }

    return pdf.output('datauristring');
  };

  const handleReviewSubmit = async () => {
    const currentSignature = reviewSignature;
    if (!reviewingBundle || !currentSignature || currentSignature.trim() === "") {
      alert("Tandatangan digital diperlukan. Sila lukis atau muat naik tandatangan anda sebelum mengesahkan.");
      return;
    }
    setIsSubmittingReview(true);
    console.log("Starting review submission...");
    try {
      console.log("Generating PDF...");
      const rasmiPdfBase64 = await generateRasmiPDF(currentSignature);
      console.log("PDF generated successfully. Sending to server...");
      
      await onReviewBundle(
        reviewingBundle.id_minggu, 
        "DISEMAK", 
        reviewComment, 
        currentSignature,
        reviewerInfo.name,
        rasmiPdfBase64
      );
      
      console.log("Review submitted successfully.");
      alert("✅ Semakan telah berjaya disahkan!");
      setReviewingBundle(null);
      setReviewComment('');
      setReviewSignature('');
    } catch (error) {
      console.error("Review failed:", error);
      alert("Gagal mengesahkan semakan. Sila cuba lagi. Ralat: " + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleBulkReview = async () => {
    if (selectedBundleIds.length === 0) {
      alert("Sila pilih sekurang-kurangnya satu hantaran untuk disemak.");
      return;
    }

    if (!bulkSignature || bulkSignature.trim() === "") {
      alert("Tandatangan digital diperlukan untuk pengesahan pukal.");
      return;
    }

    if (window.confirm(`Anda pasti ingin mengesahkan ${selectedBundleIds.length} hantaran secara pukal? Sistem akan menjana PDF untuk setiap hantaran secara automatik.`)) {
      setIsBulkReviewing(true);
      setBulkProgress({ current: 0, total: selectedBundleIds.length });
      
      try {
        for (let i = 0; i < selectedBundleIds.length; i++) {
          setBulkProgress({ current: i + 1, total: selectedBundleIds.length });
          
          const id = selectedBundleIds[i];
          const bundle = bundles.find(b => b.id_minggu === id);
          if (!bundle) continue;

          // 1. Set as active bulk bundle to trigger hidden preview render
          setBulkActiveBundle(bundle);
          
          // 2. Wait for React to update the DOM (crucial for html2canvas)
          await new Promise(resolve => setTimeout(resolve, 2000));

          // 3. Generate PDF using the bulk data
          const rasmiPdfBase64 = await generateRasmiPDF(
            bulkSignature, 
            bundle, 
            bulkComment || "Disemak dan disahkan secara pukal.",
            bulkReviewerInfo
          );

          // 4. Submit to server
          await onReviewBundle(
            id,
            "DISEMAK",
            bulkComment || "Disemak dan disahkan secara pukal.",
            bulkSignature,
            bulkReviewerInfo.name,
            rasmiPdfBase64
          );
        }

        alert(`✅ Berjaya mengesahkan ${selectedBundleIds.length} hantaran dengan penjanaan PDF lengkap.`);
        setShowBulkModal(false);
        setSelectedBundleIds([]);
        setBulkComment('');
        setBulkSignature('');
        setBulkActiveBundle(null);
        await onRefresh();
      } catch (error) {
        console.error("Bulk review failed:", error);
        alert("Gagal mengesahkan semakan pukal. Sila cuba lagi.");
      } finally {
        setIsBulkReviewing(false);
        setBulkActiveBundle(null);
      }
    }
  };

  const pendingBundles = useMemo(() => {
    return bundles.filter(b => b.status_proses !== 'DISEMAK' && (!b.linkPdfSelesai || b.linkPdfSelesai.trim() === ""));
  }, [bundles]);

  const handleSync = async () => {
    setIsSyncing(true);
    await onRefresh();
    setIsSyncing(false);
  };

  const sortedReviewedBundles = useMemo(() => {
    return bundles
      .filter(b => b.status_proses === 'DISEMAK' || (b.linkPdfSelesai && b.linkPdfSelesai.trim() !== ""))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [bundles]);

  return (
    <div className="space-y-10 md:space-y-16 animate-fadeIn pb-24">
      {/* ... (keep existing modals: Bulk Review, Hidden Preview, Preview Modal) ... */}
      {showBulkModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-slideUp">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Semakan Pukal</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Sahkan beberapa hantaran serentak</p>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
              {/* Teacher Selection List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Pilih Guru ({selectedBundleIds.length})</h3>
                  <button 
                    onClick={() => {
                      if (selectedBundleIds.length === pendingBundles.length) setSelectedBundleIds([]);
                      else setSelectedBundleIds(pendingBundles.map(b => b.id_minggu));
                    }}
                    className="text-[9px] font-black text-indigo-600 uppercase hover:underline"
                  >
                    {selectedBundleIds.length === pendingBundles.length ? 'Nyahpilih Semua' : 'Pilih Semua'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pendingBundles.map((bundle) => (
                    <label 
                      key={bundle.id_minggu} 
                      className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all cursor-pointer ${selectedBundleIds.includes(bundle.id_minggu) ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-100 hover:border-slate-200'}`}
                    >
                      <input 
                        type="checkbox" 
                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        checked={selectedBundleIds.includes(bundle.id_minggu)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedBundleIds([...selectedBundleIds, bundle.id_minggu]);
                          else setSelectedBundleIds(selectedBundleIds.filter(id => id !== bundle.id_minggu));
                        }}
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-slate-900 uppercase truncate">{bundle.teacherName}</p>
                        <p className="text-[8px] font-bold text-indigo-600 uppercase tracking-widest">{bundle.week}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="h-px bg-slate-100"></div>

              {/* Review Form */}
              <ReviewForm 
                user={user}
                reviewComment={bulkComment}
                setReviewComment={setBulkComment}
                reviewSignature={bulkSignature}
                setReviewSignature={setBulkSignature}
                onReviewerInfoChange={handleBulkReviewerInfoChange}
              />
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
              <button 
                onClick={() => setShowBulkModal(false)}
                className="flex-1 h-14 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all"
              >
                Batal
              </button>
              <button 
                onClick={handleBulkReview}
                disabled={isBulkReviewing || selectedBundleIds.length === 0}
                className="flex-[2] h-14 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-indigo-700 shadow-xl shadow-indigo-100 disabled:opacity-50 transition-all"
              >
                {isBulkReviewing ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Memproses {bulkProgress.current}/{bulkProgress.total}...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Sahkan Secara Pukal ({selectedBundleIds.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div ref={hiddenPreviewRef} className="fixed left-[-9999px] top-[-9999px] pointer-events-none bg-white">
        {(bulkActiveBundle || reviewingBundle) && (
          <ERPHPreview 
            erphs={bulkActiveBundle 
              ? getBundleRPHs(bulkActiveBundle, bulkComment || "Disemak dan disahkan secara pukal.", bulkSignature, bulkReviewerInfo.name) 
              : bundleRPHs} 
            onBack={() => {}} 
            hideModal={true} 
          />
        )}
      </div>

      {showPreview && reviewingBundle && (
        <ERPHPreview 
          erphs={bundleRPHs} 
          onBack={() => setShowPreview(false)} 
        />
      )}

      {/* ... (keep existing Header) ... */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Admin <span className="text-indigo-600">Console</span>
          </h1>
          <p className="text-slate-400 font-bold mt-1 text-[9px] md:text-[10px] uppercase tracking-widest">Sistem Pengurusan & Pemantauan eRPH SSEMJ</p>
        </div>
        <div className="flex flex-wrap gap-3">
           <button 
             onClick={() => onNavigate('PENCERAPAN')}
             className="flex items-center gap-2 bg-indigo-50 text-indigo-600 border border-indigo-100 px-6 py-4 rounded-2xl font-black text-[10px] uppercase hover:bg-indigo-100 transition-all shadow-sm"
           >
             <ShieldCheck size={16} /> Pencerapan
           </button>

           <button 
             onClick={handleSync}
             disabled={isSyncing}
             className="flex items-center gap-2 bg-white border border-slate-200 px-6 py-4 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
           >
             <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} /> Kemaskini Data
           </button>

           <button 
             onClick={onLogout}
             className="flex items-center gap-2 bg-slate-900 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase hover:bg-red-600 transition-all shadow-lg"
           >
             <LogOut size={16} /> Keluar
           </button>
        </div>
      </div>

      {/* ... (keep existing Stats Grid) ... */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
        <div className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex flex-col gap-4">
          <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl w-fit shadow-inner"><Users size={24} /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Jumlah Guru</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.totalTeachers}</p>
          </div>
        </div>
        <div className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex flex-col gap-4">
          <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl w-fit shadow-inner"><Clock size={24} /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Menunggu Semakan</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.pendingReviews}</p>
          </div>
        </div>
        <div className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex flex-col gap-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl w-fit shadow-inner"><FileText size={24} /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Jumlah RPH</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.totalErphs}</p>
          </div>
        </div>
        <div className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex flex-col gap-4">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl w-fit shadow-inner"><CheckCircle2 size={24} /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Selesai Semak</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.completedReviews}</p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left Column: Teacher List / Info */}
        <div className="lg:col-span-1 space-y-6">
          {selectedTeacher ? (
            <TeacherInfoCard teacher={selectedTeacher} bundles={bundles} onBack={() => setSelectedTeacher(null)} />
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <h2 className="font-black text-slate-900 text-lg uppercase tracking-tight">Senarai Guru</h2>
                <span className="text-[10px] font-black text-slate-400 uppercase">{filteredTeachers.length} Orang</span>
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Cari nama guru..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-14 pl-12 pr-6 bg-white border-2 border-slate-100 rounded-2xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all"
                />
              </div>
              <div className="bg-white rounded-[2.5rem] border-2 border-slate-100 premium-shadow overflow-hidden max-h-[600px] overflow-y-auto custom-scrollbar">
                {filteredTeachers.map(teacher => (
                  <button 
                    key={teacher.id}
                    onClick={() => setSelectedTeacher(teacher)}
                    className="w-full p-5 flex items-center gap-4 border-b border-slate-100 last:border-0 transition-all hover:bg-indigo-50/50 text-left focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <div className="relative">
                      {teacher.photoUrl && teacher.photoUrl.trim() !== "" ? (
                        <img 
                          src={teacher.photoUrl} 
                          className="w-12 h-12 rounded-xl object-cover border-2 border-white shadow-sm" 
                          alt={teacher.name} 
                          referrerPolicy="no-referrer"
                          onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name || 'U')}&background=random`; }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-black text-sm">
                          {(teacher.name || 'U').charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{teacher.name}</p>
                      <p className="text-xs font-medium text-slate-400 truncate">{teacher.email || 'Tiada Email'}</p>
                    </div>
                    <ChevronRight size={16} className="text-slate-300" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Column: Review Section */}
        <div className="lg:col-span-2 space-y-8">
          {reviewingBundle ? (
            <div className="bg-white rounded-[3rem] border-2 border-indigo-100 premium-shadow p-8 md:p-12 animate-slideUp space-y-10">
              {/* ... Reviewing Bundle Form (no changes) ... */}
              <div className="flex justify-between items-start">
                 <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
                      <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Semakan Mingguan</h2>
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-5">
                      {reviewingBundle.teacherName} • {reviewingBundle.week}
                    </p>
                 </div>
                 <button onClick={() => setReviewingBundle(null)} className="p-3 text-slate-400 hover:text-red-500 bg-slate-50 rounded-2xl transition-all">
                   <AlertCircle size={20} />
                 </button>
              </div>

              <ReviewForm 
                user={user}
                reviewComment={reviewComment}
                setReviewComment={setReviewComment}
                reviewSignature={reviewSignature}
                setReviewSignature={setReviewSignature}
                onReviewerInfoChange={handleReviewerInfoChange}
              />

              <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row gap-4">
                 <button 
                   onClick={handleReviewSubmit}
                   disabled={isSubmittingReview}
                   className="flex-1 h-16 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-indigo-700 shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                 >
                   {isSubmittingReview ? <RefreshCw className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
                   Sahkan Semakan
                 </button>
                 <button 
                   onClick={() => setShowPreview(true)}
                   className="flex-1 h-16 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-slate-50 transition-all"
                 >
                   <Eye size={18} /> Lihat Rekod
                 </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h2 className="font-black text-slate-900 text-lg uppercase tracking-tight">Menunggu Semakan</h2>
                  <span className="text-[10px] font-black text-amber-600 uppercase">{pendingBundles.length} Hantaran</span>
                </div>
                {pendingBundles.length > 0 && (
                  <button 
                    onClick={() => {
                      setSelectedBundleIds(pendingBundles.map(b => b.id_minggu));
                      setShowBulkModal(true);
                    }}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-3 rounded-xl font-black text-[9px] uppercase hover:bg-indigo-700 transition-all shadow-lg"
                  >
                    <ShieldCheck size={14} />
                    Sahkan Pukal
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingBundles.length === 0 ? (
                  <div className="col-span-full bg-white p-20 rounded-[3rem] border-2 border-slate-100 premium-shadow flex flex-col items-center text-slate-300">
                    <ShieldCheck size={64} className="opacity-50 mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tiada hantaran baharu</p>
                  </div>
                ) : (
                  pendingBundles.map((bundle, idx) => (
                    <div key={idx} className="bg-white p-8 rounded-[2.5rem] border-2 border-slate-100 premium-shadow group hover:border-indigo-300 transition-all flex flex-col justify-between min-h-[280px]">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="px-3 py-1 bg-amber-50 text-amber-600 border border-amber-100 rounded-full text-[8px] font-black uppercase tracking-widest">BARU</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">{new Date(bundle.timestamp).toLocaleDateString('ms-MY')}</span>
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight line-clamp-1">{bundle.teacherName}</h3>
                          <p className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest mt-1">{bundle.week}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setReviewingBundle(bundle)}
                        className="w-full h-14 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 group-hover:bg-indigo-600 transition-all shadow-lg"
                      >
                        Semak Sekarang <ArrowUpRight size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-6 pt-8">
                <h2 className="font-black text-slate-900 text-lg uppercase tracking-tight px-1">Telah Disemak</h2>
                <div className="bg-white rounded-[2.5rem] border-2 border-slate-100 premium-shadow overflow-hidden">
                  <div className="max-h-96 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/50 border-b border-slate-100 sticky top-0">
                        <tr>
                          <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Guru</th>
                          <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Minggu</th>
                          <th className="px-8 py-4 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedReviewedBundles.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="text-center p-12">
                              <p className="text-xs font-bold text-slate-400">Belum ada rekod.</p>
                            </td>
                          </tr>
                        ) : (
                          sortedReviewedBundles.map((bundle, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-8 py-5">
                                <span className="text-sm font-bold text-slate-900">{bundle.teacherName}</span>
                              </td>
                              <td className="px-6 py-5">
                                <span className="text-xs font-bold text-indigo-600 uppercase">{bundle.week}</span>
                              </td>
                              <td className="px-8 py-5 text-right">
                                <button 
                                  onClick={() => window.open(bundle.linkPdfSelesai || bundle.jana_url, '_blank')}
                                  className="p-3 bg-slate-100 text-slate-500 rounded-xl hover:bg-indigo-100 hover:text-indigo-600 transition-all"
                                >
                                  <Download size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

