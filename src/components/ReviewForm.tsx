import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import SignaturePad from './SignaturePad';

interface ReviewFormProps {
  user: UserProfile;
  reviewComment: string;
  setReviewComment: (comment: string) => void;
  reviewSignature: string;
  setReviewSignature: (signature: string) => void;
  onReviewerInfoChange: (name: string, designation: string) => void;
}

const ReviewForm: React.FC<ReviewFormProps> = ({ 
  user, 
  reviewComment, 
  setReviewComment, 
  reviewSignature, 
  setReviewSignature,
  onReviewerInfoChange
}) => {
  const [reviewerName, setReviewerName] = useState(user.name);
  const [reviewerDesignation, setReviewerDesignation] = useState(user.designation);
  const [otherReviewerName, setOtherReviewerName] = useState('');
  const [otherReviewerDesignation, setOtherReviewerDesignation] = useState('');

  const [selectedComment, setSelectedComment] = useState('Sila pilih ulasan...');
  const [otherComment, setOtherComment] = useState('');

  const commentOptions = [
    'Sila pilih ulasan...',
    'RPH lengkap dan dikemas kini mengikut jadual. Teruskan momentum kecemerlangan.',
    'Perancangan PdP yang kemas. Sila pastikan refleksi ditulis sejurus selepas sesi PdP tamat untuk tujuan penambahbaikan',
    'Telah disemak. Secara keseluruhan, perancangan menepati sukatan DSKP semasa.',
    'Tahniah, perancangan PdP yang sangat mantap. Objektif pembelajaran (OP) dan kriteria kejayaan (KK) dinyatakan dengan jelas dan boleh diukur.',
    'Syabas atas penggunaan elemen PAK-21 (seperti Think-Pair-Share) yang menarik. Ini dapat meningkatkan penglibatan aktif murid secara berkesan.',
    'Penggunaan bahan bantu mengajar (BBM) digital yang kreatif. Teruskan usaha memaksimumkan potensi murid melalui pembelajaran bermakna.',
    'RPH disediakan dengan baik. Cadangan: Pastikan aktiviti pembelajaran selari dengan kriteria kejayaan yang ditetapkan supaya hasil pembelajaran lebih fokus.',
    'Boleh tambah baik bahagian aktiviti dengan memasukkan elemen pembezaan mengikut tahap keupayaan murid (Aras Rendah/Sederhana/Tinggi).',
    'Lain-lain:Nyatakan'
  ];

  const reviewerNameOptions = [
    user.name,
    'TEE TIAM CHAI',
    'SITI JAUHARA BINTI JAMIAN',
    'KHAIRINA BT WAHLED @ WALID',
    'MUHAMAD SAFIDZAN BIN SALMAN',
    'MAH NYUK YING',
    'NUREMELIA BINTI MOHAMAD RAWAN',
    'SARAVANAN A/L PALANISAMY',
    'MOHD FIRDAUS BIN MOHD JALIL',
    'AHMAD NAZRI BIN NORDIN',
    'MOHD FAUZI BIN AHMAD SELO',
    'IZU HANA ZILZA BINTI IMRAN',
    'FAEZAH BINTI BAHARI',
    'LAIN-LAIN',
  ].filter((v, i, a) => a.indexOf(v) === i); // Ensure unique names, with user's name first

  const designationOptions = [
    user.designation,
    'PENGETUA SSEMJ',
    'PKPA SSEMJ',
    'PK HEM SSEMJ',
    'PK KOKURIKULUM SSEMJ',
    'PK SENI SSEMJ',
    'GKMP BAHASA SSEMJ',
    'GKMP SAINS& MATEMATIK SSEMJ',
    'GKMP SAINS KEMASYARAKATAN SSEMJ',
    'KB SENI MUZIK SSEMJ',
    'KB SENI TARI SSEMJ',
    'KB SENI TEATER SSEMJ',
    'KB SENI VISUAL SSEMJ',
    'LAIN-LAIN',
  ].filter((v, i, a) => a.indexOf(v) === i); // Ensure unique designations

  useEffect(() => {
    const finalName = reviewerName === 'LAIN-LAIN' ? otherReviewerName : reviewerName;
    const finalDesignation = reviewerDesignation === 'LAIN-LAIN' ? otherReviewerDesignation : reviewerDesignation;
    onReviewerInfoChange(finalName, finalDesignation);
  }, [reviewerName, otherReviewerName, reviewerDesignation, otherReviewerDesignation, onReviewerInfoChange]);

  useEffect(() => {
    if (selectedComment === 'Lain-lain:Nyatakan') {
      setReviewComment(otherComment);
    } else if (selectedComment === 'Sila pilih ulasan...') {
      setReviewComment('');
    } else {
      setReviewComment(selectedComment);
    }
  }, [selectedComment, otherComment, setReviewComment]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Reviewer Name */}
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nama Penyemak</label>
          <select
            value={reviewerName}
            onChange={(e) => {
              const value = e.target.value;
              setReviewerName(value);
              if (value !== 'LAIN-LAIN') setOtherReviewerName('');
            }}
            className="w-full mt-2 h-14 px-5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
          >
            {reviewerNameOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          {reviewerName === 'LAIN-LAIN' && (
            <input
              type="text"
              placeholder="Sila nyatakan nama..."
              value={otherReviewerName}
              onChange={(e) => setOtherReviewerName(e.target.value)}
              className="w-full mt-2 h-14 px-5 bg-white border border-slate-300 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-200 outline-none transition-all animate-fadeIn"
            />
          )}
        </div>

        {/* Reviewer Designation */}
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Jawatan</label>
          <select
            value={reviewerDesignation}
            onChange={(e) => {
               const value = e.target.value;
               setReviewerDesignation(value);
               if (value !== 'LAIN-LAIN') setOtherReviewerDesignation('');
            }}
            className="w-full mt-2 h-14 px-5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
          >
            {designationOptions.map(title => <option key={title} value={title}>{title}</option>)}
          </select>
          {reviewerDesignation === 'LAIN-LAIN' && (
            <input
              type="text"
              placeholder="Sila nyatakan jawatan..."
              value={otherReviewerDesignation}
              onChange={(e) => setOtherReviewerDesignation(e.target.value)}
              className="w-full mt-2 h-14 px-5 bg-white border border-slate-300 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-200 outline-none transition-all animate-fadeIn"
            />
          )}
        </div>
      </div>

      <div>
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ulasan / Maklum Balas</label>
        <select
          value={selectedComment}
          onChange={(e) => {
            const value = e.target.value;
            setSelectedComment(value);
            if (value !== 'Lain-lain:Nyatakan') setOtherComment('');
          }}
          className="w-full mt-2 h-14 px-5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
        >
          {commentOptions.map(comment => <option key={comment} value={comment}>{comment}</option>)}
        </select>
        {selectedComment === 'Lain-lain:Nyatakan' && (
          <textarea
            value={otherComment}
            onChange={(e) => setOtherComment(e.target.value)}
            placeholder="Sila nyatakan ulasan anda di sini..."
            className="w-full mt-2 p-5 bg-white border border-slate-300 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-200 outline-none transition-all min-h-[120px] animate-fadeIn"
          />
        )}
      </div>

      <div>
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tandatangan Digital & Pengesahan</label>
        <div className="mt-2">
          <SignaturePad 
            initialValue={reviewSignature}
            onSign={setReviewSignature}
          />
        </div>
      </div>
    </div>
  );
};

export default ReviewForm;
