
import React, { useState, useMemo } from 'react';
import { UserProfile, AppNotification } from '../types';
import { 
  MessageCircle, Send, ChevronLeft, User, Clock, Bell, Search
} from 'lucide-react';

interface NotificationsProps {
  user: UserProfile;
  notifications: AppNotification[];
  onSend: (message: string) => void;
  onBack: () => void;
}

const Notifications: React.FC<NotificationsProps> = ({ user, notifications, onSend, onBack }) => {
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const sortedNotifications = useMemo(() => {
    return [...notifications]
      .filter(n => n.message.toLowerCase().includes(searchTerm.toLowerCase()) || n.senderName.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [notifications, searchTerm]);

  const handleSend = () => {
    if (!newMessage.trim()) return;
    onSend(newMessage);
    setNewMessage('');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 animate-fadeIn pb-24">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={onBack}
              className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-400 hover:text-blue-600 transition-all active:scale-95"
            >
              <ChevronLeft size={24} />
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight">Notifikasi & Mesej</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pusat Komunikasi Warga SSEMJ</p>
            </div>
          </div>
          <div className="p-4 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200">
            <Bell size={24} />
          </div>
        </div>

        {/* Search & Input */}
        <div className="bg-white p-6 rounded-[2.5rem] premium-shadow border border-slate-100 space-y-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Cari mesej atau pengirim..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-6 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          <div className="flex gap-3">
            <textarea 
              placeholder="Tulis mesej anda di sini..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 p-5 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all min-h-[100px] resize-none"
            />
            <button 
              onClick={handleSend}
              disabled={!newMessage.trim()}
              className="bg-blue-600 text-white px-8 rounded-2xl font-black text-xs uppercase tracking-widest flex flex-col items-center justify-center gap-2 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-blue-100"
            >
              <Send size={20} />
              <span>Hantar</span>
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-4">
          {sortedNotifications.length === 0 ? (
            <div className="py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300">
              <MessageCircle size={48} className="opacity-10 mb-4" />
              <p className="text-[10px] font-black uppercase tracking-widest">Tiada notifikasi buat masa ini</p>
            </div>
          ) : (
            sortedNotifications.map((notif) => (
              <div 
                key={notif.id} 
                className={`bg-white p-6 rounded-[2rem] border transition-all animate-slideUp ${notif.senderId === user.id ? 'border-blue-100 bg-blue-50/10' : 'border-slate-100 premium-shadow'}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${notif.senderId === user.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <User size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight">{notif.senderName}</p>
                        {notif.type === 'ANNOUNCEMENT' && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-[7px] font-black rounded-md uppercase tracking-widest border border-amber-200">Pengumuman</span>
                        )}
                      </div>
                      <p className="text-[12px] font-medium text-slate-600 leading-relaxed whitespace-pre-wrap">{notif.message}</p>
                      <div className="flex items-center gap-1.5 mt-3 text-slate-400">
                        <Clock size={10} />
                        <p className="text-[8px] font-bold uppercase tracking-widest">{notif.timestamp}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
