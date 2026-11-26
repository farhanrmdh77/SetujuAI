'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  FileImage,
  MessageSquareX
} from 'lucide-react';

// Struktur Data History (Sudah ditambahkan dukungan untuk image_url dari MinIO)
interface HistoryItem {
  id: string;
  nama: string;
  waktu: string;
  status: string;
  image_base64?: string; // Dibuat opsional untuk versi lama
  image_url?: string;    // Ditambahkan untuk versi baru (MinIO/FastAPI)
  detections: any[];
}

export default function QCHistoryPage() {
  const [historyData, setHistoryData] = useState<HistoryItem[]>([]);

  useEffect(() => {
    // Tarik semua data riwayat dari localStorage saat halaman dimuat
    const savedHistory = localStorage.getItem('qcHistory');
    if (savedHistory) {
      setHistoryData(JSON.parse(savedHistory));
    }
  }, []);

  // ==========================================
  // FUNGSI HAPUS SEMUA RIWAYAT
  // ==========================================
  const handleClearHistory = () => {
    if (confirm("Apakah Anda yakin ingin menghapus SEMUA riwayat analisis QC? Data yang dihapus tidak dapat dikembalikan.")) {
      localStorage.removeItem('qcHistory');
      setHistoryData([]);
    }
  };

  // ==========================================
  // FUNGSI HAPUS SATUAN
  // ==========================================
  const handleDeleteSingle = (id: string) => {
    if (confirm("Hapus riwayat analisis ini?")) {
      const updatedHistory = historyData.filter((item) => item.id !== id);
      setHistoryData(updatedHistory);
      localStorage.setItem('qcHistory', JSON.stringify(updatedHistory));
    }
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">
      
      {/* Header & Navigasi */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[16px]">
        <div>
          <Link 
            href="/qc" 
            className="inline-flex items-center text-[14px] text-[#0000EE] hover:text-[#0046AB] hover:underline mb-[12px] transition-colors"
          >
            <ArrowLeft size={16} className="mr-[4px]" />
            Kembali ke Form Analisis
          </Link>
          <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
            Semua Riwayat Analisis QC
          </h2>
        </div>
        
        {/* Tombol Hapus Semua */}
        {historyData.length > 0 && (
          <button 
            onClick={handleClearHistory}
            className="inline-flex items-center justify-center gap-[8px] min-h-[40px] px-[16px] text-[14px] text-[#EE4D2D] hover:bg-[#FEF5F3] border border-[#EE4D2D] rounded-[2px] transition-colors self-start sm:self-auto shrink-0"
          >
            <Trash2 size={16} />
            Hapus Riwayat
          </button>
        )}
      </div>

      {/* Daftar Riwayat Ulasan */}
      <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
        <div className="divide-y divide-[#F5F5F5]">
          {historyData.length > 0 ? (
            historyData.map((item) => {
              // 💡 KUNCI PERBAIKAN: Ambil sumber gambar dari image_url atau image_base64
              const imgSrc = item.image_url || item.image_base64;

              return (
                <div key={item.id} className="p-[20px] md:p-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] hover:bg-[#FAFAFA] transition-colors group">
                  
                  {/* Info Gambar & Nama Produk */}
                  <div className="flex items-start gap-[16px] flex-1 min-w-0">
                    <div className="w-[64px] h-[64px] bg-[#E6F0F9] rounded-[4px] flex items-center justify-center text-[#066BC8] shrink-0 overflow-hidden shadow-sm">
                      {/* Tampilkan gambar asli jika ada, jika tidak pakai ikon */}
                      {imgSrc ? (
                        <img src={imgSrc} alt={item.nama} className="w-full h-full object-cover" />
                      ) : (
                        <FileImage size={28} />
                      )}
                    </div>
                    <div className="min-w-0 pt-[4px]">
                      <h4 className="text-[16px] font-semibold text-[#222222] capitalize truncate">{item.nama}</h4>
                      <div className="flex items-center gap-[6px] text-[13px] text-[#999999] mt-[4px]">
                        <Clock size={14} />
                        <span className="truncate">{item.waktu}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Tombol Aksi */}
                  <div className="flex items-center gap-[12px] self-stretch sm:self-auto justify-between sm:justify-end ml-[80px] sm:ml-0 shrink-0">
                    
                    {/* Badge Status */}
                    <span className={`inline-flex items-center px-[10px] py-[4px] rounded-[4px] text-[13px] font-medium border ${
                      item.status === 'Lolos' 
                        ? 'bg-[#E9F6F4] text-[#26AA99] border-[#A7F3D0]' 
                        : 'bg-[#FEF5F3] text-[#EE4D2D] border-[#FECACA]'
                    }`}>
                      {item.status === 'Lolos' ? (
                        <CheckCircle2 size={16} className="mr-[4px]" />
                      ) : (
                        <XCircle size={16} className="mr-[4px]" />
                      )}
                      {item.status}
                    </span>
                    
                    <div className="flex items-center gap-[8px]">
                      {/* Tombol Hapus Satuan */}
                      <button 
                        onClick={() => handleDeleteSingle(item.id)}
                        className="md:opacity-0 md:group-hover:opacity-100 inline-flex items-center justify-center w-[40px] h-[40px] text-[#999999] hover:text-[#EE4D2D] hover:bg-[#FEF5F3] border border-transparent hover:border-[#FECACA] rounded-[2px] transition-all"
                        title="Hapus Riwayat Ini"
                      >
                        <Trash2 size={18} />
                      </button>

                      {/* Tombol Detail */}
                      <button 
                          onClick={() => {
                            // Bawa gambar yang benar ke halaman detail
                            sessionStorage.setItem('qcResultImage', imgSrc || '');
                            sessionStorage.setItem('qcProductName', item.nama);
                            sessionStorage.setItem('qcDetections', JSON.stringify(item.detections));
                            window.location.href = '/qc/detail';
                          }}
                          className="inline-flex items-center justify-center min-h-[40px] px-[16px] text-[13px] font-medium text-[#FFFFFF] bg-[#0000EE] hover:bg-[#0046AB] rounded-[2px] transition-colors shadow-sm"
                      >
                          Lihat Detail
                      </button>
                    </div>

                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-[60px] flex flex-col items-center justify-center text-center">
                <MessageSquareX size={48} className="text-[#CCCCCC] mb-[16px]" />
                <p className="text-[16px] font-medium text-[#222222]">Tidak ada riwayat analisis.</p>
                <p className="text-[14px] text-[#555555] mt-[8px]">Semua gambar yang Anda analisis di menu QC akan tersimpan di sini.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}