'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, Clock, FileImage, Camera, ChevronDown, Image as ImageIcon, X, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

interface HistoryItem {
  id: string;
  nama: string;
  waktu: string;
  status: string;
  image_url: string; // <-- Berubah dari base64 menjadi URL
  detections: any[];
}

// Interface menyesuaikan database
interface Product {
  id: number;
  name: string;
}

export default function QCPage() {
  const router = useRouter();

  const [productId, setProductId] = useState(''); // <-- Menyimpan ID, bukan Nama
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [historyData, setHistoryData] = useState<HistoryItem[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);

  const [isMobileDevice, setIsMobileDevice] = useState(false);

  const [showWebcam, setShowWebcam] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Tarik daftar produk langsung dari Database FastAPI
    const fetchProducts = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
        const response = await fetch(`${apiUrl}/products/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setAvailableProducts(data);
        }
      } catch (error) {
        console.error("Gagal mengambil produk", error);
      }
    };

    fetchProducts();

    const savedHistory = localStorage.getItem('qcHistory');
    if (savedHistory) setHistoryData(JSON.parse(savedHistory));

    const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
    setIsMobileDevice(isMobile);

    return () => {
      stopCamera();
    };
  }, [router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const fileUrl = URL.createObjectURL(file);
      setPreviewUrl(fileUrl);
    }
    e.target.value = '';
  };

  const startCamera = async () => {
    setShowWebcam(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error("Error accessing webcam", error);
      setShowWebcam(false);
      Swal.fire({
        title: 'Kamera Tidak Tersedia',
        text: 'Pastikan laptop memiliki webcam dan Anda memberikan izin akses pada browser.',
        icon: 'error',
        confirmButtonColor: '#EE4D2D',
        confirmButtonText: 'Tutup'
      });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowWebcam(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        canvasRef.current.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "webcam-capture.jpg", { type: "image/jpeg" });
            setSelectedFile(file);
            const fileUrl = URL.createObjectURL(file);
            setPreviewUrl(fileUrl);
            stopCamera();
          }
        }, 'image/jpeg');
      }
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !productId) return;
    setIsAnalyzing(true);

    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('product_id', productId); // <-- Kirim ID produk

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

      // Hit endpoint AI baru dengan Token JWT
      const response = await fetch(`${apiUrl}/ai/qc`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Gagal terhubung ke server AI');
      }

      const responseData = await response.json();
      const result = responseData.data;

      if (result.image_url) {
        // Simpan hasil ke Session untuk halaman Detail
        sessionStorage.setItem('qcResultImage', result.image_url);
        sessionStorage.setItem('qcProductName', result.product_name);
        sessionStorage.setItem('qcDetections', JSON.stringify(result.defect_labels || []));

        const now = new Date();
        const timeString = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

        // Logika Status dari Database
        const itemStatus = result.status_qc === 'lolos' ? 'Lolos' : 'Tidak Lolos';

        const newHistoryItem: HistoryItem = {
          id: result.id.toString(),
          nama: result.product_name,
          waktu: timeString,
          status: itemStatus,
          image_url: result.image_url,
          detections: result.defect_labels || []
        };

        const existingHistory = JSON.parse(localStorage.getItem('qcHistory') || '[]');
        const updatedHistory = [newHistoryItem, ...existingHistory];
        localStorage.setItem('qcHistory', JSON.stringify(updatedHistory));

        setIsAnalyzing(false);
        router.push('/qc/detail');
      } else {
        throw new Error("Gambar gagal diproses oleh AI.");
      }
    } catch (error: any) {
      console.error('Error:', error);
      setIsAnalyzing(false);
      Swal.fire({
        title: 'Analisis Gagal',
        text: error.message || 'Terjadi kesalahan saat menganalisis gambar. Pastikan server Backend aktif.',
        icon: 'error',
        confirmButtonColor: '#EE4D2D',
        confirmButtonText: 'Tutup'
      });
    }
  };

  const handleViewHistoryDetail = (item: HistoryItem) => {
    sessionStorage.setItem('qcResultImage', item.image_url);
    sessionStorage.setItem('qcProductName', item.nama);
    sessionStorage.setItem('qcDetections', JSON.stringify(item.detections));
    router.push('/qc/detail');
  };

  const handleDeleteHistory = (id: string) => {
    Swal.fire({
      title: 'Hapus Riwayat?',
      text: "Data analisis ini akan dihapus dari riwayat Anda.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EE4D2D',
      cancelButtonColor: '#999999',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        const updatedHistory = historyData.filter((item) => item.id !== id);
        setHistoryData(updatedHistory);
        localStorage.setItem('qcHistory', JSON.stringify(updatedHistory));

        Swal.fire({
          title: 'Terhapus!',
          text: 'Riwayat analisis berhasil dihapus.',
          icon: 'success',
          confirmButtonColor: '#26AA99',
          timer: 1500,
          showConfirmButton: false
        });
      }
    });
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans relative">

      {/* Modal Webcam Laptop */}
      {showWebcam && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex flex-col items-center justify-center p-4">
          <div className="bg-white p-4 rounded-lg shadow-xl max-w-[600px] w-full flex flex-col items-center">
            <div className="flex justify-between items-center w-full mb-4">
              <h3 className="text-lg font-bold text-[#222222] flex items-center gap-2">
                <Camera size={20} className="text-[#EE4D2D]" />
                Kamera Langsung
              </h3>
              <button onClick={stopCamera} className="text-gray-500 hover:text-red-500">
                <X size={24} />
              </button>
            </div>

            <div className="relative w-full aspect-video bg-black rounded overflow-hidden mb-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover mirror-mode"
                style={{ transform: "scaleX(-1)" }}
              />
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <button
              onClick={capturePhoto}
              className="w-full sm:w-auto px-8 py-3 bg-[#EE4D2D] text-white font-bold rounded hover:bg-[#D0011B] transition-colors flex items-center justify-center gap-2"
            >
              <Camera size={20} />
              Jepret Foto
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
        <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
          Pengenalan & Analisis Produk
        </h2>
        <p className="text-[14px] text-[#555555] mt-[4px]">
          Pilih nama produk dan ambil fotonya untuk dianalisis kecacatannya oleh AI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[24px]">

        {/* KOLOM KIRI: FORM UPLOAD */}
        <div className="lg:col-span-1 space-y-[16px]">
          <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
            <h3 className="text-[16px] font-semibold text-[#222222] mb-[16px]">
              Form Analisis Baru
            </h3>

            <form onSubmit={handleUpload} className="space-y-[20px]">

              <div className="space-y-[8px]">
                <label htmlFor="productName" className="block text-[14px] font-medium text-[#222222]">
                  Nama Produk <span className="text-[#EE4D2D]">*</span>
                </label>
                <div className="relative">
                  <select
                    id="productName"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full pl-[16px] pr-[40px] py-[12px] border border-[#D9D9D9] rounded-[4px] text-[14px] text-[#222222] bg-white focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D] transition-colors appearance-none cursor-pointer"
                    required
                  >
                    <option value="" disabled>-- Pilih Produk --</option>
                    {availableProducts.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-[12px] pointer-events-none text-[#555555]">
                    <ChevronDown size={18} />
                  </div>
                </div>
                {availableProducts.length === 0 && (
                  <p className="text-[12px] text-[#EE4D2D] mt-[4px]">
                    * Anda belum memiliki produk. Silakan tambahkan di menu "Katalog Produk".
                  </p>
                )}
              </div>

              {/* AREA UNGGAH GAMBAR (SISTEM HYBRID) */}
              <div className="space-y-[12px]">
                <label className="block text-[14px] font-medium text-[#222222]">
                  Foto Kemasan <span className="text-[#EE4D2D]">*</span>
                </label>

                <label
                  htmlFor="gallery-upload"
                  className="flex flex-col items-center justify-center w-full min-h-[180px] border-2 border-dashed border-[#D9D9D9] rounded-[4px] bg-[#F8F8F8] hover:bg-[#FEF5F3] hover:border-[#EE4D2D] transition-all cursor-pointer overflow-hidden relative"
                >
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="absolute inset-0 w-full h-full object-cover opacity-90 hover:opacity-75 transition-opacity"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <ImageIcon size={40} className="text-[#999999] mb-[12px] group-hover:text-[#EE4D2D]" />
                      <p className="text-[14px] text-[#555555] font-medium text-center px-[16px]">
                        Ketuk untuk membuka Galeri / Folder
                      </p>
                    </div>
                  )}
                  <input
                    id="gallery-upload"
                    type="file"
                    accept="image/jpeg, image/png, image/webp"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>

                {isMobileDevice ? (
                  <label
                    htmlFor="mobile-camera-upload"
                    className="flex w-full justify-center items-center gap-[8px] min-h-[44px] bg-[#FFFFFF] text-[#222222] border border-[#D9D9D9] text-[14px] font-medium rounded-[4px] hover:bg-[#F5F5F5] transition-colors cursor-pointer shadow-sm"
                  >
                    <Camera size={18} className="text-[#555555]" />
                    {previewUrl ? "Ambil Ulang dari Kamera HP" : "Ambil Langsung dari Kamera"}
                    <input
                      id="mobile-camera-upload"
                      type="file"
                      accept="image/jpeg, image/png, image/webp"
                      capture="environment"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex w-full justify-center items-center gap-[8px] min-h-[44px] bg-[#FFFFFF] text-[#222222] border border-[#D9D9D9] text-[14px] font-medium rounded-[4px] hover:bg-[#F5F5F5] hover:border-[#CCCCCC] transition-colors cursor-pointer shadow-sm"
                  >
                    <Camera size={18} className="text-[#555555]" />
                    {previewUrl ? "Ambil Ulang dari Webcam" : "Gunakan Webcam Laptop"}
                  </button>
                )}

              </div>

              <button
                type="submit"
                disabled={!selectedFile || !productId || isAnalyzing}
                className={`flex w-full justify-center items-center min-h-[44px] rounded-[2px] px-[16px] text-[14px] font-medium transition-all ${isAnalyzing
                    ? "bg-[#CCCCCC] text-[#666666] cursor-not-allowed"
                    : (selectedFile && productId)
                      ? "bg-[#EE4D2D] text-[#FFFFFF] hover:bg-[#D0011B] shadow-[rgba(0,0,0,0.12)_0px_2px_8px]"
                      : "bg-[#F5F5F5] text-[#999999] cursor-not-allowed border border-[#D9D9D9]"
                  }`}
              >
                {isAnalyzing ? (
                  <span className="flex items-center gap-[8px]">
                    <svg className="animate-spin h-5 w-5 text-[#666666]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Menganalisis...
                  </span>
                ) : (
                  "Analisis Gambar Sekarang"
                )}
              </button>
            </form>
          </div>
        </div>

        {/* KOLOM KANAN: RIWAYAT PEMERIKSAAN DINAMIS */}
        <div className="lg:col-span-2">
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
            <div className="p-[20px] border-b border-[#F5F5F5] flex justify-between items-center">
              <h3 className="text-[16px] font-semibold text-[#222222]">
                Riwayat Analisis Terakhir
              </h3>

              <Link
                href="/qc/riwayat"
                className="inline-flex items-center justify-center min-h-[44px] text-[14px] text-[#0000EE] hover:text-[#0046AB] hover:bg-[#F5F5F5] border border-[#0000EE] px-[16px] rounded-[2px] transition-colors"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="divide-y divide-[#F5F5F5]">
              {historyData.length > 0 ? (
                historyData.slice(0, 3).map((item) => (
                  <div key={item.id} className="p-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] hover:bg-[#F8F8F8] transition-colors group">

                    <div className="flex items-start gap-[12px] flex-1">
                      <div className="w-[48px] h-[48px] bg-[#E6F0F9] rounded-[4px] flex items-center justify-center text-[#066BC8] shrink-0 overflow-hidden">
                        {item.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image_url} alt={item.nama} className="w-full h-full object-cover" />
                        ) : (
                          <FileImage size={24} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[14px] font-semibold text-[#222222] capitalize truncate">{item.nama}</h4>
                        <div className="flex items-center gap-[4px] text-[14px] text-[#999999] mt-[2px]">
                          <Clock size={14} />
                          <span className="truncate">{item.waktu}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-[12px] self-stretch sm:self-auto justify-between sm:justify-end ml-[60px] sm:ml-0 shrink-0">
                      <span className={`inline-flex items-center px-[8px] py-[4px] rounded-[4px] text-[14px] font-medium border ${item.status === 'Lolos'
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
                        <button
                          onClick={() => handleDeleteHistory(item.id)}
                          className="md:opacity-0 md:group-hover:opacity-100 inline-flex items-center justify-center w-[40px] h-[44px] text-[#999999] hover:text-[#EE4D2D] hover:bg-[#FEF5F3] border border-transparent hover:border-[#FECACA] rounded-[2px] transition-all"
                          title="Hapus Riwayat"
                        >
                          <Trash2 size={18} />
                        </button>

                        <button
                          onClick={() => handleViewHistoryDetail(item)}
                          className="inline-flex items-center justify-center min-h-[44px] px-[16px] text-[14px] font-medium text-[#0000EE] hover:text-[#0046AB] hover:bg-[#F5F5F5] border border-[#0000EE] rounded-[2px] transition-colors"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-[40px] flex flex-col items-center justify-center text-center">
                  <FileImage size={40} className="text-[#CCCCCC] mb-[12px]" />
                  <p className="text-[14px] text-[#555555] font-medium">Belum ada riwayat analisis.</p>
                  <p className="text-[12px] text-[#999999] mt-[4px]">Silakan unggah foto produk di samping untuk memulai.</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
