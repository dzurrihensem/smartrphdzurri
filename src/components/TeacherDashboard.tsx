
import React, { useState, useMemo } from 'react';
import { UserProfile, ERPHData, ERPHStatus, WeeklyBundle, Resource, DskpLink, AppNotification } from '../types';
import { 
  Calendar, FileText, CheckCircle2, Clock, Plus, Pencil, Copy, Eye, FileDown, AlertCircle, SendHorizontal, Layers, ChevronRight, UserCheck, Filter, ChevronDown, 
  BookOpen, LayoutGrid, BarChart3, MessageCircle, Info, ExternalLink, X, Link as LinkIcon, Share2, Search, ArrowRight, Bell
} from 'lucide-react';
import { WEEKS } from '../constants';

import ResourceCenter from './ResourceCenter';

interface TeacherDashboardProps {
  user: UserProfile;
  erphs: ERPHData[];
  bundles: WeeklyBundle[];
  teachers: UserProfile[];
  masterData?: { resources: Resource[], dskpLinks?: DskpLink[] };
  onAddNew: () => void;
  onEdit: (erph: ERPHData) => void;
  onCopy: (erph: ERPHData) => void;
  onView: (erph: ERPHData) => void;
  onShare: (erph: ERPHData, recipientId: string) => void;
  onViewWeek?: (week: number) => void;
  onBulkSubmit?: (week: number, pdfBase64?: string) => void;
  onNavigate?: (view: string) => void;
  onSync?: () => void;
  onAddResource?: (resource: Omit<Resource, 'id' | 'uploadedAt'>) => void;
  onDeleteResource?: (id: string) => void;
  notifications?: AppNotification[];
}

const UTILITY_MENUS = [
  { id: 'TAKWIM', label: 'Takwim', icon: Calendar, color: 'bg-blue-600' },
  { id: 'RPT', label: 'RPT', icon: BookOpen, color: 'bg-indigo-600' },
  { id: 'DSKP_COLL', label: 'DSKP', icon: Layers, color: 'bg-violet-600' },
  { id: 'ANALYSIS', label: 'Analisis', icon: BarChart3, color: 'bg-purple-600' },
  { id: 'SCHEDULE', label: 'Jadual', icon: LayoutGrid, color: 'bg-fuchsia-600' },
  { id: 'CHAT', label: 'Notifikasi', icon: MessageCircle, color: 'bg-pink-600' },
  { id: 'REKOD_PENCERAPAN', label: 'Pencerapan', icon: UserCheck, color: 'bg-emerald-600' },
];

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ 
  user, erphs, bundles, teachers, masterData, 
  onAddNew, onEdit, onCopy, onView, onShare, onViewWeek, onBulkSubmit, onNavigate, onSync, 
  onAddResource, onDeleteResource,
  notifications = [] 
}) => {
  const [weekFilter, setWeekFilter] = useState<number | 'all'>('all'); 
  const [rangeFilter, setRangeFilter] = useState<number>(0); 
  const [activeResView, setActiveResView] = useState<string | null>(null);
  const [sharingErph, setSharingErph] = useState<ERPHData | null>(null);
  const [shareSearch, setShareSearch] = useState('');

  const otherTeachers = useMemo(() => {
    return teachers.filter(t => t.id !== user.id && t.name.toLowerCase().includes(shareSearch.toLowerCase()));
  }, [teachers, user.id, shareSearch]);

  const ranges = [
    { label: 'M1-10', start: 1, end: 10 },
    { label: 'M11-20', start: 11, end: 20 },
    { label: 'M21-30', start: 21, end: 30 },
    { label: 'M31-40', start: 31, end: 40 },
    { label: 'M41-55', start: 41, end: 55 },
  ];

  const activeWeeks = useMemo(() => {
    const set = new Set();
    erphs.forEach(e => set.add(e.week));
    return set;
  }, [erphs]);

  const filteredErphs = weekFilter === 'all' ? erphs : erphs.filter(e => e.week === weekFilter);

  const groupedByWeek = filteredErphs.reduce((acc, erph) => {
    if (!acc[erph.week]) acc[erph.week] = [];
    acc[erph.week].push(erph);
    return acc;
  }, {} as Record<number, ERPHData[]>);

  const sortedWeeks = Object.keys(groupedByWeek)
    .map(Number)
    .sort((a, b) => b - a);

  const stats = {
    draft: erphs.filter(e => e.status === ERPHStatus.DRAFT).length,
    hantaranMingguan: bundles.length,
    belumDisahkan: bundles.filter(b => b.status_proses !== 'DISEMAK' && (!b.linkPdfSelesai || b.linkPdfSelesai.trim() === "")).length,
  };

  const getResourcesFor = (viewId: string) => {
    return masterData?.resources?.filter(r => r.targetView === viewId) || [];
  };

  const dskpLinks = masterData?.dskpLinks || [];

  return (
    <div className="space-y-8 md:space-y-16 animate-fadeIn text-left pb-24 md:pb-20">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-1">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight flex items-center gap-3">
            Hi, <span className="text-blue-600">{user.name.split(' ').slice(0, 2).join(' ')}</span>
            <button 
              onClick={() => onNavigate?.('CHAT')}
              className="relative p-2 text-slate-400 hover:text-blue-600 transition-all active:scale-90"
              title="Notifikasi"
            >
              <Bell size={24} className="md:w-7 md:h-7" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white"></span>
                </span>
              )}
            </button>
          </h1>
          <p className="text-slate-400 font-bold mt-1 text-[9px] md:text-[10px] uppercase tracking-widest">Sekolah Seni Malaysia Johor • SMART Portal</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <button onClick={onSync} className="flex items-center justify-center gap-3 bg-white border-2 border-slate-100 text-slate-600 px-6 md:px-8 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black hover:bg-slate-50 transition-all active:scale-95 w-full md:w-auto">
            <Clock size={20} className="md:w-6 md:h-6 text-blue-600" />
            <span className="uppercase text-[11px] md:text-xs tracking-widest">Kemaskini</span>
          </button>
          <button onClick={onAddNew} className="flex items-center justify-center gap-3 bg-slate-900 text-white px-6 md:px-10 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black hover:bg-blue-600 shadow-xl transition-all active:scale-95 w-full md:w-auto">
            <Plus size={20} className="md:w-6 md:h-6" />
            <span className="uppercase text-[11px] md:text-xs tracking-widest">Bina RPH Baharu</span>
          </button>
        </div>
      </div>

      {/* Stats Section - Horizontal Scroll on Mobile */}
      <div className="flex overflow-x-auto pb-4 hide-scrollbar md:grid md:grid-cols-3 gap-4 md:gap-8 snap-x-mandatory">
        <div className="flex-none w-[75vw] md:w-auto bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex items-center gap-5 md:gap-8 group snap-center">
          <div className="p-4 md:p-6 bg-slate-50 text-slate-400 rounded-2xl md:rounded-[1.8rem] shadow-inner"><Clock size={24} className="md:w-8 md:h-8" /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Draf</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.draft}</p>
          </div>
        </div>
        <div className="flex-none w-[75vw] md:w-auto bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex items-center gap-5 md:gap-8 group snap-center">
          <div className="p-4 md:p-6 bg-blue-50 text-blue-600 rounded-2xl md:rounded-[1.8rem] shadow-inner"><FileText size={24} className="md:w-8 md:h-8" /></div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Dihantar</p>
            <p className="text-3xl md:text-5xl font-black text-slate-900">{stats.hantaranMingguan}</p>
          </div>
        </div>
        <div className="flex-none w-[75vw] md:w-auto bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 flex items-center gap-5 md:gap-8 group snap-center">
          <div className={`p-4 md:p-6 rounded-2xl md:rounded-[1.8rem] shadow-inner ${stats.belumDisahkan > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
            {stats.belumDisahkan > 0 ? <AlertCircle size={24} className="md:w-8 md:h-8" /> : <CheckCircle2 size={24} className="md:w-8 md:h-8" />}
          </div>
          <div>
            <p className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Baki</p>
            <p className={`text-3xl md:text-5xl font-black ${stats.belumDisahkan > 0 ? 'text-amber-600' : 'text-slate-900'}`}>{stats.belumDisahkan}</p>
          </div>
        </div>
      </div>

      {/* Utility Menus Grid */}
      <div className="space-y-6">
         <div className="flex items-center gap-3 px-1">
            <div className="w-2 h-6 md:h-10 bg-slate-900 rounded-full"></div>
            <h2 className="font-black text-slate-900 text-lg md:text-xl tracking-tight uppercase">Sumber & Utiliti</h2>
         </div>
         <div className="grid grid-cols-4 md:grid-cols-7 gap-3 md:gap-6">
            {UTILITY_MENUS.map(menu => (
              <button 
                key={menu.id} 
                onClick={() => {
                  if (menu.id === 'ANALYSIS') {
                    onNavigate?.('ANALYSIS');
                  } else if (menu.id === 'CHAT') {
                    onNavigate?.('CHAT');
                  } else if (menu.id === 'SCHEDULE') {
                    onNavigate?.('TIMETABLE');
                  } else if (menu.id === 'REKOD_PENCERAPAN') {
                    onNavigate?.('REKOD_PENCERAPAN');
                  } else {
                    setActiveResView(activeResView === menu.id ? null : menu.id);
                  }
                }}
                className={`relative overflow-hidden p-4 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] flex flex-col items-center text-center gap-2 md:gap-4 transition-all hover:scale-105 ${activeResView === menu.id ? 'bg-slate-900 text-white shadow-2xl' : 'bg-white premium-shadow border border-slate-100 text-slate-600'}`}
              >
                {menu.id === 'CHAT' && notifications.length > 0 && (
                  <div className="absolute top-4 right-4 md:top-8 md:right-8 flex items-center justify-center">
                    <span className="absolute inline-flex h-3 w-3 rounded-full bg-pink-400 opacity-75 animate-ping"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-600"></span>
                  </div>
                )}
                <div className={`p-3 md:p-5 rounded-xl md:rounded-2xl ${activeResView === menu.id ? 'bg-white/10' : menu.color + ' text-white shadow-lg shadow-blue-100'}`}>
                  <menu.icon size={18} className="md:w-6 md:h-6" />
                </div>
                <span className="text-[8px] md:text-[10px] font-black uppercase tracking-tighter md:tracking-tight">{menu.label}</span>
              </button>
            ))}
         </div>

         {activeResView && (
           <ResourceCenter 
             viewId={activeResView}
             label={UTILITY_MENUS.find(m => m.id === activeResView)?.label || ''}
             resources={masterData?.resources || []}
             user={user}
             teachers={teachers}
             onAdd={(res) => onAddResource?.(res)}
             onDelete={(id) => {
               const res = masterData?.resources?.find(r => r.id === id);
               if (user.role === 'ADMIN' || (res && res.uploaderId === user.id)) {
                 onDeleteResource?.(id);
               } else {
                 alert('Anda hanya boleh memadam bahan yang anda muat naik sendiri.');
               }
             }}
             onClose={() => setActiveResView(null)}
           />
         )}
      </div>

      {/* Status Pengesahan Mingguan - Horizontal Scroll for Mobile */}
      <div className="bg-white rounded-[2.5rem] md:rounded-[3.5rem] premium-shadow border border-slate-100 overflow-hidden">
        <div className="p-6 md:p-12 border-b border-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/30 text-left">
           <div className="flex items-center gap-4">
            <div className="w-2 h-8 md:h-12 bg-blue-600 rounded-full shadow-lg"></div>
            <div>
              <h2 className="font-black text-slate-900 text-lg md:text-2xl tracking-tight uppercase">Status Pengesahan</h2>
              <p className="text-[8px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Semakan Rasmi Mingguan</p>
            </div>
          </div>
        </div>
        <div className="flex overflow-x-auto p-4 md:p-8 gap-4 text-left hide-scrollbar snap-x-mandatory scroll-smooth">
           {bundles.length === 0 ? (
             <div className="col-span-full py-12 flex flex-col items-center text-slate-300 w-full">
                <FileDown size={48} className="opacity-20 mb-2" />
                <p className="text-[9px] font-black uppercase tracking-widest">Tiada hantaran</p>
             </div>
           ) : (
             bundles.map((bundle, idx) => {
               const isReviewed = bundle.status_proses === 'DISEMAK' || (bundle.linkPdfSelesai && bundle.linkPdfSelesai.trim() !== "");
               const finalLink = (bundle.linkPdfSelesai && bundle.linkPdfSelesai.trim() !== "") 
                                ? bundle.linkPdfSelesai 
                                : (bundle.jana_url || bundle.pdfBase64);

               return (
                 <div key={idx} className={`flex-none w-[260px] md:w-[280px] p-4 md:p-5 bg-white rounded-[1.5rem] md:rounded-[2rem] border transition-all flex flex-col justify-between min-h-[220px] md:min-h-[240px] snap-center ${isReviewed ? 'border-emerald-200 shadow-emerald-50' : 'border-slate-100 premium-shadow group hover:border-blue-300'}`}>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                         <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest border ${isReviewed ? 'bg-emerald-600 text-white border-emerald-400 shadow-md' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                            {isReviewed ? 'DISEMAK' : 'MENUNGGU'}
                         </span>
                         <span className="text-[7px] font-black text-slate-300 uppercase">{bundle.timestamp.split(' ')[0]}</span>
                      </div>
                      <h3 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-tight line-clamp-1">{bundle.week}</h3>
                    </div>
                    <div className="pt-2 md:pt-3 space-y-2">
                      {isReviewed ? (
                        <div className="space-y-2">
                           <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-[1rem]">
                             <p className="text-[7px] font-black text-emerald-600 uppercase mb-0.5 flex items-center gap-1"><UserCheck size={10}/> Ulasan:</p>
                             <p className="text-[8px] italic text-emerald-800 line-clamp-2 leading-tight">"{bundle.comment || "Rekod telah disemak."}"</p>
                           </div>
                           <button 
                             onClick={() => finalLink && window.open(finalLink, '_blank')}
                             className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 text-white py-2.5 rounded-lg md:rounded-xl font-black text-[8px] md:text-[9px] uppercase shadow-lg hover:bg-emerald-700 transition-all active:scale-95"
                           >
                             <FileDown size={14} /> Lihat Template Rasmi
                           </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-slate-50 border border-slate-100 rounded-[1rem]">
                            <p className="text-[7px] font-black text-slate-400 uppercase mb-0.5">Status:</p>
                            <p className="text-[8px] font-bold text-slate-500 leading-tight uppercase">Sedang Diproses</p>
                          </div>
                          <button 
                            onClick={() => {
                              const weekNum = parseInt(bundle.week.replace(/[^0-9]/g, ''));
                              onViewWeek?.(weekNum);
                            }}
                            className="w-full flex items-center justify-center gap-1.5 bg-white text-slate-500 py-2.5 rounded-lg md:rounded-xl font-black text-[8px] md:text-[9px] uppercase border border-slate-200 hover:border-blue-400 hover:text-blue-600 transition-all active:scale-95"
                          >
                            <Eye size={14} /> Lihat Draf Template
                          </button>
                        </div>
                      )}
                    </div>
                 </div>
               );
             })
           )}
        </div>
      </div>

      {/* Filter and Log Section */}
      <div className="space-y-6">
        <div className="bg-white p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] premium-shadow border border-slate-100">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                <Filter size={16} className="md:w-5 md:h-5" />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-black text-slate-900 uppercase tracking-tight leading-none">Log Rekod PdP</h3>
                <p className="text-[8px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Arkib Digital Harian</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:flex-1">
              <div className="relative group w-full">
                 <select 
                   className="w-full h-12 md:h-14 pl-5 pr-10 bg-slate-50 border border-slate-100 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-blue-100 focus:bg-white transition-all appearance-none"
                   value={weekFilter === 'all' ? 'all' : rangeFilter}
                   onChange={(e) => {
                     const val = e.target.value;
                     if (val === 'all') {
                       setWeekFilter('all');
                     } else {
                       const idx = parseInt(val);
                       setRangeFilter(idx);
                       setWeekFilter(ranges[idx].start);
                     }
                   }}
                 >
                   <option value="all">Semua Rekod</option>
                   {ranges.map((range, idx) => (
                     <option key={idx} value={idx}>{range.label}</option>
                   ))}
                 </select>
                 <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-hover:text-blue-600 transition-colors" />
              </div>

              {weekFilter !== 'all' && (
                <div className="flex overflow-x-auto pb-1 hide-scrollbar w-full">
                  <div className="flex items-center gap-2">
                    {WEEKS.slice(ranges[rangeFilter].start - 1, ranges[rangeFilter].end).map(w => {
                       const isSelected = weekFilter === w;
                       const hasData = activeWeeks.has(w);
                       return (
                        <button 
                          key={w} 
                          onClick={() => setWeekFilter(w)}
                          className={`relative h-10 w-10 md:h-12 md:w-12 flex-none rounded-xl text-[9px] md:text-[10px] font-black transition-all border flex items-center justify-center ${isSelected ? 'bg-blue-600 text-white border-blue-500 shadow-md' : 'bg-white hover:border-blue-400 text-slate-900 border-slate-100'}`}
                        >
                          M{w}
                          {hasData && <div className={`absolute top-1 right-1 w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-600 animate-pulse'}`}></div>}
                        </button>
                       );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {weekFilter !== 'all' && filteredErphs.length > 0 && (
           <div className="bg-gradient-to-br from-slate-900 to-blue-950 p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl animate-slideUp relative overflow-hidden">
              <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><SendHorizontal size={100} /></div>
              <div className="flex items-center gap-4 md:gap-6 relative z-10">
                 <div className="p-4 bg-white/10 rounded-xl backdrop-blur-md border border-white/10">
                   <Layers size={24} className="md:w-8 md:h-8" />
                 </div>
                 <div>
                    <h3 className="text-lg md:text-xl font-black uppercase tracking-tight">Hantar RPH minggu {weekFilter}</h3>
                    <p className="text-blue-200 text-[8px] md:text-[9px] font-bold uppercase tracking-widest mt-0.5">{filteredErphs.length} Rekod Sedia Dihantar</p>
                 </div>
              </div>
              <button 
                onClick={() => onViewWeek?.(weekFilter as number)}
                className="w-full md:w-auto bg-blue-600 text-white px-8 md:px-10 py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-3 hover:bg-blue-500 transition-all shadow-lg active:scale-95 relative z-10"
              >
                <SendHorizontal size={18} />
                Preview& Hantar RPH
              </button>
           </div>
        )}

        {/* Daily Log - Compact Cards and Scrolling for Mobile */}
        <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] premium-shadow border border-slate-100 overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100">
             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Aliran Kerja Harian</span>
          </div>
          
          <div className="max-h-[450px] md:max-h-[600px] overflow-y-auto custom-scrollbar">
            {erphs.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-300">
                 <FileText size={40} className="mb-2 opacity-10" />
                 <p className="text-[9px] font-black uppercase tracking-widest">Tiada rekod harian</p>
              </div>
            ) : (
              <div className="flex flex-col">
                {sortedWeeks.length === 0 ? (
                  <div className="py-20 text-center text-slate-400">
                    <p className="font-black text-[9px] uppercase tracking-widest">Tiada rekod untuk Minggu {weekFilter}</p>
                  </div>
                ) : sortedWeeks.map(week => (
                  <div key={week} className="border-b last:border-0 border-slate-100">
                    <div className="bg-slate-50/20 px-6 md:px-8 py-3 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-sm z-10 border-b border-slate-50">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Minggu {week}</span>
                      <span className="text-[8px] font-black text-slate-400 uppercase bg-white px-2 py-0.5 rounded-md border border-slate-100">{groupedByWeek[week].length}</span>
                    </div>
                    
                    {/* Desktop View: Table */}
                    <div className="hidden md:block">
                      <table className="w-full text-left">
                        <tbody className="divide-y divide-slate-50">
                          {groupedByWeek[week].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(erph => (
                            <tr key={erph.id} className="group hover:bg-blue-50/20 transition-colors">
                              <td className="px-8 py-4 w-[25%]">
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-extrabold text-slate-900 tracking-tight">{erph.date}</span>
                                  <span className="text-[8px] font-bold text-slate-400 uppercase">{erph.day}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 w-[40%]">
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-black text-slate-800 uppercase line-clamp-1">{erph.subject}</span>
                                  <span className="text-[8px] font-bold text-slate-400 uppercase">{erph.className} • {erph.classTitle}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 w-[15%]">
                                <span className={`px-2 py-0.5 rounded-md text-[7px] font-black uppercase tracking-tighter border ${
                                  erph.status === ERPHStatus.REVIEWED ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                  erph.status === ERPHStatus.SELESAI ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                                  'bg-slate-50 text-slate-400 border-slate-100'
                                }`}>
                                  {erph.status === ERPHStatus.REVIEWED ? 'DISEMAK' : erph.status === ERPHStatus.SELESAI ? 'DIHANTAR' : 'DRAF'}
                                </span>
                              </td>
                              <td className="px-8 py-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                                   <button onClick={() => onView(erph)} className="p-2 bg-white text-slate-400 hover:text-blue-600 border border-slate-100 rounded-lg transition-all"><Eye size={14} /></button>
                                   <button onClick={() => onEdit(erph)} className="p-2 bg-white text-slate-400 hover:text-amber-500 border border-slate-100 rounded-lg transition-all"><Pencil size={14} /></button>
                                   <button onClick={() => onCopy(erph)} className="p-2 bg-white text-slate-400 hover:text-indigo-600 border border-slate-100 rounded-lg transition-all"><Copy size={14} /></button>
                                   <button onClick={() => setSharingErph(erph)} className="p-2 bg-white text-slate-400 hover:text-emerald-600 border border-slate-100 rounded-lg transition-all"><Share2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View: Compact Cards */}
                    <div className="md:hidden flex flex-col divide-y divide-slate-50">
                      {groupedByWeek[week].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(erph => (
                        <div key={erph.id} className="p-4 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/50">
                           <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-slate-900">{erph.date}</span>
                                <span className={`px-1.5 py-0.5 rounded-[4px] text-[6px] font-black uppercase border ${
                                  erph.status === ERPHStatus.REVIEWED ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                  erph.status === ERPHStatus.SELESAI ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                                  'bg-slate-50 text-slate-400 border-slate-100'
                                }`}>
                                  {erph.status === ERPHStatus.REVIEWED ? 'SEM' : erph.status === ERPHStatus.SELESAI ? 'HAN' : 'DRA'}
                                </span>
                              </div>
                              <p className="text-[8px] font-black text-slate-500 uppercase truncate max-w-[180px]">{erph.subject}</p>
                              <p className="text-[7px] font-bold text-slate-300 uppercase">{erph.day} • {erph.className} {erph.classTitle}</p>
                           </div>
                           <div className="flex items-center gap-1">
                              <button onClick={() => onView(erph)} className="p-2 bg-slate-50 text-slate-400 rounded-lg active:bg-blue-100 active:text-blue-600 transition-colors"><Eye size={14} /></button>
                              <button onClick={() => onEdit(erph)} className="p-2 bg-slate-50 text-slate-400 rounded-lg active:bg-amber-100 active:text-amber-600 transition-colors"><Pencil size={14} /></button>
                              <button onClick={() => onCopy(erph)} className="p-2 bg-slate-50 text-slate-400 rounded-lg active:bg-indigo-100 active:text-indigo-600 transition-colors"><Copy size={14} /></button>
                              <button onClick={() => setSharingErph(erph)} className="p-2 bg-slate-50 text-slate-400 rounded-lg active:bg-emerald-100 active:text-emerald-600 transition-colors"><Share2 size={14} /></button>
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex justify-center">
             <button onClick={onSync} className="flex items-center gap-2 text-[8px] font-black text-blue-600 uppercase hover:underline">
               <SendHorizontal size={10} className="rotate-90"/> Kemaskini Rekod Terkini
             </button>
          </div>
        </div>
      </div>
      {/* Share Modal */}
      {sharingErph && (
        <div className="fixed inset-0 z-[600] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                  <Share2 size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 uppercase tracking-tight leading-none">Kongsi RPH</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Pilih rakan untuk dikongsi</p>
                </div>
              </div>
              <button onClick={() => { setSharingErph(null); setShareSearch(''); }} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Cari nama rakan..."
                  value={shareSearch}
                  onChange={(e) => setShareSearch(e.target.value)}
                  className="w-full h-12 pl-12 pr-6 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
                />
              </div>

              <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-2">
                {otherTeachers.length === 0 ? (
                  <div className="py-12 text-center text-slate-300">
                    <p className="text-[10px] font-black uppercase tracking-widest">Tiada rakan dijumpai</p>
                  </div>
                ) : (
                  otherTeachers.map(teacher => (
                    <button 
                      key={teacher.id}
                      onClick={() => {
                        onShare(sharingErph, teacher.id);
                        setSharingErph(null);
                        setShareSearch('');
                        alert(`RPH telah dikongsi kepada ${teacher.name}`);
                      }}
                      className="w-full p-4 flex items-center gap-4 rounded-2xl border border-slate-50 hover:bg-emerald-50 hover:border-emerald-100 transition-all text-left group"
                    >
                      {teacher.photoUrl && teacher.photoUrl.trim() !== "" ? (
                        <img 
                          src={teacher.photoUrl} 
                          className="w-10 h-10 rounded-lg object-cover border-2 border-white shadow-sm" 
                          alt="" 
                          referrerPolicy="no-referrer"
                          onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name || 'U')}&background=random`; }}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 font-black text-xs">
                          {(teacher.name || 'U').charAt(0)}
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-[11px] font-black text-slate-900 uppercase group-hover:text-emerald-700 transition-colors">{teacher.name}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{teacher.designation}</p>
                      </div>
                      <ArrowRight size={16} className="text-slate-200 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
