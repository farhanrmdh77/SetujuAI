'use client';

import { useState, useEffect } from 'react';
import {
  Send,
  CheckCircle2,
  MessageSquareHeart,
  Package,
  Store,
  Phone,
  Mail,
  MapPin,
  User
} from 'lucide-react';

export default function UlasanPelangganPage() {
  const [nama, setNama] = useState('');
  const [produkId, setProdukId] = useState('');
  const [teks, setTeks] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [availableProducts, setAvailableProducts] = useState<{ id: string, nama: string }[]>([]);

  // State untuk menyimpan SELURUH data profil toko
  const [storeProfile, setStoreProfile] = useState<{
    namaUsaha: string;
    deskripsi: string;
    logoUrl: string;
    telepon: string;
    kategori: string;
    namaPemilik: string;
    email: string;
    alamat: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    // 1. Tarik daftar produk dari Backend
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://192.168.100.39:8000/ai/public/products');
        const result = await response.json();
        if (response.ok && result.status === 'success') {
          setAvailableProducts(result.data);
        }
      } catch (error) {
        console.error("Gagal menarik produk:", error);
      }
    };

    // 2. Tarik Profil Toko LANGSUNG DARI BACKEND
    const fetchProfile = async () => {
      try {
        const response = await fetch('http://192.168.100.39:8000/ai/public/profile');
        const result = await response.json();
        if (response.ok && result.status === 'success') {
          setStoreProfile(result.data);
        }
      } catch (error) {
        console.error("Gagal menarik profil:", error);
      }
    };

    fetchProducts();
    fetchProfile();
  }, []);

  // ==========================================
  // FUNGSI KIRIM KE BACKEND FASTAPI
  // ==========================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nama || !produkId || !teks) return;

    setIsSubmitting(true);

    try {
      const response = await fetch('http://192.168.100.39:8000/ai/sentiment/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: parseInt(produkId),
          customer_name: nama,
          review_text: teks
        })
      });

      const result = await response.json();

      if (response.ok && result.status === 'success') {
        setIsSuccess(true);
      } else {
        setErrorMessage(result.detail || "Terjadi kesalahan saat memproses ulasan.");
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      setErrorMessage("Gagal terhubung ke server. Pastikan server aktif.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-[16px] font-sans">
        <div className="bg-[#FFFFFF] w-full max-w-[400px] rounded-[8px] p-[32px] text-center shadow-[rgba(0,0,0,0.08)_0px_4px_12px]">
          <div className="w-[64px] h-[64px] bg-[#E6FFFA] rounded-full flex items-center justify-center text-[#00A381] mx-auto mb-[16px]">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="text-[20px] font-bold text-[#222222] mb-[8px]">Ulasan Terkirim!</h2>
          <p className="text-[14px] text-[#555555] mb-[24px]">
            Terima kasih, <strong>{nama}</strong>! Masukan Anda sangat berarti bagi perkembangan
            {storeProfile?.namaUsaha ? ` ${storeProfile.namaUsaha}` : " UMKM kami"}.
          </p>
          <button
            onClick={() => {
              setIsSuccess(false);
              setNama('');
              setTeks('');
              setProdukId('');
            }}
            className="text-[14px] font-medium text-[#EE4D2D] border border-[#EE4D2D] px-[24px] py-[10px] rounded-[4px] hover:bg-[#FEF5F3] transition-colors"
          >
            Kirim Ulasan Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F8] font-sans">

      {/* Header Aplikasi */}
      <header className="bg-[#FFFFFF] h-[60px] flex items-center justify-center shadow-sm sticky top-0 z-10">
        <h1 className="text-[18px] font-bold text-[#EE4D2D] flex items-center gap-[8px]">
          <MessageSquareHeart size={20} />
          SetujuAI
        </h1>
      </header>

      <main className="p-[16px] md:p-[24px] max-w-[480px] mx-auto">

        {/* ==============================================================
            INFO TOKO DINAMIS LENGKAP
        ================================================================== */}
        <div className="bg-[#FFFFFF] rounded-[16px] p-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-[#F0F0F0] flex flex-col items-center text-center mb-[24px] mt-[16px]">

          {/* Logo Toko */}
          {storeProfile?.logoUrl ? (
            <div className="w-[88px] h-[88px] rounded-full overflow-hidden border-[4px] border-[#FFFFFF] shadow-[0_4px_12px_rgba(0,0,0,0.08)] mb-[16px] bg-[#F5F5F5] ring-2 ring-[#FEF5F3]">
              <img src={storeProfile.logoUrl} alt="Logo Toko" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-[88px] h-[88px] bg-gradient-to-br from-[#FEF5F3] to-[#FDE4DF] rounded-full flex items-center justify-center text-[#EE4D2D] mb-[16px] shadow-[0_4px_12px_rgba(238,77,45,0.15)] border-[4px] border-[#FFFFFF]">
              <Store size={40} />
            </div>
          )}

          {/* Nama & Deskripsi Toko */}
          <h2 className="text-[24px] font-extrabold text-[#111111] tracking-tight">
            {storeProfile?.namaUsaha || "Beri Ulasan Produk"}
          </h2>
          <p className="text-[14px] text-[#666666] mt-[8px] px-[8px] leading-relaxed max-w-[90%]">
            {storeProfile?.deskripsi || "Pilih produk yang Anda beli dan bagikan pengalaman Anda."}
          </p>

          {/* Data Pelengkap (Kategori, Pemilik, Email, Alamat) */}
          <div className="flex flex-wrap justify-center gap-[8px] mt-[20px] w-full">
            {storeProfile?.kategori && (
              <span className="inline-flex items-center gap-[6px] bg-[#FEF5F3] text-[#EE4D2D] text-[12px] font-semibold px-[12px] py-[6px] rounded-full border border-[#FDE4DF]">
                <Package size={14} className="text-[#EE4D2D]" /> {storeProfile.kategori}
              </span>
            )}
            {storeProfile?.namaPemilik && (
              <span className="inline-flex items-center gap-[6px] bg-[#F8F9FA] text-[#495057] text-[12px] font-medium px-[12px] py-[6px] rounded-full border border-[#E9ECEF]">
                <User size={14} className="text-[#868E96]" /> {storeProfile.namaPemilik}
              </span>
            )}
            {storeProfile?.email && (
              <span className="inline-flex items-center gap-[6px] bg-[#F8F9FA] text-[#495057] text-[12px] font-medium px-[12px] py-[6px] rounded-full border border-[#E9ECEF]">
                <Mail size={14} className="text-[#868E96]" /> {storeProfile.email}
              </span>
            )}
            {storeProfile?.alamat && (
              <span className="inline-flex items-center gap-[6px] bg-[#F8F9FA] text-[#495057] text-[12px] font-medium px-[12px] py-[6px] rounded-full border border-[#E9ECEF]">
                <MapPin size={14} className="text-[#868E96]" /> {storeProfile.alamat}
              </span>
            )}
          </div>

          {/* Tombol Hubungi WhatsApp */}
          {storeProfile?.telepon && (
            <a
              href={`https://wa.me/${storeProfile.telepon.replace(/^0/, '62')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-[24px] w-full flex justify-center items-center gap-[8px] px-[20px] py-[12px] bg-[#E6FFFA] text-[#00A381] text-[14px] font-bold rounded-[12px] hover:bg-[#CCFBF1] transition-all border border-[#99F6E4] hover:shadow-[0_4px_12px_rgba(0,163,129,0.1)] active:scale-[0.98]"
            >
              <Phone size={18} />
              Hubungi via WhatsApp
            </a>
          )}
        </div>

        {/* Card Form */}
        <div className="bg-[#FFFFFF] rounded-[8px] p-[20px] shadow-[rgba(0,0,0,0.06)_0px_2px_8px]">
          <form onSubmit={handleSubmit} className="space-y-[20px]">

            <div className="space-y-[8px]">
              <label htmlFor="nama" className="block text-[14px] font-medium text-[#222222]">
                Nama Anda <span className="text-[#EE4D2D]">*</span>
              </label>
              <input
                id="nama"
                type="text"
                placeholder="Contoh: Budi Santoso"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full px-[16px] py-[12px] border border-[#D9D9D9] rounded-[4px] text-[14px] text-[#222222] bg-[#FAFAFA] focus:bg-[#FFFFFF] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D] transition-colors"
                required
              />
            </div>

            <div className="space-y-[8px]">
              <label htmlFor="produk" className="block text-[14px] font-medium text-[#222222]">
                Produk yang Dibeli <span className="text-[#EE4D2D]">*</span>
              </label>
              <div className="relative">
                <select
                  id="produk"
                  value={produkId}
                  onChange={(e) => setProdukId(e.target.value)}
                  className="w-full pl-[40px] pr-[16px] py-[12px] border border-[#D9D9D9] rounded-[4px] text-[14px] text-[#222222] bg-[#FAFAFA] focus:bg-[#FFFFFF] focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D] transition-colors appearance-none cursor-pointer"
                  required
                >
                  <option value="" disabled>-- Pilih Produk --</option>
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 left-0 flex items-center pl-[12px] pointer-events-none text-[#999999]">
                  <Package size={18} />
                </div>
              </div>
              {availableProducts.length === 0 && (
                <p className="text-[12px] text-[#EE4D2D] mt-[4px]">
                  Toko ini belum mendaftarkan produk apapun.
                </p>
              )}
            </div>

            <div className="space-y-[8px]">
              <label htmlFor="teks" className="block text-[14px] font-medium text-[#222222]">
                Tulis Ulasan Anda <span className="text-[#EE4D2D]">*</span>
              </label>
              <textarea
                id="teks"
                rows={4}
                placeholder="Ceritakan rasa, kemasan, atau pelayanan yang Anda dapatkan..."
                value={teks}
                onChange={(e) => setTeks(e.target.value)}
                className="w-full px-[16px] py-[12px] border border-[#D9D9D9] rounded-[4px] text-[14px] text-[#222222] bg-[#FAFAFA] focus:bg-[#FFFFFF] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D] transition-colors resize-none"
                required
              />
            </div>

            {/* Pesan Error dari Server */}
            {errorMessage && (
              <div className="p-3 bg-[#FEF5F3] border border-[#FECACA] text-[#EE4D2D] text-[13px] rounded-[4px]">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={!nama || !produkId || !teks || isSubmitting}
              className={`flex w-full justify-center items-center gap-[8px] min-h-[48px] rounded-[4px] px-[16px] text-[15px] font-bold transition-all mt-[12px] ${isSubmitting
                  ? "bg-[#CCCCCC] text-[#666666] cursor-not-allowed"
                  : (nama && produkId && teks)
                    ? "bg-[#EE4D2D] text-[#FFFFFF] hover:bg-[#D0011B] shadow-[rgba(238,77,45,0.25)_0px_4px_12px]"
                    : "bg-[#F5F5F5] text-[#999999] cursor-not-allowed border border-[#D9D9D9]"
                }`}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-[#FFFFFF]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Mengirim Ulasan...
                </>
              ) : (
                <>
                  Kirim Ulasan
                  <Send size={18} />
                </>
              )}
            </button>
            <p className="text-[11px] text-[#999999] text-center mt-[12px]">
              Ulasan Anda akan dianalisis oleh sistem AI (IndoBERT) untuk menjaga kualitas UMKM.
            </p>
          </form>
        </div>

      </main>
    </div>
  );
}