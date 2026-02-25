
import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, UserRole, AppNotification } from '../types';
import { LayoutDashboard, FilePlus, LogOut, BookOpen, Settings, MessageSquare, Bell } from 'lucide-react';
import ProfileModal from './ProfileModal';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  user: UserProfile | null;
  onLogout: () => void;
  setView: (view: any) => void;
  children: React.ReactNode;
  onUpdateProfile?: (data: Partial<UserProfile>) => Promise<void>;
  notifications?: AppNotification[];
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, setView, children, onUpdateProfile, notifications = [] }) => {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const prevCountRef = useRef(notifications.length);

  useEffect(() => {
    if (notifications.length > prevCountRef.current) {
      setHasNewNotification(true);
      // Reset animation after some time
      const timer = setTimeout(() => setHasNewNotification(false), 5000);
      return () => clearTimeout(timer);
    }
    prevCountRef.current = notifications.length;
  }, [notifications.length]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/70 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200/50 h-20 flex items-center">
        <div className="max-w-7xl mx-auto px-6 w-full flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => setView(user?.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD')}>
            <div className="rounded-xl group-hover:rotate-3 transition-transform overflow-hidden">
              <img 
                src="https://lh3.googleusercontent.com/d/1tyJ5QLBbqarYBYAzkFmPJ7ZBZ0fYp97u" 
                alt="Logo SSEMJ" 
                className="h-10 w-10 object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-slate-900 leading-none">SMART RPH</span>
              <span className="text-[8px] font-bold text-blue-600 tracking-tight uppercase max-w-[200px] leading-tight mt-0.5">
                Warga SSEMJ menyokong penuh Dasar Pendidikan Digital
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            {user && (
              <nav className="hidden md:flex items-center space-x-1">
                <button 
                  onClick={() => setView(user.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD')}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all"
                >
                  <LayoutDashboard size={18} />
                  <span>Dashboard</span>
                </button>
                {user.role === UserRole.GURU && (
                  <button 
                    onClick={() => setView('FORM')}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white hover:bg-blue-600 shadow-lg shadow-slate-200 transition-all"
                  >
                    <FilePlus size={18} />
                    <span>Bina RPH</span>
                  </button>
                )}
              </nav>
            )}
            
            {user && (
              <div className="flex items-center gap-4 pl-6 border-l border-slate-200">
                <div 
                  className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-2xl transition-colors"
                  onClick={() => setShowProfileModal(true)}
                  title="Kemaskini Profil"
                >
                  {user.photoUrl && user.photoUrl.trim() !== "" ? (
                    <img 
                      src={user.photoUrl} 
                      alt="Profile" 
                      className="h-10 w-10 rounded-xl border-2 border-white shadow-sm object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}&background=random`; }}
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-xl border-2 border-white shadow-sm bg-blue-100 flex items-center justify-center text-blue-600 font-black text-xs">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-black text-slate-900 leading-none">
                      {user.name ? user.name.split(' ').slice(0, 2).join(' ') : 'User'}
                    </p>
                    <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tighter">{user.role}</p>
                  </div>
                </div>
                                <button onClick={() => setView('SETTINGS')} className="p-2.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all">
                  <Settings size={20} />
                </button>
                <button 
                  onClick={() => {
                    setHasNewNotification(false);
                    setView('CHAT');
                  }} 
                  className="p-2.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all relative"
                >
                  <motion.div
                    animate={hasNewNotification ? {
                      rotate: [0, -10, 10, -10, 10, 0],
                      scale: [1, 1.2, 1.2, 1]
                    } : {}}
                    transition={{ duration: 0.5, repeat: hasNewNotification ? Infinity : 0, repeatDelay: 1 }}
                  >
                    <Bell size={20} className={hasNewNotification ? 'text-blue-600' : ''} />
                  </motion.div>
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                  )}
                </button>
                <button onClick={onLogout} className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                  <LogOut size={20} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        {children}
      </main>

      <footer className="bg-white/50 border-t py-6 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
        Copyright @ DZURRIHENSEM @ 2026 SEKOLAH SENI MALAYSIA JOHOR
      </footer>

      {showProfileModal && user && onUpdateProfile && (
        <ProfileModal 
          user={user} 
          onClose={() => setShowProfileModal(false)} 
          onSave={onUpdateProfile} 
        />
      )}
    </div>
  );
};

export default Layout;