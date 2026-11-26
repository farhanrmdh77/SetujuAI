'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  AlertCircle, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Image as ImageIcon
} from 'lucide-react';
import Swal from 'sweetalert2';

// Tipe data untuk deteksi AI
interface Detection {
  label: string;
  confidence: number; // Berubah jadi number sesuai FastAPI
  bbox: number[];
}

export default function QCDetailPage() {
  const router = useRouter();
  
  // State untuk Data Dinamis YOLOv8
  const [qcId, setQcId] = useState<string | null>(null); // Menyimpan ID QC
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [productName, setProductName] = useState<string>('Memuat Data...');
  const [analysisTime, setAnalysisTime] = useState<string>('');
  const [isPageLoading, setIsPageLoading] = useState<boolean>(true);
  const [detections, setDetections] = useState<Detection[]>([]); 
  const [hasDetections, setHasDetections] = useState<boolean>(false);

  // State untuk Gemini AI
  const [isGeminiLoading, setIsGeminiLoading] = useState(false);
  const [geminiResponse, setGeminiResponse] = useState<string | null>(null);

  // Mengambil data hasil analisis dari halaman sebelumnya saat komponen dimuat
  useEffect(() => {
    const savedImage = sessionStorage.getItem('qcResultImage');
    const savedName = sessionStorage.getItem('qcProductName');
    const savedDetectionsStr = sessionStorage.getItem('qcDetections');
    
    // Kita butuh mengambil ID QC dari riwayat terakhir untuk dikirim ke Gemini
    const savedHistoryStr = localStorage.getItem('qcHistory');

    if (savedImage && savedName && savedHistoryStr) {
      setResultImage(savedImage);
      setProductName(savedName);
      
      try {
        // Mengambil ID Riwayat paling atas (terbaru)
        const historyData = JSON.parse(savedHistoryStr);
        if (historyData.length > 0) {
          setQcId(historyData[0].id);
        }
      } catch (e) {
        console.error("Gagal membaca riwayat", e);
      }
      
      const now = new Date();
      const timeString = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setAnalysisTime(`Hari ini, ${timeString} WIB`);
      
      if (savedDetectionsStr) {
        try {
          const parsedDetections = JSON.parse(savedDetectionsStr);
          setDetections(parsedDetections);
          setHasDetections(parsedDetections.length > 0);
        } catch (error) {
          console.error('Error parsing detections:', error);
          setHasDetections(false);
        }
      } else {
        setHasDetections(false);
      }
      
      setIsPageLoading(false);
    } else {
      router.push('/qc');
    }
  }, [router]);

  // Fungsi Terhubung ke Server Gemini API
  const handleAskGemini = async () => {
    if (!qcId) {
      Swal.fire('Error', 'ID Pemeriksaan tidak ditemukan.', 'error');
      return;
    }

    setIsGeminiLoading(true);
    const token = localStorage.getItem('token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

    try {
      const response = await fetch(`${apiUrl}/ai/qc/${qcId}/advice`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Gagal terhubung ke AI Konsultan.');
      }

      const data = await response.json();
      setGeminiResponse(data.advice);

    } catch (error: any) {
      Swal.fire({
        title: 'Koneksi AI Gagal',
        text: error.message,
        icon: 'error',
        confirmButtonColor: '#EE4D2D'
      });
    } finally {
      setIsGeminiLoading(false);
    }
  };

  const buttonText = hasDetections ? "Minta Saran Perbaikan AI" : "Minta Analisis Gemini";

  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-[#EE4D2D] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">
      
      {/* Navigasi breadcrumb */}
      <div>
        <Link 
          href="/qc" 
          className="inline-flex items-center text-[14px] text-[#0000EE] hover:text-[#0046AB] hover:underline mb-[12px]"
        >
          <ArrowLeft size={16} className="mr-[4px]" />
          Kembali ke Riwayat QC
        </Link>
        <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
          Detail Hasil Pemeriksaan
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[24px]">
        
        {/* Kolom Kiri: Visualisasi */}
        <div className="space-y-[16px]">
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] p-[20px]">
            <h3 className="text-[16px] font-semibold text-[#222222] mb-[16px]">
              Foto Kemasan Dianalisis
            </h3>
            
            <div className="relative w-full aspect-square md:aspect-video bg-[#F8F8F8] border border-[#D9D9D9] rounded-[2px] flex items-center justify-center overflow-hidden">
              {resultImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={resultImage} 
                  alt={`Hasil Analisis ${productName}`} 
                  className="w-full h-full object-contain"
                />
              ) : (
                <>
                  <ImageIcon size={64} className="text-[#CCCCCC]" />
                  <p className="absolute bottom-[20px] text-[#999999] text-[12px]">Gagal memuat gambar dari sistem</p>
                </>
              )}
            </div>

            <div className="mt-[16px] flex items-start gap-[8px] text-[12px] text-[#555555]">
              <AlertCircle size={16} className="text-[#EE4D2D] shrink-0 mt-[2px]" />
              <span>Kotak merah pada gambar di atas adalah area cacat/defect yang digambar otomatis oleh AI YOLOv8 (jika ada deteksi).</span>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Detail & Gemini */}
        <div className="space-y-[16px]">
          
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] p-[20px]">
            <div className="flex justify-between items-start mb-[16px] border-b border-[#F5F5F5] pb-[16px]">
              <div>
                <h3 className="text-[18px] font-bold text-[#000000] capitalize">{productName}</h3>
                <div className="flex items-center gap-[4px] text-[12px] text-[#999999] mt-[4px]">
                  <Clock size={12} />
                  <span>Diperiksa: {analysisTime}</span>
                </div>
              </div>
              
              {hasDetections ? (
                <span className="inline-flex items-center px-[8px] py-[4px] rounded-[4px] text-[12px] font-medium bg-[#FEF5F3] text-[#EE4D2D] border border-[#FECACA] shrink-0">
                  <XCircle size={14} className="mr-[4px]" />
                  Cacat Terdeteksi
                </span>
              ) : (
                <span className="inline-flex items-center px-[8px] py-[4px] rounded-[4px] text-[12px] font-medium bg-[#E6FFFA] text-[#00A381] border border-[#B1F2E8] shrink-0">
                  <CheckCircle2 size={14} className="mr-[4px]" />
                  Aman / Lolos QC
                </span>
              )}
            </div>

            <div className="space-y-[8px]">
              <p className="text-[14px] font-medium text-[#222222]">Ringkasan Temuan Sistem:</p>
              
              {hasDetections ? (
                <ul className="list-disc pl-[20px] text-[14px] text-[#555555] space-y-[4px]">
                  <li><span className="font-semibold text-[#EE4D2D]">Defect Ditemukan.</span> AI mengidentifikasi adanya ketidaksempurnaan visual.</li>
                  <li>SOP Basis Data: Harap tarik produk ini segera dari jalur distribusi utama.</li>
                </ul>
              ) : (
                <ul className="list-disc pl-[20px] text-[14px] text-[#555555] space-y-[4px]">
                  <li><span className="font-semibold text-[#00A381]">Produk Lolos QC.</span> AI tidak menemukan cacat visual yang signifikan pada kemasan.</li>
                  <li>SOP Basis Data: Produk siap untuk masuk ke tahap penyegelan akhir atau distribusi utama.</li>
                </ul>
              )}
            </div>
          </div>

          <div className="bg-[#FFF8E4] rounded-[4px] border border-[#F69113]/30 shadow-[rgba(0,0,0,0.06)_0px_2px_4px] p-[20px]">
            <div className="flex items-center gap-[8px] mb-[12px]">
              <div className="bg-[#F69113] p-[6px] rounded-full text-white shrink-0">
                <Sparkles size={16} />
              </div>
              <h3 className="text-[16px] font-semibold text-[#222222]">
                Saran Pakar AI (Gemini 2.5 Flash)
              </h3>
            </div>

            {!geminiResponse ? (
              <div className="space-y-[16px]">
                <p className="text-[14px] text-[#555555]">
                  {hasDetections 
                    ? `Butuh saran perbaikan yang lebih detail mengenai cara mencegah kerusakan pada ${productName} ini?`
                    : `Ingin meminta saran apresiasi atau langkah pencegahan jangka panjang untuk menjaga kualitas ${productName} ini?`
                  }
                </p>
                <button 
                  onClick={handleAskGemini}
                  disabled={isGeminiLoading}
                  className={`flex w-full sm:w-auto justify-center items-center h-[40px] rounded-[2px] px-[20px] text-[14px] font-normal leading-[20px] transition-all ${
                    isGeminiLoading 
                      ? 'bg-[#CCCCCC] text-[#666666] cursor-not-allowed'
                      : 'bg-[#EE4D2D] text-[#FFFFFF] hover:bg-[#D0011B] hover:shadow-[rgba(0,0,0,0.12)_0px_2px_8px] active:scale-[0.98]'
                  }`}
                >
                  {isGeminiLoading ? (
                    <span className="flex items-center gap-[8px]">
                      <svg className="animate-spin h-4 w-4 text-[#FFFFFF]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Menghubungi AI...
                    </span>
                  ) : (
                    buttonText
                  )}
                </button>
              </div>
            ) : (
              <div className="bg-[#FFFFFF] border border-[#F69113]/20 rounded-[2px] p-[16px]">
                {/* Menambahkan custom class untuk merapikan list/markdown dasar dari Gemini */}
                <div className="text-[14px] text-[#222222] whitespace-pre-wrap leading-relaxed prose prose-sm max-w-none">
                  {geminiResponse}
                </div>
                <div className="mt-[16px] pt-[12px] border-t border-[#F5F5F5] flex items-center justify-between">
                  <p className="text-[12px] text-[#999999] italic">
                    Dihasilkan oleh Gemini 2.5 Flash
                  </p>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(geminiResponse || '');
                      Swal.fire({ title: 'Tersalin!', icon: 'success', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
                    }}
                    className="text-[12px] text-[#0000EE] hover:underline"
                  >
                    Salin Teks
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}