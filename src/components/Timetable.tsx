
import React, { useState, useMemo } from 'react';
import { UserProfile, ERPHData, MasterData } from '../types';
import { ChevronLeft, Calendar, Clock, Filter, LayoutGrid, BookOpen, MapPin } from 'lucide-react';

interface TimetableProps {
  user: UserProfile;
  erphs: ERPHData[];
  masterData: MasterData;
  onBack: () => void;
}

const DAYS = ['ISNIN', 'SELASA', 'RABU', 'KHAMIS', 'JUMAAT'];
const START_TIME = 7.5; // 07:30
const END_TIME = 18; // 18:00
const SLOT_HEIGHT = 80; // px per 30 mins on desktop
const MOBILE_SLOT_HEIGHT = 100; // px per 30 mins on mobile

const GRADIENTS = [
  { bg: 'from-blue-500 to-indigo-600', border: 'border-blue-300', text: 'text-white', subtext: 'text-blue-100', icon: 'text-blue-200' },
  { bg: 'from-emerald-400 to-teal-500', border: 'border-emerald-200', text: 'text-white', subtext: 'text-emerald-100', icon: 'text-emerald-200' },
  { bg: 'from-orange-400 to-rose-500', border: 'border-orange-200', text: 'text-white', subtext: 'text-orange-100', icon: 'text-orange-200' },
  { bg: 'from-purple-500 to-fuchsia-600', border: 'border-purple-300', text: 'text-white', subtext: 'text-purple-100', icon: 'text-purple-200' },
  { bg: 'from-cyan-500 to-blue-600', border: 'border-cyan-200', text: 'text-white', subtext: 'text-cyan-100', icon: 'text-cyan-200' },
  { bg: 'from-pink-500 to-rose-500', border: 'border-pink-300', text: 'text-white', subtext: 'text-pink-100', icon: 'text-pink-200' },
];

const Timetable: React.FC<TimetableProps> = ({ user, erphs, masterData, onBack }) => {
  const [selectedDay, setSelectedDay] = useState<string>(DAYS[0]); // Default to ISNIN
  const [selectedForm, setSelectedForm] = useState<string>('ALL');

  const forms = useMemo(() => {
    return ['ALL', ...Object.keys(masterData.classes || {})];
  }, [masterData.classes]);

  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = START_TIME; hour <= END_TIME; hour += 0.5) {
      const h = Math.floor(hour);
      const m = (hour % 1) * 60;
      slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    }
    return slots;
  }, []);

  const parseTime = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h + m / 60;
  };

  const timetableData = useMemo(() => {
    let filtered = erphs.filter(e => e.teacherId === user.id);
    
    if (selectedDay !== 'ALL') {
      filtered = filtered.filter(e => e.day.toUpperCase() === selectedDay);
    }
    
    if (selectedForm !== 'ALL') {
      filtered = filtered.filter(e => e.className === selectedForm);
    }

    return filtered.map(item => {
      const start = parseTime(item.startTime);
      const end = parseTime(item.endTime);
      const top = (start - START_TIME) * 2; // 2 slots per hour
      const height = (end - start) * 2;
      return { ...item, gridTop: top + 1, gridSpan: height };
    });
  }, [erphs, user.id, selectedDay, selectedForm]);

  return (
    <div className="min-h-screen bg-slate-50 animate-fadeIn pb-20">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 md:h-20 flex items-center justify-between">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold text-xs uppercase transition-all"
          >
            <ChevronLeft size={18} /> KEMBALI
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <LayoutGrid size={20} />
            </div>
            <h1 className="font-black text-slate-900 uppercase tracking-tight text-sm md:text-base">Jadual Waktu Peribadi</h1>
          </div>
          <div className="w-10 md:w-20"></div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
        {/* Filters - More compact on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div className="bg-white p-4 md:p-6 rounded-2xl md:rounded-[2rem] premium-shadow border border-slate-100 space-y-3 md:space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Calendar size={14} className="text-blue-600 md:w-4 md:h-4" />
              <span className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Pilih Hari</span>
            </div>
            <div className="flex flex-wrap gap-1.5 md:gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-wider transition-all border ${
                    selectedDay === day 
                      ? 'bg-blue-600 text-white border-blue-500 shadow-md' 
                      : 'bg-white text-slate-600 border-slate-100 hover:border-blue-200'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 md:p-6 rounded-2xl md:rounded-[2rem] premium-shadow border border-slate-100 space-y-3 md:space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Filter size={14} className="text-indigo-600 md:w-4 md:h-4" />
              <span className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Tingkatan</span>
            </div>
            <div className="flex flex-wrap gap-1.5 md:gap-2">
              {forms.map(form => (
                <button
                  key={form}
                  onClick={() => setSelectedForm(form)}
                  className={`px-3 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-wider transition-all border ${
                    selectedForm === form 
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md' 
                      : 'bg-white text-slate-600 border-slate-100 hover:border-indigo-200'
                  }`}
                >
                  {form === 'ALL' ? 'SEMUA' : form}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Timetable Grid View */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 px-1">
            <div className="w-2 h-6 bg-slate-900 rounded-full"></div>
            <h2 className="font-black text-slate-900 text-base md:text-lg tracking-tight uppercase">Jadual {selectedDay}</h2>
          </div>

          <div className="bg-white rounded-[2rem] md:rounded-[3rem] premium-shadow border border-slate-100 overflow-hidden">
            <div className="relative overflow-x-auto">
              <div className="min-w-[300px] relative flex">
                {/* Time Column */}
                <div className="w-16 md:w-24 flex-none bg-slate-50/80 backdrop-blur-sm border-r border-slate-200/60 z-20">
                  {timeSlots.map((time, idx) => (
                    <div 
                      key={time} 
                      className="flex items-start justify-center pt-2 relative"
                      style={{ height: `${idx === timeSlots.length - 1 ? 40 : 80}px` }}
                    >
                      <span className="text-[8px] md:text-[10px] font-black text-slate-400 tabular-nums bg-slate-50 px-1 rounded-sm">{time}</span>
                      {/* Little dot on the border */}
                      <div className="absolute right-[-3px] top-3 w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                    </div>
                  ))}
                </div>

                {/* Schedule Grid */}
                <div className="flex-1 relative bg-white" style={{ height: `${(timeSlots.length - 1) * 80}px` }}>
                  {/* Grid Lines */}
                  {timeSlots.map((_, idx) => (
                    <div 
                      key={idx} 
                      className="absolute left-0 right-0 border-b border-slate-200/60 border-dashed"
                      style={{ top: `${idx * 80}px`, height: '1px' }}
                    />
                  ))}

                  {/* Schedule Items */}
                  {timetableData.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 p-10 text-center">
                      <Clock size={40} className="opacity-10 mb-4" />
                      <p className="text-[10px] font-black uppercase tracking-widest">Tiada rekod PdP</p>
                    </div>
                  ) : (
                    timetableData.map((slot, idx) => {
                      const theme = GRADIENTS[idx % GRADIENTS.length];
                      return (
                      <div 
                        key={slot.id || idx}
                        className={`absolute left-2 right-2 md:left-4 md:right-4 rounded-xl md:rounded-2xl border-l-4 ${theme.border} bg-gradient-to-br ${theme.bg} p-3 md:p-4 shadow-md group hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 overflow-hidden`}
                        style={{ 
                          top: `${(slot.gridTop - 1) * 80 + 4}px`, 
                          height: `${slot.gridSpan * 80 - 8}px`,
                          zIndex: 10
                        }}
                      >
                        {/* Subtle glass overlay effect */}
                        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        
                        <div className="flex flex-col h-full justify-between relative z-10">
                          <div className="space-y-1">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <span className={`text-[7px] md:text-[8px] font-black ${theme.text} uppercase tracking-widest truncate drop-shadow-sm`}>{slot.subject}</span>
                              <span className={`text-[7px] md:text-[8px] font-bold ${theme.text} tabular-nums bg-black/10 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/20 w-fit shadow-sm`}>
                                {slot.startTime} - {slot.endTime}
                              </span>
                            </div>
                            <h3 className={`text-[10px] md:text-sm font-black ${theme.text} uppercase tracking-tight leading-tight line-clamp-2 drop-shadow-sm`}>
                              {slot.className} {slot.classTitle}
                            </h3>
                          </div>

                          <div className={`flex items-center gap-3 pt-2 border-t border-white/20 mt-auto`}>
                            <div className="flex items-center gap-1 min-w-0">
                              <BookOpen size={10} className={`${theme.icon} flex-none`} />
                              <p className={`text-[8px] md:text-[9px] font-bold ${theme.subtext} uppercase truncate`}>{slot.title || 'Tiada Tajuk'}</p>
                            </div>
                            <div className="hidden sm:flex items-center gap-1 min-w-0">
                              <MapPin size={10} className={`${theme.icon} flex-none`} />
                              <p className={`text-[8px] md:text-[9px] font-bold ${theme.subtext} uppercase truncate`}>Bilik Darjah</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )})
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Legend / Info */}
      <div className="max-w-7xl mx-auto px-4 mt-4">
        <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
          <Clock size={16} className="text-blue-600 mt-0.5" />
          <div>
            <p className="text-[9px] font-black text-blue-900 uppercase tracking-widest">Nota Jadual</p>
            <p className="text-[8px] font-bold text-blue-700/70 uppercase mt-1 leading-relaxed">
              Jadual ini dijana secara automatik berdasarkan rekod RPH yang telah anda bina. 
              Pastikan waktu mula dan tamat diisi dengan betul untuk paparan yang tepat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Timetable;
