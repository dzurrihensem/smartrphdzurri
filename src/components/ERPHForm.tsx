
import React, { useState, useEffect, useMemo } from 'react';
import Groq from "groq-sdk";
import { UserProfile, ERPHData, ERPHStatus, MasterData } from '../types';
import { WEEKS, LANGUAGES } from '../constants';
import { 
  Sparkles, X, Loader2, Database, Clock, Calendar, 
  Book, Send, ChevronRight, Languages, Edit3, 
  Layers, Target, Activity, PenTool, MessageSquare, Info, RefreshCw, CheckCircle, Eye
} from 'lucide-react';
import ERPHPreview from './ERPHPreview';

interface ERPHFormProps {
  user: UserProfile;
  onSave: (data: ERPHData) => void;
  onCancel: () => void;
  masterData: MasterData;
  initialData?: ERPHData;
  groqApiKey: string | null;
}

const BBM_OPTIONS = [
  'Buku',
  'Nota',
  'Latihan',
  'Slide',
  'Komputer',
  'Lain-lain (nyatakan)'
];

const ERPHForm: React.FC<ERPHFormProps> = ({ user, onSave, onCancel, masterData, initialData, groqApiKey }) => {
  const [loading, setLoading] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
    const isCustomBbm = initialData?.bbm && !BBM_OPTIONS.includes(initialData.bbm);
  const [customBbm, setCustomBbm] = useState(isCustomBbm ? initialData.bbm : '');
  const [showPreview, setShowPreview] = useState(false);
  
         const [formData, setFormData] = useState<Partial<ERPHData>>(() => {
    const defaults = {
      id: Math.random().toString(36).substr(2, 9),
      teacherId: user.id,
      teacherName: user.name,
      week: 1,
      date: new Date().toISOString().split('T')[0],
      day: 'Isnin',
      startTime: '08:00',
      endTime: '09:00',
      className: '',
      classTitle: '',
      subject: '',
      title: '',
      field: '',
      sk: '',
      sp: '',
      core: '',
      language: 'BM' as 'BM' | 'BI',
      status: ERPHStatus.DRAFT,
      bbm: 'Buku Teks',
      objective: '',
      activities: '',
      reflection: ''
    };

    const cleanInitialData: Partial<ERPHData> = {};
    if (initialData && typeof initialData === 'object') {
      for (const key in initialData) {
        const k = key as keyof ERPHData;
        const value = initialData[k];
        if (typeof value === 'string' || typeof value === 'number') {
          (cleanInitialData as any)[k] = value;
        }
      }
    }

    const combinedData = { ...defaults, ...cleanInitialData };

    if (combinedData.bbm && !BBM_OPTIONS.includes(combinedData.bbm)) {
      combinedData.bbm = 'Lain-lain (nyatakan)';
    }

    return combinedData;
  });

  const [availableForms, setAvailableForms] = useState<string[]>([]);
  const [availableClassTitles, setAvailableClassTitles] = useState<string[]>([]);
  const [availableTitles, setAvailableTitles] = useState<string[]>([]);
  const [availableFields, setAvailableFields] = useState<string[]>([]);
  const [availableSKs, setAvailableSKs] = useState<string[]>([]);
  const [availableSPs, setAvailableSPs] = useState<string[]>([]);

  const hierarchy = useMemo(() => masterData.hierarchy || {}, [masterData.hierarchy]);
  const normalize = (str: string) => str.toLowerCase().replace(/\s+/g, '').replace(/tingkatan/g, 't').trim();

  

  useEffect(() => {
    if (formData.subject && hierarchy[formData.subject]) {
      setAvailableForms(Object.keys(hierarchy[formData.subject]).sort());
    } else {
      setAvailableForms([]);
    }
  }, [formData.subject, hierarchy]);

  useEffect(() => {
    if (formData.className && masterData.classes) {
      const normalizedSelectedForm = normalize(formData.className);
      const levelKey = Object.keys(masterData.classes).find(k => {
        const normalizedKey = normalize(k);
        if (normalizedKey === normalizedSelectedForm) return true;
        const num1 = k.match(/\d+/);
        const num2 = formData.className?.match(/\d+/);
        return num1 && num2 && num1[0] === num2[0];
      });

      if (levelKey && masterData.classes[levelKey]) {
        setAvailableClassTitles(masterData.classes[levelKey]);
      } else {
        setAvailableClassTitles([]);
      }
    } else {
      setAvailableClassTitles([]);
    }
  }, [formData.className, masterData.classes]);

  useEffect(() => {
    if (formData.subject && formData.className && hierarchy[formData.subject]?.[formData.className]) {
      setAvailableTitles(Object.keys(hierarchy[formData.subject][formData.className]).sort());
    } else setAvailableTitles([]);
  }, [formData.subject, formData.className, hierarchy]);

  useEffect(() => {
    if (formData.subject && formData.className && formData.title && hierarchy[formData.subject]?.[formData.className]?.[formData.title]) {
      setAvailableFields(Object.keys(hierarchy[formData.subject][formData.className][formData.title]).sort());
    } else setAvailableFields([]);
  }, [formData.subject, formData.className, formData.title, hierarchy]);

  useEffect(() => {
    if (formData.subject && formData.className && formData.title && formData.field && hierarchy[formData.subject]?.[formData.className]?.[formData.title]?.[formData.field]) {
      setAvailableSKs(Object.keys(hierarchy[formData.subject][formData.className][formData.title][formData.field]).sort());
    } else setAvailableSKs([]);
  }, [formData.subject, formData.className, formData.title, formData.field, hierarchy]);

  useEffect(() => {
    if (formData.subject && formData.className && formData.title && formData.field && formData.sk && hierarchy[formData.subject]?.[formData.className]?.[formData.title]?.[formData.field]?.[formData.sk]) {
      setAvailableSPs(Object.keys(hierarchy[formData.subject][formData.className][formData.title][formData.field][formData.sk]).sort());
    } else setAvailableSPs([]);
  }, [formData.subject, formData.className, formData.title, formData.field, formData.sk, hierarchy]);

  useEffect(() => {
    if (formData.subject && formData.className && formData.title && formData.field && formData.sk && formData.sp) {
      const coreVal = hierarchy[formData.subject]?.[formData.className]?.[formData.title]?.[formData.field]?.[formData.sk]?.[formData.sp];
      setFormData(prev => ({ ...prev, core: coreVal || 'N/A' }));
    }
  }, [formData.sp, hierarchy]);

  const handleFieldChange = (field: keyof ERPHData, value: string | number) => {
    const updates: any = { [field]: value };
    if (field === 'subject') { updates.className = ''; updates.classTitle = ''; updates.title = ''; updates.field = ''; updates.sk = ''; updates.sp = ''; updates.core = ''; }
    else if (field === 'className') { updates.classTitle = ''; updates.title = ''; updates.field = ''; updates.sk = ''; updates.sp = ''; updates.core = ''; }
    else if (field === 'title') { updates.field = ''; updates.sk = ''; updates.sp = ''; updates.core = ''; }
    else if (field === 'field') { updates.sk = ''; updates.sp = ''; updates.core = ''; }
    else if (field === 'sk') { updates.sp = ''; updates.core = ''; }
    setFormData(prev => ({ ...prev, ...updates }));
  };

    const handleBulkAiGenerate = async () => {
    if (!groqApiKey) {
      alert('Sila masukkan Kunci API Groq anda di halaman Tetapan terlebih dahulu.');
      return;
    }

    if (!formData.title || !formData.sk || !formData.sp) {
      alert("Sila lengkapkan pilihan DSKP dahulu.");
      return;
    }

    setLoading(true);
    const groq = new Groq({ apiKey: groqApiKey, dangerouslyAllowBrowser: true });

    try {
      const isBI = formData.language === 'BI';
      const langInstruction = isBI ? "Write in English." : "Tulis dalam Bahasa Melayu (Rumi).";
      
      // 1. Generate Objective
      const objStart = isBI ? "At the end of the lesson, pupils will be able to" : "Di akhir PDPC, murid dapat";
      const objectivePrompt = `Jana SATU (1) objektif PdPC yang sangat ringkas, padat dan boleh diukur berdasarkan SK: "${formData.sk}" dan SP: "${formData.sp}". Wajib mulakan dengan "${objStart}" dan sambungkan ayat tersebut dengan kata kerja seperti "menganalisis, menyatakan, menyenaraikan, memainkan, mengaplikasikan, menyebut" atau yang setaraf. Contoh format: "${objStart} [kata kerja] sekurang-kurangnya 2 [kandungan] dengan baik dan betul". ${langInstruction} Terus berikan hasil tanpa kata aluan.`;
      
      const objectiveResponse = await groq.chat.completions.create({
        messages: [{ role: "user", content: objectivePrompt }],
        model: "llama-3.3-70b-versatile",
      });
      const generatedObjective = objectiveResponse.choices[0]?.message?.content || '';

      // 2. Generate Activity
      const actStart = isBI ? "Pupils are" : "murid";
      const activityPrompt = `Jana aktiviti PdP dalam format "Numbered list" (1, 2, 3...) yang SANGAT ringkas dan padat berdasarkan Tajuk: "${formData.title}", SK: "${formData.sk}", SP: "${formData.sp}", dan Objektif: "${generatedObjective}". JANGAN berikan sebarang ayat pengenalan. Terus masuk pada point 1). Setiap ayat MESTI bermula dengan perkataan "${actStart}" dan gunakan ayat pasif (Contoh: ${isBI ? 'Pupils are shown, Pupils are demonstrated' : 'murid dipertontonkan, murid didemonstrasikan, murid ditunjukkan'}). Maksimum 5 aktiviti. ${langInstruction} Terus berikan hasil tanpa kata aluan.`;
      
      const activityResponse = await groq.chat.completions.create({
        messages: [{ role: "user", content: activityPrompt }],
        model: "llama-3.3-70b-versatile",
      });
      const generatedActivity = activityResponse.choices[0]?.message?.content || '';

      // 3. Generate Reflection
      const refStart = isBI ? "___ out of ____ pupils were able to" : "____ daripada ___ orang murid dapat";
      const reflectionPrompt = `Jana satu refleksi pengajaran yang SANGAT ringkas berdasarkan objektif: "${generatedObjective}". Wajib gunakan format "${refStart} [isi objektif]". ${langInstruction} Terus berikan hasil tanpa kata aluan.`;

      const reflectionResponse = await groq.chat.completions.create({
        messages: [{ role: "user", content: reflectionPrompt }],
        model: "llama-3.3-70b-versatile",
      });
      const generatedReflection = reflectionResponse.choices[0]?.message?.content || '';

      // 4. Generate Teaching Aids
      const teachingAidsPrompt = `Senaraikan MAKSIMUM LIMA (5) Bahan Bantu Mengajar (BBM) (nama sahaja, jangan huraikan) yang relevan berpandukan Tajuk: "${formData.title}" dan Aktiviti: "${generatedActivity}". Contoh BBM: Buku, Nota, Latihan, Slide, Komputer. ${langInstruction} Terus berikan senarai tanpa kata aluan.`;
      const teachingAidsResponse = await groq.chat.completions.create({
        messages: [{ role: "user", content: teachingAidsPrompt }],
        model: "llama-3.3-70b-versatile",
      });
      const generatedTeachingAids = teachingAidsResponse.choices[0]?.message?.content || '';

      // 5. Update state ONCE with all generated content
      setFormData(prev => ({
        ...prev,
        objective: generatedObjective,
        activities: generatedActivity,
        reflection: generatedReflection,
        bbm: 'Lain-lain (nyatakan)',
      }));
      setCustomBbm(generatedTeachingAids);

    } catch (error: any) {
      console.error("Groq AI Error Details:", error);
      const finalMessage = `Gagal menjana kandungan AI.\n\nPunca Sebenar: ${error.message}\n\nSila pastikan Kunci API anda sah dan akaun Groq anda aktif.`;
      alert(finalMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleJawiConversion = async () => {
    if (!groqApiKey) {
      alert('Sila masukkan Kunci API Groq anda di halaman Tetapan terlebih dahulu.');
      return;
    }

    if (!formData.objective && !formData.activities) {
      alert("Sila jana kandungan RPH rumi terlebih dahulu.");
      return;
    }

    setLoading(true);
    const groq = new Groq({ apiKey: groqApiKey, dangerouslyAllowBrowser: true });

    try {
      const conversionPrompt = `Tukarkan teks Bahasa Melayu (Rumi) berikut kepada tulisan Jawi yang betul dan standard. Berikan hasil dalam format JSON dengan kunci: "objective", "activities", "reflection", "bbm".
      
      Rumi Objective: ${formData.objective}
      Rumi Activities: ${formData.activities}
      Rumi Reflection: ${formData.reflection}
      Rumi BBM: ${formData.bbm === 'Lain-lain (nyatakan)' ? customBbm : formData.bbm}
      
      HANYA berikan JSON sahaja tanpa sebarang teks lain.`;

      const response = await groq.chat.completions.create({
        messages: [{ role: "user", content: conversionPrompt }],
        model: "llama-3.3-70b-versatile",
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{}');

      setFormData(prev => ({
        ...prev,
        objective: result.objective || prev.objective,
        activities: result.activities || prev.activities,
        reflection: result.reflection || prev.reflection,
        language: 'JAWI',
        bbm: 'Lain-lain (nyatakan)'
      }));
      
      if (result.bbm) {
        setCustomBbm(result.bbm);
      }

    } catch (error: any) {
      console.error("Jawi Conversion Error:", error);
      alert(`Gagal menukar ke Jawi: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalBbmValue = formData.bbm === 'Lain-lain (nyatakan)' ? customBbm : (formData.bbm || '');
    const fullData: ERPHData = {
      id: formData.id || Math.random().toString(36).substr(2, 9),
      teacherId: user.id,
      teacherName: user.name,
      week: formData.week || 1,
      date: formData.date || new Date().toISOString().split('T')[0],
      day: formData.day || 'Isnin',
      startTime: formData.startTime || '08:00',
      endTime: formData.endTime || '09:00',
      className: formData.className || '',
      classTitle: formData.classTitle || '',
      subject: formData.subject || '',
      title: formData.title || '',
      field: formData.field || '',
      sk: formData.sk || '',
      sp: formData.sp || '',
      core: formData.core || '',
      language: formData.language || 'BM',
      objective: formData.objective || '',
      activities: formData.activities || '',
      reflection: formData.reflection || '',
      bbm: finalBbmValue,
      status: ERPHStatus.SELESAI,
    };
    onSave(fullData);
  };

  const handleSaveDraft = () => {
    const finalBbmValue = formData.bbm === 'Lain-lain (nyatakan)' ? customBbm : (formData.bbm || '');
    const fullData: ERPHData = {
      id: formData.id || Math.random().toString(36).substr(2, 9),
      teacherId: user.id,
      teacherName: user.name,
      week: formData.week || 1,
      date: formData.date || new Date().toISOString().split('T')[0],
      day: formData.day || 'Isnin',
      startTime: formData.startTime || '08:00',
      endTime: formData.endTime || '09:00',
      className: formData.className || '',
      classTitle: formData.classTitle || '',
      subject: formData.subject || '',
      title: formData.title || '',
      field: formData.field || '',
      sk: formData.sk || '',
      sp: formData.sp || '',
      core: formData.core || '',
      language: formData.language || 'BM',
      objective: formData.objective || '',
      activities: formData.activities || '',
      reflection: formData.reflection || '',
      bbm: finalBbmValue,
      status: ERPHStatus.DRAFT,
    };
    onSave(fullData);
    
    setDraftSaved(true);
    setTimeout(() => {
      setDraftSaved(false);
      onCancel(); // Close form after saving draft
    }, 1500);
    alert('✅ Draf telah berjaya disimpan!');
  };

  const isJawiUI = formData.language === 'JAWI';

  return (
    <div className="max-w-5xl mx-auto pb-10 animate-fadeIn relative text-left">
      <div className="bg-white rounded-[2rem] premium-shadow border border-slate-100 p-6 md:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none rotate-12"><Book size={200} /></div>
        
        <div className="flex justify-between items-center mb-8 relative z-10">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              {initialData ? 'Kemaskini SMART RPH' : 'Penyediaan SMART RPH'}
            </h2>
            <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mt-1">Portal Digital Warga SSEMJ</p>
          </div>
          <button onClick={onCancel} className="p-3 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
          {/* Header Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Calendar size={12} className="text-blue-600" /> Minggu & Tarikh
              </label>
              <div className="flex gap-2">
                <select className="flex-1 p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" value={Number(formData.week ?? 1)} onChange={e => handleFieldChange('week', parseInt(e.target.value))}>
                  {WEEKS.map(w => <option key={w} value={w}>M{w}</option>)}
                </select>
                <input type="date" className="flex-[2] p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" value={formData.date} onChange={e => handleFieldChange('date', e.target.value)} />
              </div>
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Clock size={12} className="text-blue-600" /> Slot Waktu PdP
              </label>
              <div className="flex items-center gap-2">
                <input type="time" className="flex-1 p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" value={formData.startTime} onChange={e => handleFieldChange('startTime', e.target.value)} />
                <span className="text-slate-300 font-black text-[10px]">KE</span>
                <input type="time" className="flex-1 p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" value={formData.endTime} onChange={e => handleFieldChange('endTime', e.target.value)} />
                <div className="flex bg-slate-200/50 p-1 rounded-lg ml-2">
                  {LANGUAGES.map(l => (
                    <button key={l.value} type="button" onClick={() => handleFieldChange('language', l.value)} className={`px-3 py-1.5 rounded-md text-[9px] font-black transition-all ${formData.language === l.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                      {l.value}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Curriculum Selection Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Kandungan Kurikulum</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest">Mata Pelajaran</label>
                <select className="w-full p-3.5 bg-white border border-slate-200 rounded-xl font-extrabold text-xs outline-none" value={String(formData.subject ?? '')} onChange={e => handleFieldChange('subject', e.target.value)}>
                  <option value="">Pilih Subjek</option>
                  {masterData.subjects.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
               </div>
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest">Tingkatan</label>
                <select className="w-full p-3.5 bg-white border border-slate-200 rounded-xl font-extrabold text-xs outline-none disabled:opacity-30" disabled={!formData.subject} value={String(formData.className ?? '')} onChange={e => handleFieldChange('className', e.target.value)}>
                  <option value="">Pilih Tingkatan</option>
                  {availableForms.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
               </div>
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-blue-600 uppercase ml-1 tracking-widest">Nama Kelas</label>
                <select className="w-full p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl font-black text-xs outline-none" disabled={!formData.className} value={String(formData.classTitle ?? '')} onChange={e => handleFieldChange('classTitle', e.target.value)}>
                  <option value="">Pilih Nama Kelas</option>
                  {availableClassTitles.map(ct => <option key={ct} value={ct}>{ct}</option>)}
                </select>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest flex items-center gap-2"><Edit3 size={12}/> Tajuk PdP</label>
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" disabled={!formData.className} value={String(formData.title ?? '')} onChange={e => handleFieldChange('title', e.target.value)}>
                  <option value="">Pilih Tajuk</option>
                  {availableTitles.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
               </div>
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest flex items-center gap-2"><Layers size={12}/> Bidang / Tema</label>
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" disabled={!formData.title} value={String(formData.field ?? '')} onChange={e => handleFieldChange('field', e.target.value)}>
                  <option value="">Pilih Bidang</option>
                  {availableFields.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest flex items-center gap-2"><Target size={12}/> Standard Kandungan (SK)</label>
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl font-medium text-[11px] outline-none" disabled={!formData.field} value={String(formData.sk ?? '')} onChange={e => handleFieldChange('sk', e.target.value)}>
                  <option value="">Pilih SK</option>
                  {availableSKs.map(sk => <option key={sk} value={sk}>{sk}</option>)}
                </select>
               </div>
               <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-widest flex items-center gap-2"><Activity size={12}/> Standard Pembelajaran (SP)</label>
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl font-medium text-[11px] outline-none" disabled={!formData.sk} value={String(formData.sp ?? '')} onChange={e => handleFieldChange('sp', e.target.value)}>
                  <option value="">Pilih SP</option>
                  {availableSPs.map(sp => <option key={sp} value={sp}>{sp}</option>)}
                </select>
               </div>
            </div>

            <div className="p-4 bg-blue-600 text-white rounded-2xl shadow-lg flex items-center gap-4">
              <div className="bg-white/20 p-2 rounded-lg"><Info size={16} /></div>
              <div className="flex-1">
                <p className="text-[8px] font-black uppercase tracking-widest text-blue-100">Nilai / Kemahiran / Teras</p>
                <p className="text-sm font-black italic">{formData.core || "Sila lengkapkan pilihan SP..."}</p>
              </div>
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={handleBulkAiGenerate} 
                  disabled={loading} 
                  className="bg-white text-blue-600 px-4 py-2 rounded-xl font-black text-[10px] uppercase flex items-center gap-2 hover:bg-blue-50 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  Jana AI
                </button>
                <button 
                  type="button" 
                  onClick={handleJawiConversion} 
                  disabled={loading || (!formData.objective && !formData.activities)} 
                  className="bg-blue-500 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase flex items-center gap-2 hover:bg-blue-400 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  Tukarkan ejaan ke JAWI
                </button>
              </div>
            </div>
          </div>

          {/* AI Content Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest flex items-center gap-2"><PenTool size={12}/> Objektif Pembelajaran</label>
              <textarea rows={4} dir={isJawiUI ? "rtl" : "ltr"} className={`w-full p-4 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none leading-relaxed ${isJawiUI ? 'font-jawi text-2xl' : ''}`} value={formData.objective || ''} onChange={e => handleFieldChange('objective', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest flex items-center gap-2"><Activity size={12}/> Aktiviti PdP</label>
              <div className="relative">
                <textarea 
                  rows={4} 
                  dir={isJawiUI ? "rtl" : "ltr"}
                  className={`w-full p-4 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none leading-relaxed ${isJawiUI ? 'font-jawi text-2xl' : ''}`} 
                  value={formData.activities || ''} 
                  onChange={e => handleFieldChange('activities', e.target.value)} 
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest flex items-center gap-2"><Layers size={12}/> BBM</label>
              <div className="space-y-2">
                <select className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none" value={String(formData.bbm ?? '')} onChange={e => handleFieldChange('bbm', e.target.value)}>
                  {BBM_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
                {formData.bbm === 'Lain-lain (nyatakan)' && (
                  <input type="text" className={`w-full p-3 bg-blue-50/50 border border-blue-100 rounded-xl font-bold text-xs outline-none ${isJawiUI ? 'font-jawi text-xl' : ''}`} placeholder="Nyatakan BBM..." value={customBbm} onChange={e => setCustomBbm(e.target.value)} />
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest flex items-center gap-2"><MessageSquare size={12}/> Refleksi</label>
              <textarea rows={3} dir={isJawiUI ? "rtl" : "ltr"} className={`w-full p-4 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none leading-relaxed ${isJawiUI ? 'font-jawi text-2xl' : ''}`} value={formData.reflection || ''} onChange={e => handleFieldChange('reflection', e.target.value)} />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={handleSaveDraft} className="flex-[2] bg-emerald-500 text-white py-4 rounded-xl font-black text-base hover:bg-emerald-600 shadow-lg transition-all flex items-center justify-center gap-3">
              <CheckCircle size={18} /> Simpan Draf
            </button>
            <button type="button" onClick={() => setShowPreview(true)} className="flex-1 bg-slate-900 text-white py-4 rounded-xl font-black text-sm hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
              <Eye size={16} /> Pratinjau
            </button>
          </div>
        </form>
      </div>

      {showPreview && (
        <ERPHPreview 
          erphs={[{ ...formData, bbm: formData.bbm === 'Lain-lain (nyatakan)' ? customBbm : (formData.bbm || '') } as ERPHData]} 
          onBack={() => setShowPreview(false)} 
        />
      )}
    </div>
  );
};

export default ERPHForm;
