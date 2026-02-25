import { MasterData, UserProfile, UserRole } from './types';

// Source of Truth for Google Apps Script URL
export const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyFDvnERIPNpMRcnIyI2eE6dPfTS5tTTsAPpGkggwG3R7wtfaw5X9cFKWvYoXxz58CN/exec";

export const GUEST_USER: UserProfile = {
  id: "GUEST_SSEMJ",
  name: "GURU SSEMJ",
  email: "guru@ssemj.edu.my",
  phone: "+60123456789",
  role: UserRole.GURU,
  designation: "Guru Akademik",
  department: "Bidang Kesenian",
  grade: "DG41",
  photoUrl: "",
  isRegistered: true
};

export const DEFAULT_MASTER_DATA: MasterData = {
  subjects: [
    'Pendidikan Seni Visual', 
    'Bahasa Melayu', 
    'Seni Tari', 
    'Seni Muzik', 
    'Seni Teater', 
    'Seni Reka'
  ],
  hierarchy: {
    'Pendidikan Seni Visual': {
      'Tingkatan 1': {
        'ASAS SENI REKA': {
          'Unsur Seni': {
            '1.1 Garisan': {
              '1.1.1 Mengenal pasti jenis garisan': 'Kemahiran Melukis',
              '1.1.2 Menghasilkan lukisan garisan': 'Kreativiti'
            }
          }
        }
      }
    }
  },
  classes: {}, 
  resources: [], 
  lastUpdated: new Date().toLocaleString()
};

export const WEEKS = Array.from({ length: 55 }, (_, i) => i + 1);
export const DAYS = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
export const LANGUAGES = [
  { label: 'Bahasa Melayu', value: 'BM' },
  { label: 'English', value: 'BI' },
  { label: 'Jawi', value: 'JAWI' }
];

export const TARGET_VIEWS = [
  { id: 'TAKWIM', label: 'Takwim Sekolah' },
  { id: 'PENGURUSAN', label: 'Manual Pengurusan' },
  { id: 'DSKP', label: 'Koleksi DSKP' },
  { id: 'RPT', label: 'Koleksi RPT' },
  { id: 'TEXTBOOKS', label: 'Buku Teks Digital' }
];

export const PRESET_COMMENTS = [
  "RPH disediakan dengan lengkap dan mengikut format yang ditetapkan.",
  "Objektif pembelajaran tercapai dan aktiviti yang dirancang sesuai.",
  "Tahniah, teruskan usaha dalam mempelbagaikan aktiviti PAK-21.",
  "Sila pastikan refleksi ditulis selepas sesi PdP berakhir.",
  "RPH yang sangat baik dan kreatif.",
  "Perlu penambahbaikan dalam bahagian aktiviti pengukuhan."
];
