
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { UserProfile, UserRole, ERPHData, ERPHStatus, MasterData, Resource, WeeklyBundle, AppNotification } from './types';
import { DEFAULT_MASTER_DATA } from './constants';
import Layout from './components/Layout';
import TeacherDashboard from './components/TeacherDashboard';
import AdminDashboard from './components/AdminDashboard';
import ERPHForm from './components/ERPHForm';
import Register from './components/Register';
import ERPHPreview from './components/ERPHPreview';
import Settings from './components/Settings';
import Analysis from './components/Analysis';
import Notifications from './components/Notifications';
import Timetable from './components/Timetable';
import { Loader2 } from 'lucide-react';

import Pencerapan from './components/Pencerapan';
import RekodPencerapan from './components/RekodPencerapan';

const GAS_WEB_APP_URL = import.meta.env.VITE_GAS_WEB_APP_URL || "https://script.google.com/macros/s/AKfycbzv-atOqDj1PcXy6tS3W9Oa9apQQStXT91gL3-GZh5IXqZCR4uCqD44IL3Qs0ne7Mr_/exec";

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'DASHBOARD' | 'FORM' | 'ADMIN' | 'REGISTER' | 'PREVIEW' | 'CALENDAR' | 'RPT' | 'ANALYSIS' | 'TEXTBOOKS' | 'DSKP_COLL' | 'CHAT' | 'SETTINGS' | 'TIMETABLE' | 'PENCERAPAN' | 'REKOD_PENCERAPAN'>('REGISTER');
  const [groqApiKey, setGroqApiKey] = useState<string | null>(null);
  const [allErphs, setAllErphs] = useState<ERPHData[]>([]);
  const [bundles, setBundles] = useState<WeeklyBundle[]>([]);
  const [masterData, setMasterData] = useState<MasterData>(DEFAULT_MASTER_DATA);
  const [editingErph, setEditingErph] = useState<ERPHData | null>(null);
  const [previewErphs, setPreviewErphs] = useState<ERPHData[]>([]);
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'OFFLINE'>('IDLE');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [allRegisteredTeachers, setAllRegisteredTeachers] = useState<any[]>([]); // New state for actual teacher profiles
  const [isProcessingBundle, setIsProcessingBundle] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const hiddenRenderRef = useRef<HTMLDivElement>(null);

  const getDirectImageUrl = (url: string) => {
    if (!url) return "";
    if (url.includes('drive.google.com')) {
      const idMatch = url.match(/\/d\/([^/]+)/) || url.match(/id=([^&]+)/);
      if (idMatch && idMatch[1]) {
        return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
      }
    }
    return url;
  };

  const allTeachers = useMemo(() => {
    if (allRegisteredTeachers && allRegisteredTeachers.length > 0) {
      return allRegisteredTeachers
        .map((teacher, index) => {
          const loginId = String(teacher.login || teacher.id || "").trim();
          const teacherName = String(teacher.namaguru || teacher.name || "").trim();

          return {
            id: loginId,
            name: teacherName,
            login: loginId,
            ic: teacher.ic || "",
            designation: teacher.designation || "Guru",
            subjects: teacher.subjects || [],
            email: teacher.email || "",
            phone: teacher.phone || "",
            department: teacher.department || "",
            grade: teacher.grade || "",
            photoUrl: getDirectImageUrl(teacher.gambar || ""),
            raw: teacher
          };
        })
        .filter(teacher => teacher.id && teacher.id !== ""); // <-- PEMBETULAN DI SINI
    }
 else {
      const uniqueTeachers = new Map<string, any>();
      bundles.forEach(bundle => {
        if (bundle.teacherId && !uniqueTeachers.has(bundle.teacherId)) {
          uniqueTeachers.set(bundle.teacherId, {
            id: bundle.teacherId,
            name: bundle.teacherName || 'Guru Tidak Diketahui',
            ic: `IC-${bundle.teacherId.slice(0, 5).toUpperCase()}`,
            designation: 'Guru Cemerlang',
            subjects: ['Bahasa Melayu', 'Sejarah'],
            photoUrl: "",
          });
        }
      });
      return Array.from(uniqueTeachers.values());
    }
  }, [bundles, allRegisteredTeachers]);

  const fetchRobust = async (url: string): Promise<any> => {
    const timestamp = Date.now();
    const urlWithCacheBust = `${url}${url.includes('?') ? '&' : '?'}t=${timestamp}`;
    try {
      const directRes = await fetch(urlWithCacheBust, { method: 'GET', redirect: 'follow' });
      if (directRes.ok) return await directRes.json();
    } catch (e) { console.warn("Fallback proxy..."); }
    try {
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(urlWithCacheBust)}`;
      const res = await fetch(proxyUrl);
      const data = await res.json();
      return typeof data.contents === 'string' ? JSON.parse(data.contents) : data.contents;
    } catch (e: any) { throw new Error(`Sync Cloud Gagal: ${e.message}`); }
  };

  const handleSyncCloud = useCallback(async () => {
    setSyncStatus('SYNCING');
    try {
      const data = await fetchRobust(GAS_WEB_APP_URL);

      if (data && data.status === "success") {
        if (data.masterData) {
          // Backwards compatibility: ensure masterData always has a notifications array
          // to prevent crashes in child components that might still expect it.
          data.masterData.notifications = data.masterData.notifications || [];
          setMasterData({
            ...DEFAULT_MASTER_DATA,
            ...data.masterData,
            subjects: data.masterData.subjects && data.masterData.subjects.length > 0 ? data.masterData.subjects : DEFAULT_MASTER_DATA.subjects,
            hierarchy: data.masterData.hierarchy && Object.keys(data.masterData.hierarchy).length > 0 ? data.masterData.hierarchy : DEFAULT_MASTER_DATA.hierarchy,
            classes: data.masterData.classes && Object.keys(data.masterData.classes).length > 0 ? data.masterData.classes : DEFAULT_MASTER_DATA.classes,
            resources: data.masterData.resources || DEFAULT_MASTER_DATA.resources,
            dskpLinks: data.masterData.dskpLinks || DEFAULT_MASTER_DATA.dskpLinks
          });
        }
        if (data.erphs) setAllErphs(data.erphs);
        if (data.userRegistry) setAllRegisteredTeachers(data.userRegistry);
        if (data.notifications) setNotifications(data.notifications);
        
        if (data.bundles) {
          const bundleMap = new Map<string, WeeklyBundle>();
          for (const bundle of data.bundles) {
            const existing = bundleMap.get(bundle.id_minggu);
            if (!existing) {
              bundleMap.set(bundle.id_minggu, bundle);
            } else {
              // Priority: DISEMAK > anything else.
              if (bundle.status_proses === 'DISEMAK') {
                bundleMap.set(bundle.id_minggu, bundle);
              } else if (existing.status_proses !== 'DISEMAK') {
                // If neither is DISEMAK, take the newer one.
                if (new Date(bundle.timestamp) > new Date(existing.timestamp)) {
                  bundleMap.set(bundle.id_minggu, bundle);
                }
              }
            }
          }

          const processedBundles = Array.from(bundleMap.values()).map((b: WeeklyBundle) => ({
            ...b,
            activePdfUrl: b.linkPdfSelesai && b.linkPdfSelesai.trim() !== "" 
              ? b.linkPdfSelesai 
              : (b.jana_url || b.pdfBase64)
          }));
          setBundles(processedBundles);
        }
        setSyncStatus('IDLE');
      }
    } catch (error: any) { 
      console.error("Sync Error:", error);
      setSyncStatus('OFFLINE'); 
    }
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem('ssemj_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setView(parsedUser.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD');
    }
    
    const savedApiKey = localStorage.getItem('groq_api_key');
    if (savedApiKey) {
      setGroqApiKey(savedApiKey);
    }
  }, []);

  useEffect(() => {
    handleSyncCloud();
  }, [user, handleSyncCloud]);

  const handleSaveERPH = async (data: ERPHData) => {
    const updated = [...allErphs];
    const idx = updated.findIndex(e => e.id === data.id);
    if (idx > -1) updated[idx] = data; else updated.push(data);
    setAllErphs(updated);
    setSyncStatus('SYNCING');
    try {
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST', 
        mode: 'no-cors', 
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...data, logType: "RPH_RECORD" })
      });
      setSyncStatus('IDLE');
      setTimeout(handleSyncCloud, 1500);
    } catch (err) { setSyncStatus('OFFLINE'); }
  };

  const handleSaveGroqApiKey = (apiKey: string) => {
    setGroqApiKey(apiKey);
    localStorage.setItem('groq_api_key', apiKey);
  };

  const handleBulkSubmitWeek = async (week: number, existingPdfBase64?: string) => {
    if (!user) return;
    const weekRPHs = allErphs.filter(e => e.teacherId === user.id && e.week === week);
    if (weekRPHs.length === 0) return;

    setIsProcessingBundle(true);
    try {
      const id_minggu = `M${week}_${user.id}_${Date.now()}`;
      const payload = {
        logType: "WEEKLY_SUBMISSION",
        teacherName: user.name,
        teacherId: user.id,
        week: `Minggu ${week}`,
        id_minggu: id_minggu,
        rphIds: JSON.stringify(weekRPHs.map(r => r.id)),
        pdfBase64: existingPdfBase64
      };
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST', 
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      setAllErphs(prev => prev.map(e => weekRPHs.some(wr => wr.id === e.id) ? { ...e, status: ERPHStatus.SELESAI } : e));
      setTimeout(handleSyncCloud, 2000); 
      alert(`✅ Minggu ${week} telah berjaya dihantar!`);
      setView('DASHBOARD');
      setPreviewErphs([]);
    } catch (e: any) { 
      console.error("Submission Error:", e);
    } finally { 
      setIsProcessingBundle(false); 
    }
  };

  const handleReviewBundle = (bundleId: string, status: string, comment: string, signature: string, reviewedBy: string, reviewedPdfBase64?: string) => {
    // Optimistic update for UI
    if (status === "DISEMAK") {
      const bundle = bundles.find(b => b.id_minggu === bundleId);
      if (bundle) {
        const rphIds = JSON.parse(bundle.rphIds || "[]");
        setAllErphs(prev => prev.map(e => rphIds.includes(e.id) ? { 
          ...e, 
          status: ERPHStatus.REVIEWED, 
          reviewComment: comment, 
          reviewSignature: signature, 
          reviewedBy: reviewedBy 
        } : e));
        
        // Also update bundles state locally so it disappears from "Pending" immediately
        setBundles(prev => prev.map(b => b.id_minggu === bundleId ? { ...b, status_proses: "DISEMAK" } : b));
      }
    }

    // Add to background queue
    setReviewQueue(prev => [...prev, { bundleId, status, comment, signature, reviewedBy, reviewedPdfBase64 }]);
  };

  // Background Queue Processor
  useEffect(() => {
    const processQueue = async () => {
      if (isProcessingQueue || reviewQueue.length === 0) return;

      setIsProcessingQueue(true);
      const task = reviewQueue[0];

      try {
        setSyncStatus('SYNCING');
        await fetch(GAS_WEB_APP_URL, {
          method: 'POST', 
          mode: 'no-cors', 
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ 
            logType: "BUNDLE_REVIEW", 
            id_minggu: task.bundleId, 
            status: task.status, 
            comment: task.comment, 
            signature: task.signature,
            reviewedBy: task.reviewedBy,
            reviewedPdfBase64: task.reviewedPdfBase64
          })
        });
        
        // Remove completed task
        setReviewQueue(prev => prev.slice(1));
        
        // Optional: Sync cloud after each task or after whole queue
        if (reviewQueue.length === 1) {
          setTimeout(handleSyncCloud, 2000);
        }
      } catch (e) {
        console.error("Background Review Error", e);
        // On error, maybe retry or alert? For now, just remove to prevent infinite loop
        // In a real app, we'd handle retries
        setReviewQueue(prev => prev.slice(1));
      } finally {
        setIsProcessingQueue(false);
        setSyncStatus('IDLE');
      }
    };

    processQueue();
  }, [reviewQueue, isProcessingQueue, handleSyncCloud]);

  const handleUpdateTeacherPhoto = async (teacherId: string, photoBase64: string) => {
    // This function is now deprecated as users update their own photo URLs.
    // We can keep it for now in case admin override is needed later.
    console.log(`Admin photo update for ${teacherId} is deprecated.`);
  };

  const handleLogout = () => { 
    setUser(null); 
    localStorage.removeItem('ssemj_user'); 
    setAllErphs([]);
    setBundles([]);
    // Keep allRegisteredTeachers to avoid empty login screen
    setView('REGISTER'); 
  };

  const handleUpdateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    
    const updatedUser = { ...user, ...data };
    setUser(updatedUser);
    localStorage.setItem('ssemj_user', JSON.stringify(updatedUser));

    // Also update the master list of teachers if the user is a teacher
    setAllRegisteredTeachers(prev => prev.map(t => t.id === user.id ? updatedUser : t));

    // Background sync
    try {
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ 
          logType: "UPDATE_PROFILE", // Match GAS Workflow 3
          login: data.id || user.id, // Column A
          name: data.name || user.name, // Column B
          photoUrl: data.photoUrl !== undefined ? data.photoUrl : user.photoUrl, // Column C
          department: data.department || user.department, // Column D
          email: data.email || user.email, // Column E
          phone: data.phone || user.phone, // Column F
          grade: data.grade || user.grade // Column G
        })
      });
    } catch (e) {
      console.error("Profile Sync Error", e);
    }
  };

  const handleShareERPH = async (erph: ERPHData, recipientId: string) => {
    const recipient = allTeachers.find(t => t.id === recipientId);
    if (!recipient) return;

    const sharedData: ERPHData = {
      ...erph,
      id: Math.random().toString(36).substr(2, 9),
      teacherId: recipient.id,
      teacherName: recipient.name,
      status: ERPHStatus.DRAFT,
    };

    setSyncStatus('SYNCING');
    try {
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST', 
        mode: 'no-cors', 
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...sharedData, logType: "RPH_RECORD" })
      });
      setSyncStatus('IDLE');
      setTimeout(handleSyncCloud, 1500);
    } catch (err) { 
      setSyncStatus('OFFLINE'); 
    }
  };

  const handleSendNotification = async (message: string) => {
    if (!user) return;
    const newNotif: AppNotification = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.name,
      message,
      timestamp: new Date().toLocaleString(),
      type: user.role === UserRole.ADMIN ? 'ANNOUNCEMENT' : 'MESSAGE',
    };

    setNotifications(prev => [newNotif, ...prev]);
    setSyncStatus('SYNCING');
    try {
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST', 
        mode: 'no-cors', 
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...newNotif, logType: "NOTIFICATION" })
      });
      setSyncStatus('IDLE');
      // Optional: Sync again to confirm, but optimistic update is enough for UI
      setTimeout(handleSyncCloud, 1500); 
    } catch (err) { 
      setSyncStatus('OFFLINE'); 
      // Optional: Implement rollback on failure
      // setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }
  };

  const handleAddResource = async (resource: Omit<Resource, 'id' | 'uploadedAt'>) => {
    const newResource: Resource = {
      ...resource,
      id: Math.random().toString(36).substr(2, 9),
      uploadedAt: new Date().toISOString(),
      uploaderId: user?.id
    };

    const updatedResources = [newResource, ...masterData.resources];
    setMasterData(prev => ({ ...prev, resources: updatedResources }));

    // Background sync - HANYA kemaskini Resources
    try {
      setSyncStatus('SYNCING');
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ 
          logType: "RESOURCE_UPDATE", 
          resources: updatedResources 
        })
      });
      setSyncStatus('IDLE');
    } catch (e) {
      console.error("Add Resource Error", e);
      setSyncStatus('OFFLINE');
    }
  };

  const handleDeleteResource = async (id: string) => {
    const updatedResources = masterData.resources.filter(r => r.id !== id);
    setMasterData(prev => ({ ...prev, resources: updatedResources }));

    // Background sync - HANYA kemaskini Resources
    try {
      setSyncStatus('SYNCING');
      await fetch(GAS_WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ 
          logType: "RESOURCE_UPDATE", 
          resources: updatedResources 
        })
      });
      setSyncStatus('IDLE');
    } catch (e) {
      console.error("Delete Resource Error", e);
      setSyncStatus('OFFLINE');
    }
  };


  return (
    <Layout user={user} onLogout={handleLogout} setView={(v) => setView(v as any)} onUpdateProfile={handleUpdateProfile} notifications={notifications}>
      {isProcessingBundle && (
        <div className="fixed inset-0 z-[700] bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center">
          <div className="p-12 bg-white rounded-[3rem] shadow-2xl flex flex-col items-center text-center max-w-sm">
            <Loader2 className="animate-spin text-blue-600 mb-6" size={48} />
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Menghantar...</h3>
            <p className="text-slate-400 font-bold mt-2 uppercase text-[9px] tracking-widest">Sila tunggu sebentar...</p>
          </div>
        </div>
      )}

      {reviewQueue.length > 0 && (
        <div className="fixed bottom-6 right-6 z-[600] animate-slideUp">
          <div className="bg-white p-4 rounded-2xl shadow-2xl border border-blue-100 flex items-center gap-4 min-w-[280px]">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Loader2 className="animate-spin" size={20} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight">Menyimpan Semakan...</p>
              <div className="w-full h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                <div 
                  className="h-full bg-blue-600 transition-all duration-500" 
                  style={{ width: `${(1 / (reviewQueue.length + 1)) * 100}%` }}
                ></div>
              </div>
              <p className="text-[8px] font-bold text-slate-400 uppercase mt-1 tracking-widest">
                {reviewQueue.length} hantaran dalam barisan
              </p>
            </div>
          </div>
        </div>
      )}

      {view === 'REGISTER' && (
        <Register 
          teachers={allTeachers}
          onSelectRole={(role, teacherProfile) => {
            if (role === UserRole.GURU && teacherProfile) {
              setUser(teacherProfile);
              localStorage.setItem('ssemj_user', JSON.stringify(teacherProfile));
              setView('DASHBOARD');
            } else {
              const newUser: UserProfile = {
                id: role === UserRole.ADMIN ? 'admin-1' : 'teacher-1',
                name: role === UserRole.ADMIN ? 'Pentadbir SSEMJ' : 'Guru SSEMJ',
                email: '',
                phone: '',
                role: role,
                designation: role === UserRole.ADMIN ? 'Pentadbir' : 'Guru Akademik',
                department: role === UserRole.ADMIN ? 'Pentadbiran' : 'Bidang Kesenian',
                grade: 'DG41',
                photoUrl: "",
              };
              setUser(newUser);
              localStorage.setItem('ssemj_user', JSON.stringify(newUser));
              setView(role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD');
            }
          }} 
        />
      )}

      {user && view === 'DASHBOARD' && (
        <TeacherDashboard 
          user={user} 
          erphs={allErphs.filter(e => 
            (String(e.teacherId || "").trim().toLowerCase() === String(user.id || "").trim().toLowerCase()) ||
            (String(e.teacherName || "").trim().toLowerCase() === String(user.name || "").trim().toLowerCase())
          )} 
          bundles={bundles.filter(b => 
            (String(b.teacherId || "").trim().toLowerCase() === String(user.id || "").trim().toLowerCase()) ||
            (String(b.teacherName || "").trim().toLowerCase() === String(user.name || "").trim().toLowerCase())
          )}
          teachers={allTeachers}
          masterData={masterData}
          onAddNew={() => { setEditingErph(null); setView('FORM'); }}
          onEdit={(erph) => { setEditingErph(erph); setView('FORM'); }}
          onCopy={(erph) => { setEditingErph({ ...erph, id: Math.random().toString(36).substr(2, 9), status: ERPHStatus.DRAFT }); setView('FORM'); }}
          onView={(erph) => { setPreviewErphs([erph]); setView('PREVIEW'); }}
          onShare={handleShareERPH}
          onViewWeek={(week) => {
            const weekRPHs = allErphs.filter(e => 
              ((String(e.teacherId || "").trim().toLowerCase() === String(user.id || "").trim().toLowerCase()) ||
               (String(e.teacherName || "").trim().toLowerCase() === String(user.name || "").trim().toLowerCase())) && 
              e.week === week
            );
            setPreviewErphs(weekRPHs);
            setView('PREVIEW');
          }}
          onBulkSubmit={handleBulkSubmitWeek}
          onSync={handleSyncCloud}
          onAddResource={handleAddResource}
          onDeleteResource={handleDeleteResource}
          onNavigate={(v) => setView(v as any)}
          notifications={notifications}
        />
      )}

      {user && view === 'FORM' && (
        <ERPHForm 
          user={user} 
          masterData={masterData} 
          initialData={editingErph || undefined}
          onSave={handleSaveERPH}
          onCancel={() => setView('DASHBOARD')}
          groqApiKey={groqApiKey}
        />
      )}

      {user && view === 'ADMIN' && (
        <AdminDashboard 
          user={user}
          teachers={allTeachers} // Pass the generated teachers list
          erphs={allErphs}
          bundles={bundles}
          masterData={masterData}
          setMasterData={setMasterData}
          onReview={(id, status, comment, signature) => {
            const erph = allErphs.find(e => e.id === id);
            if (erph) handleSaveERPH({ ...erph, status, reviewComment: comment, reviewSignature: signature, reviewedAt: new Date().toISOString() });
          }}
          onReviewBundle={handleReviewBundle}
          onSyncMaster={async (updated) => {
             setSyncStatus('SYNCING');
             try {
               await fetch(GAS_WEB_APP_URL, {
                 method: 'POST', 
                 mode: 'no-cors', 
                 headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                 body: JSON.stringify({ logType: "MASTER_DATA_UPDATE", masterData: updated })
               });
               setSyncStatus('IDLE');
               setTimeout(handleSyncCloud, 1500);
               return true;
             } catch(e) { setSyncStatus('OFFLINE'); return false; }
          }}
          onRefresh={handleSyncCloud}
          onLogout={handleLogout} // Pass the handleLogout function
          onNavigate={(v) => setView(v as any)}
        />
      )}

      {user && view === 'PREVIEW' && (
        <ERPHPreview 
          erphs={previewErphs} 
          onBack={() => setView('DASHBOARD')}
          onSubmit={(week, pdfBase64) => handleBulkSubmitWeek(week, pdfBase64)}
        />
      )}

      {user && view === 'SETTINGS' && (
        <Settings 
          groqApiKey={groqApiKey}
          onSaveApiKey={handleSaveGroqApiKey}
          onBack={() => setView(user.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD')}
        />
      )}

      {user && view === 'ANALYSIS' && (
        <Analysis 
          teachers={allTeachers}
          bundles={bundles}
          onBack={() => setView(user.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD')}
        />
      )}

      {user && view === 'CHAT' && (
        <Notifications 
          user={user}
          notifications={notifications}
          onSend={handleSendNotification}
          onBack={() => setView(user.role === UserRole.ADMIN ? 'ADMIN' : 'DASHBOARD')}
        />
      )}

      {user && view === 'TIMETABLE' && (
        <Timetable 
          user={user}
          erphs={allErphs}
          masterData={masterData}
          onBack={() => setView('DASHBOARD')}
        />
      )}

      {user && view === 'PENCERAPAN' && (
        <Pencerapan 
          user={user}
          teachers={allTeachers}
          erphs={allErphs}
          onBack={() => setView('ADMIN')}
          onSubmitObservation={(erphId, status, comment, signature, reviewerName, reviewerDesignation) => {
            const erph = allErphs.find(e => e.id === erphId);
            if (erph) {
              handleSaveERPH({ 
                ...erph, 
                status, 
                reviewComment: comment, 
                reviewSignature: signature, 
                reviewedBy: reviewerName,
                reviewerDesignation: reviewerDesignation,
                reviewedAt: new Date().toISOString() 
              });
            }
          }}
        />
      )}

      {user && view === 'REKOD_PENCERAPAN' && (
        <RekodPencerapan 
          erphs={allErphs}
          teachers={allTeachers}
          onBack={() => setView('DASHBOARD')}
          onView={(erph) => { setPreviewErphs([erph]); setView('PREVIEW'); }}
        />
      )}

      <div ref={hiddenRenderRef} className="fixed left-[-9999px] top-[-9999px] opacity-0 pointer-events-none">
        {previewErphs.length > 0 && <ERPHPreview erphs={previewErphs} onBack={() => {}} />}
      </div>
    </Layout>
  );
};

export default App;
