'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Upload, ArrowLeft, ImageIcon, CheckCircle2 } from 'lucide-react';

export default function TambahProdukPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fungsi untuk menangani pemilihan file gambar
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      // Membuat URL lokal sementara agar gambar bisa dipratinjau di layar
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  // Fungsi untuk mengirim data ke FastAPI (MinIO & PostgreSQL)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      alert('Mohon unggah foto kemasan produk terlebih dahulu!');
      return;
    }

    setIsLoading(true);
    const token = localStorage.getItem('token');

    if (!token) {
      alert('Sesi Anda telah habis. Silakan masuk kembali.');
      router.push('/login');
      return;
    }

    try {
      // Menggunakan FormData karena kita mengirimkan File (multipart/form-data)
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('file', file);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      
      const response = await fetch(`${apiUrl}/products/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
          // CATATAN PENTING: Jangan tulis 'Content-Type': 'multipart/form-data' di sini!
          // Browser akan secara otomatis mengatur boundary pemisah file jika dibiarkan kosong.
        },
        body: formData,
      });

      if (response.ok) {
        alert('Produk berhasil ditambahkan ke dalam sistem!');
        router.push('/dashboard'); // Kembalikan ke halaman dasbor setelah sukses
      } else {
        const data = await response.json();
        alert(`Gagal menyimpan produk: ${data.detail || 'Terjadi kesalahan'}`);
      }
    } catch (error) {
      console.error(error);
      alert('Gagal terhubung ke server. Pastikan backend menyala.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[800px] mx-auto space-y-[24px] font-sans">
      
      {/* HEADER & TOMBOL KEMBALI */}
      <div className="flex items-center gap-[12px] mb-[8px]">
        <Link href="/dashboard" className="p-[8px] hover:bg-[#F5F5F5] rounded-full transition-colors text-[#555555]">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="text-[24px] font-bold text-[#000000]">Tambah Produk Baru</h2>
          <p className="text-[14px] text-[#555555]">Unggah foto kemasan produkmu untuk dianalisis oleh AI.</p>
        </div>
      </div>

      {/* KARTU FORMULIR */}
      <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
        <form onSubmit={handleSubmit} className="p-[24px] space-y-[20px]">
          
          {/* Input Nama Produk */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Nama Produk <span className="text-[#EE4D2D]">*</span>
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 transition-all"
              placeholder="Contoh: Kopi Bubuk AAA, Pempek Panggang..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Input Deskripsi */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              disabled={isLoading}
              rows={3}
              className="block w-full p-[12px] text-[14px] text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 transition-all resize-y"
              placeholder="Jelaskan sedikit tentang produk ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Area Upload Foto */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Foto Kemasan Produk <span className="text-[#EE4D2D]">*</span>
            </label>
            
            <div className="relative border-2 border-dashed border-[#D9D9D9] rounded-[4px] bg-[#FAFAFA] hover:bg-[#F5F5F5] transition-colors group">
              <input
                type="file"
                accept="image/*"
                required
                disabled={isLoading}
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              
              <div className="p-[32px] flex flex-col items-center justify-center text-center gap-[12px]">
                {preview ? (
                  // Pratinjau Gambar jika sudah dipilih
                  <div className="relative w-full max-w-[200px] aspect-square rounded-[4px] overflow-hidden border border-[#EEEEEE] shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="Pratinjau" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-[#000000]/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-white text-[12px] font-medium flex items-center gap-[4px]">
                        <Upload size={14} /> Ganti Foto
                      </p>
                    </div>
                  </div>
                ) : (
                  // Tampilan kosong jika belum ada gambar
                  <>
                    <div className="w-[48px] h-[48px] bg-[#FEF5F3] text-[#EE4D2D] rounded-full flex items-center justify-center">
                      <ImageIcon size={24} />
                    </div>
                    <div>
                      <p className="text-[14px] font-medium text-[#222222]">
                        Klik atau seret foto ke area ini
                      </p>
                      <p className="text-[12px] text-[#999999] mt-[4px]">
                        Format PNG, JPG, atau JPEG (Maks. 5MB)
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tombol Submit */}
          <div className="pt-[12px]">
            <button
              type="submit"
              disabled={isLoading}
              className={`flex w-full justify-center items-center gap-[8px] min-h-[44px] rounded-[2px] text-[14px] font-medium text-[#FFFFFF] transition-all ${
                isLoading ? 'bg-[#CCCCCC] cursor-not-allowed' : 'bg-[#EE4D2D] hover:bg-[#D0011B]'
              }`}
            >
              {isLoading ? (
                'Menyimpan...'
              ) : (
                <>
                  <CheckCircle2 size={18} /> Simpan Produk
                </>
              )}
            </button>
          </div>

        </form>
      </div>
      
    </div>
  );
}