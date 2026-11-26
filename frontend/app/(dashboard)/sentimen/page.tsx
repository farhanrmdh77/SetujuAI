'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  QrCode, 
  Printer, 
  Download, 
  Smile, 
  Frown, 
  Meh, 
  MessageSquare,
  TrendingUp
} from 'lucide-react';

interface ReviewItem {
  id: string;
  nama: string;
  teks: string;
  sentimen: string;
  waktu: string;
  produk: string;
}

export default function SentimenPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    positif: 0,
    netral: 0,
    negatif: 0
  });

  const [topTopics, setTopTopics] = useState<{word: string, count: number, type: 'pos'|'neg'}[]>([]);

  const qrCodeImageUrl = "https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=http://192.168.100.39:3000/ulasan";

  // ==========================================
  // 1. TARIK DATA DARI BACKEND
  // ==========================================
  useEffect(() => {
    const fetchSentimen = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:8000/ai/sentiment/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
          const dataUlasan = result.data;
          setReviews(dataUlasan);
          
          setStats({
            total: dataUlasan.length,
            positif: dataUlasan.filter((r: ReviewItem) => r.sentimen === 'Positif').length,
            netral: dataUlasan.filter((r: ReviewItem) => r.sentimen === 'Netral').length,
            negatif: dataUlasan.filter((r: ReviewItem) => r.sentimen === 'Negatif').length
          });

          const positiveWords = ['enak', 'mantap', 'bagus', 'keren', 'suka', 'puas', 'cepat', 'rapi', 'gurih', 'juara'];
          const negativeWords = ['jelek', 'basi', 'penyok', 'lama', 'kecewa', 'mahal', 'pahit', 'hancur', 'buruk', 'kurang'];
          
          const counts: Record<string, {count: number, type: 'pos'|'neg'}> = {};
          
          dataUlasan.forEach((r: ReviewItem) => {
            const txt = r.teks.toLowerCase();
            positiveWords.forEach(w => {
              if (txt.includes(w)) counts[w] = { count: (counts[w]?.count || 0) + 1, type: 'pos' };
            });
            negativeWords.forEach(w => {
              if (txt.includes(w)) counts[w] = { count: (counts[w]?.count || 0) + 1, type: 'neg' };
            });
          });

          const sortedTopics = Object.entries(counts)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 8)
            .map(([word, data]) => ({ word, count: data.count, type: data.type }));
            
          setTopTopics(sortedTopics);
        }
      } catch (error) {
        console.error("Gagal menarik data sentimen:", error);
      }
    };

    fetchSentimen();
  }, []);

  // ==========================================
  // 2. OLAH DATA UNTUK GRAFIK (SUPER PINTAR)
  // ==========================================
  const chartData = useMemo(() => {
    const monthNamesIndo = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const monthNamesEng = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    const last5Days = Array.from({length: 5}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (4 - i));
      const day = d.getDate().toString().padStart(2, '0');
      const monthIndo = monthNamesIndo[d.getMonth()];
      const monthEng = monthNamesEng[d.getMonth()];
      const year = d.getFullYear();
      
      return {
        fullStrIndo: `${day} ${monthIndo} ${year}`, 
        fullStrEng: `${day} ${monthEng} ${year}`,   
        displayStr: `${day} ${monthIndo}`,
        isToday: i === 4 // Menandai bahwa ini adalah kotak untuk "Hari Ini" (ujung kanan grafik)
      };
    });

    return last5Days.map(dayInfo => {
      const dailyReviews = reviews.filter(r => {
        const waktu = r.waktu.toLowerCase();
        
        // 1. Kalau format waktunya cocok dengan Bahasa Indonesia (Cth: 15 Agu 2026)
        if (r.waktu.includes(dayInfo.fullStrIndo)) return true;
        // 2. Kalau format waktunya cocok dengan Bahasa Inggris (Cth: 15 Aug 2026)
        if (r.waktu.includes(dayInfo.fullStrEng)) return true;
        // 3. JIKA TERTULIS "Baru Saja", PAKSA MASUK KE GRAFIK HARI INI
        if (dayInfo.isToday && waktu.includes('baru')) return true;
        
        return false;
      });

      return {
        label: dayInfo.displayStr,
        positif: dailyReviews.filter(r => r.sentimen === 'Positif').length,
        negatif: dailyReviews.filter(r => r.sentimen === 'Negatif').length,
      };
    });
  }, [reviews]);

  const maxChartScale = Math.max(...chartData.map(d => Math.max(d.positif, d.negatif)), 4);

  // ==========================================
  // FUNGSI UNDUH & CETAK QR CODE
  // ==========================================
  const handleDownloadQR = async () => {
    try {
      const response = await fetch(qrCodeImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'QRCode_Toko_SetujuAI.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert("Terjadi kesalahan saat mengunduh QR Code.");
    }
  };

  const handlePrintQR = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>Cetak QR Code</title>
          <style>body{text-align:center;font-family:sans-serif;}img{width:300px;}</style></head>
          <body><h2>Scan untuk Beri Ulasan</h2><img src="${qrCodeImageUrl}" />
          <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500);}</script></body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const getSentimentBadge = (sentimen: string) => {
    switch (sentimen) {
      case 'Positif': return 'bg-[#E6FFFA] text-[#00A381] border-[#B1F2E8]';
      case 'Negatif': return 'bg-[#FEF5F3] text-[#EE4D2D] border-[#FECACA]';
      default: return 'bg-[#F8F9FA] text-[#6C757D] border-[#DEE2E6]';
    }
  };

  const getSentimentIcon = (sentimen: string) => {
    switch (sentimen) {
      case 'Positif': return <Smile size={16} className="mr-1" />;
      case 'Negatif': return <Frown size={16} className="mr-1" />;
      default: return <Meh size={16} className="mr-1" />;
    }
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">
      
      <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
        <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
          Analisis Sentimen Ulasan
        </h2>
        <p className="text-[14px] text-[#555555] mt-[4px]">
          Pantau kepuasan pelanggan secara otomatis dari ulasan yang masuk melalui QR Code tokomu.
        </p>
      </div>

      {/* Baris Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-[16px]">
        <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.04)_0px_2px_4px] flex items-center gap-[16px]">
          <div className="w-[48px] h-[48px] bg-[#F5F5F5] rounded-full flex items-center justify-center text-[#555555]">
            <MessageSquare size={24} />
          </div>
          <div>
            <p className="text-[13px] text-[#555555] font-medium">Total Ulasan</p>
            <h4 className="text-[24px] font-bold text-[#222222]">{stats.total}</h4>
          </div>
        </div>
        
        <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.04)_0px_2px_4px] flex items-center gap-[16px]">
          <div className="w-[48px] h-[48px] bg-[#E6FFFA] rounded-full flex items-center justify-center text-[#00A381]">
            <Smile size={24} />
          </div>
          <div>
            <p className="text-[13px] text-[#555555] font-medium">Sentimen Positif</p>
            <h4 className="text-[24px] font-bold text-[#00A381]">{stats.positif}</h4>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.04)_0px_2px_4px] flex items-center gap-[16px]">
          <div className="w-[48px] h-[48px] bg-[#F8F9FA] rounded-full flex items-center justify-center text-[#6C757D]">
            <Meh size={24} />
          </div>
          <div>
            <p className="text-[13px] text-[#555555] font-medium">Sentimen Netral</p>
            <h4 className="text-[24px] font-bold text-[#6C757D]">{stats.netral}</h4>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.04)_0px_2px_4px] flex items-center gap-[16px]">
          <div className="w-[48px] h-[48px] bg-[#FEF5F3] rounded-full flex items-center justify-center text-[#EE4D2D]">
            <Frown size={24} />
          </div>
          <div>
            <p className="text-[13px] text-[#555555] font-medium">Sentimen Negatif</p>
            <h4 className="text-[24px] font-bold text-[#EE4D2D]">{stats.negatif}</h4>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[24px]">
        
        {/* KOLOM KIRI */}
        <div className="flex flex-col gap-[24px] h-fit">
          
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex flex-col h-auto">
            <div className="p-[20px] border-b border-[#F5F5F5] bg-[#FAFAFA]">
              <h3 className="text-[16px] font-semibold text-[#222222] flex items-center gap-[8px]">
                <QrCode size={18} className="text-[#EE4D2D]"/>
                QR Code Ulasan Toko
              </h3>
            </div>
            <div className="p-[20px] flex flex-col items-center text-center">
              <div className="w-[150px] h-[150px] md:w-[180px] md:h-[180px] bg-white border-2 border-dashed border-[#D9D9D9] p-[10px] rounded-[8px] mb-[16px] flex items-center justify-center shrink-0">
                <img src={qrCodeImageUrl} alt="QR Code" className="w-full h-full object-cover" />
              </div>
              <p className="text-[13px] text-[#555555] mb-[20px]">
                Cetak dan pajang QR Code ini agar pelanggan dapat langsung memberi ulasan.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-[12px] w-full shrink-0">
                <button onClick={handleDownloadQR} className="w-full sm:flex-1 inline-flex justify-center items-center gap-[8px] min-h-[44px] bg-[#EE4D2D] text-white text-[14px] font-medium rounded-[4px] hover:bg-[#D0011B] shadow-sm">
                  <Download size={16} /> Unduh
                </button>
                <button onClick={handlePrintQR} className="w-full sm:flex-1 inline-flex justify-center items-center gap-[8px] min-h-[44px] bg-white text-[#555555] border border-[#D9D9D9] text-[14px] font-medium rounded-[4px] hover:bg-[#F5F5F5]">
                  <Printer size={16} /> Cetak
                </button>
              </div>
            </div>
          </div>

          {/* TOPIK DINAMIS */}
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex flex-col h-auto">
            <div className="p-[20px] border-b border-[#F5F5F5]">
              <h3 className="text-[16px] font-semibold text-[#222222]">Topik Paling Sering Muncul</h3>
            </div>
            <div className="p-[20px] flex flex-wrap justify-center items-center gap-[14px] min-h-[150px]">
              {topTopics.length > 0 ? (
                topTopics.map((t, idx) => (
                  <span 
                    key={idx} 
                    className={`capitalize ${t.type === 'pos' ? 'text-[#26AA99]' : 'text-[#EE4D2D]'} ${t.count >= 3 ? 'text-[28px] font-bold' : t.count === 2 ? 'text-[20px] font-semibold' : 'text-[15px] font-medium'}`}
                  >
                    {t.word}
                  </span>
                ))
              ) : (
                <span className="text-[14px] text-[#999999] text-center">
                  Belum ada topik yang terdeteksi dari ulasan.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN */}
        <div className="lg:col-span-2 space-y-[24px]">
          
          {/* GRAFIK DINAMIS */}
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
            <div className="p-[20px] border-b border-[#F5F5F5] flex justify-between items-center">
              <h3 className="text-[16px] font-semibold text-[#222222] flex items-center gap-[8px]">
                <TrendingUp size={18} className="text-[#555555]"/>
                Tren Sentimen 5 Hari Terakhir
              </h3>
            </div>
            <div className="p-[20px] h-[250px] flex items-end justify-between gap-[8px] pt-[40px]">
              {chartData.map((data, idx) => (
                <div key={idx} className="w-full flex flex-col items-center gap-[8px] group relative">
                  <div className="w-full flex justify-center items-end gap-[4px] h-[180px]">
                    {/* Bar Merah (Negatif) */}
                    <div 
                      className="w-[30%] bg-[#FECACA] rounded-t-[2px] transition-all duration-500 hover:bg-[#EE4D2D]" 
                      style={{ height: `${(data.negatif / maxChartScale) * 100}%` }}
                      title={`Negatif: ${data.negatif}`}
                    ></div>
                    {/* Bar Hijau (Positif) */}
                    <div 
                      className="w-[40%] bg-[#26AA99] rounded-t-[2px] transition-all duration-500 hover:bg-[#1C8274]" 
                      style={{ height: `${(data.positif / maxChartScale) * 100}%` }}
                      title={`Positif: ${data.positif}`}
                    ></div>
                  </div>
                  <span className="text-[12px] text-[#999999]">{data.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
            <div className="p-[20px] border-b border-[#F5F5F5] flex justify-between items-center">
              <h3 className="text-[16px] font-semibold text-[#222222] flex items-center gap-[8px]">
                <MessageSquare size={18} className="text-[#555555]"/>
                Ulasan Pelanggan Terbaru
              </h3>
            </div>
            
            <div className="divide-y divide-[#F5F5F5]">
              {reviews.length > 0 ? (
                reviews.slice(0, 4).map((review) => (
                  <div key={review.id} className="p-[20px] hover:bg-[#FAFAFA] transition-colors">
                    <div className="flex justify-between items-start mb-[8px]">
                      <div>
                        <h4 className="text-[15px] font-semibold text-[#222222]">{review.nama}</h4>
                        <div className="flex items-center gap-[6px] mt-[2px]">
                          <span className="text-[12px] font-medium text-[#0000EE] bg-[#E6F0F9] px-[6px] py-[2px] rounded">
                            {review.produk}
                          </span>
                          <span className="text-[12px] text-[#999999]">{review.waktu}</span>
                        </div>
                      </div>
                      
                      <span className={`inline-flex items-center px-[8px] py-[4px] rounded-[4px] text-[12px] font-medium border ${getSentimentBadge(review.sentimen)}`}>
                        {getSentimentIcon(review.sentimen)}
                        {review.sentimen}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#444444] leading-relaxed mt-[8px]">
                      "{review.teks}"
                    </p>
                  </div>
                ))
              ) : (
                <div className="p-[40px] text-center text-[#999999] text-[14px]">
                  Belum ada ulasan yang masuk. Minta pelanggan scan QR Code Anda!
                </div>
              )}
            </div>
            
            <div className="p-[16px] border-t border-[#F5F5F5] text-center bg-[#FAFAFA]">
              <Link 
                href="/sentimen/riwayat" 
                className="text-[14px] font-medium text-[#0000EE] hover:text-[#0046AB] hover:underline transition-colors"
              >
                Lihat Semua Ulasan ({stats.total})
              </Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}