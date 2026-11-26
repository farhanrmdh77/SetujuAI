'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Trash2, 
  Smile, 
  Frown, 
  Meh, 
  MessageSquareX
} from 'lucide-react';
import Swal from 'sweetalert2';

interface ReviewItem {
  id: string;
  nama: string;
  teks: string;
  sentimen: string;
  waktu: string;
  produk: string;
}

export default function RiwayatSentimenPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tarik data dinamis dari Backend
  const fetchReviews = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/ai/sentiment/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      
      if (result.status === 'success') {
        setReviews(result.data);
      }
    } catch (error) {
      console.error("Gagal menarik data riwayat:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // Fungsi hapus semua riwayat (Menembak API Backend)
  const handleClearHistory = () => {
    Swal.fire({
      title: 'Hapus Semua?',
      text: "Semua riwayat ulasan pelanggan akan dihapus secara permanen dari database!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EE4D2D',
      cancelButtonColor: '#999999',
      confirmButtonText: 'Ya, Hapus Semua',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const token = localStorage.getItem('token'); // <-- AMBIL TOKEN
          const response = await fetch('http://localhost:8000/ai/sentiment/clear/all', {
            method: 'DELETE',
            headers: { 
              'Authorization': `Bearer ${token}`, // <-- SELIPKAN TOKEN DI SINI
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            setReviews([]);
            Swal.fire({ 
              title: 'Terhapus!', 
              text: 'Semua riwayat telah dibersihkan.', 
              icon: 'success', 
              confirmButtonColor: '#26AA99', 
              timer: 1500, 
              showConfirmButton: false 
            });
          } else {
            throw new Error("Gagal dari server");
          }
        } catch (error) {
          Swal.fire('Error!', 'Gagal menghapus data dari server.', 'error');
        }
      }
    });
  };

  // Fungsi hapus satu ulasan spesifik (Menembak API Backend)
  const handleDeleteSingleReview = (id: string) => {
    Swal.fire({
      title: 'Hapus Ulasan Ini?',
      text: "Ulasan yang dihapus tidak dapat dikembalikan.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EE4D2D',
      cancelButtonColor: '#999999',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const token = localStorage.getItem('token'); // <-- AMBIL TOKEN
          const response = await fetch(`http://localhost:8000/ai/sentiment/${id}`, {
            method: 'DELETE',
            headers: { 
              'Authorization': `Bearer ${token}`, // <-- SELIPKAN TOKEN DI SINI
              'Content-Type': 'application/json'
            }
          });

          if (response.ok) {
            const updatedReviews = reviews.filter((review) => review.id !== id);
            setReviews(updatedReviews);
            Swal.fire({ 
              title: 'Terhapus!', 
              text: 'Ulasan berhasil dihapus.', 
              icon: 'success', 
              confirmButtonColor: '#26AA99', 
              timer: 1500, 
              showConfirmButton: false 
            });
          } else {
             throw new Error("Gagal dari server");
          }
        } catch (error) {
          Swal.fire('Error!', 'Gagal menghapus ulasan dari server.', 'error');
        }
      }
    });
  };

  const getSentimentBadge = (sentimen: string) => {
    switch (sentimen) {
      case 'Positif': return 'bg-[#E6FFFA] text-[#00A381] border-[#B1F2E8]';
      case 'Negatif': return 'bg-[#FEF5F3] text-[#EE4D2D] border-[#FECACA]';
      case 'Netral': return 'bg-[#F8F9FA] text-[#6C757D] border-[#DEE2E6]';
      default: return 'bg-[#F5F5F5] text-[#555555] border-[#D9D9D9]';
    }
  };

  const getSentimentIcon = (sentimen: string) => {
    switch (sentimen) {
      case 'Positif': return <Smile size={16} className="mr-[4px]" />;
      case 'Negatif': return <Frown size={16} className="mr-[4px]" />;
      case 'Netral': return <Meh size={16} className="mr-[4px]" />;
      default: return null;
    }
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">
      
      {/* Header & Navigasi */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[16px]">
        <div>
          <Link 
            href="/sentimen" 
            className="inline-flex items-center text-[14px] text-[#0000EE] hover:text-[#0046AB] hover:underline mb-[12px] transition-colors"
          >
            <ArrowLeft size={16} className="mr-[4px]" />
            Kembali ke Dasbor Sentimen
          </Link>
          <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
            Semua Riwayat Ulasan
          </h2>
        </div>
        
        {reviews.length > 0 && (
          <button 
            onClick={handleClearHistory}
            className="self-start sm:self-auto inline-flex items-center justify-center gap-[8px] min-h-[40px] px-[16px] text-[14px] text-[#EE4D2D] hover:bg-[#FEF5F3] border border-[#EE4D2D] rounded-[2px] transition-colors shrink-0"
          >
            <Trash2 size={16} />
            Hapus Semua Ulasan
          </button>
        )}
      </div>

      {/* Daftar Riwayat Ulasan */}
      <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
        <div className="divide-y divide-[#F5F5F5]">
          {isLoading ? (
            <div className="p-[60px] flex justify-center items-center text-[#999999] text-[14px]">
              Memuat data riwayat...
            </div>
          ) : reviews.length > 0 ? (
            reviews.map((review) => (
              <div key={review.id} className="p-[20px] md:p-[24px] hover:bg-[#FAFAFA] transition-colors group">
                
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-[12px] mb-[12px]">
                  {/* Info Pelanggan & Produk */}
                  <div>
                    <h4 className="text-[16px] font-semibold text-[#222222]">{review.nama}</h4>
                    <div className="flex flex-wrap items-center gap-[8px] mt-[4px]">
                      <span className="text-[12px] font-medium text-[#066BC8] bg-[#E6F0F9] px-[8px] py-[2px] rounded-[2px] border border-[#BEE1FF]">
                        {review.produk}
                      </span>
                      <span className="text-[13px] text-[#999999]">{review.waktu}</span>
                    </div>
                  </div>
                  
                  {/* Aksi & Badge */}
                  <div className="flex items-center gap-[12px] self-start">
                    <span className={`inline-flex items-center px-[10px] py-[4px] rounded-[4px] text-[13px] font-medium border ${getSentimentBadge(review.sentimen)}`}>
                      {getSentimentIcon(review.sentimen)}
                      {review.sentimen}
                    </span>
                    
                    {/* Tombol Hapus Satuan */}
                    <button 
                      onClick={() => handleDeleteSingleReview(review.id)}
                      className="md:opacity-0 md:group-hover:opacity-100 transition-opacity p-[6px] text-[#999999] hover:text-[#EE4D2D] hover:bg-[#FEF5F3] rounded-[2px]"
                      title="Hapus Ulasan Ini"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                
                {/* Teks Ulasan */}
                <div className="bg-[#F8F8F8] p-[16px] rounded-[4px] border border-[#F0F0F0]">
                  <p className="text-[14px] text-[#444444] leading-relaxed italic">
                    "{review.teks}"
                  </p>
                </div>

              </div>
            ))
          ) : (
            <div className="p-[60px] flex flex-col items-center justify-center text-center">
                <MessageSquareX size={48} className="text-[#CCCCCC] mb-[16px]" />
                <p className="text-[16px] font-medium text-[#222222]">Tidak ada data ulasan.</p>
                <p className="text-[14px] text-[#555555] mt-[8px]">Ulasan dari pelanggan yang masuk melalui QR Code akan muncul di sini.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}