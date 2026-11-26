'use client';

import { useState, useEffect } from 'react';
import { 
  Store, User, Mail, Phone, MapPin, Camera, Save, Tag
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function ProfilePage() {
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    namaUsaha: '',
    namaPemilik: '',
    email: 'admin@setujuai.com', 
    telepon: '',
    kategori: 'Retail & Produk Umum',
    alamat: '',
    deskripsi: '',
    logoUrl: '' 
  });

  // Tarik data asli dari Backend saat halaman dimuat
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('http://localhost:8000/ai/public/profile');
        const result = await response.json();
        
        if (result.status === 'success') {
          setFormData({ ...formData, ...result.data });
          // Simpan juga ke local untuk keperluan nama di Dasbor Utama
          localStorage.setItem('profilToko', JSON.stringify(result.data));
        }
      } catch (error) {
        console.error("Gagal menarik profil:", error);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, logoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      // Kirim data ke Backend
      const response = await fetch('http://localhost:8000/ai/profile/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        // Simpan cadangan ke local untuk nama di Dashboard
        localStorage.setItem('profilToko', JSON.stringify(formData));
        
        Swal.fire({
          title: 'Tersimpan!',
          text: 'Profil toko berhasil diperbarui. Perubahan akan langsung terlihat di form ulasan HP pelanggan.',
          icon: 'success',
          confirmButtonColor: '#26AA99', 
        });
      }
    } catch (error) {
      Swal.fire('Error!', 'Gagal terhubung ke server.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1024px] mx-auto space-y-[24px] font-sans">
      <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
        <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">Profil Usaha</h2>
        <p className="text-[14px] text-[#555555] mt-[4px]">
          Kelola informasi dasar dan identitas toko Anda. Data ini akan ditampilkan pada halaman Scan QR Pelanggan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[24px] items-start">
        {/* KOLOM KIRI: LOGO */}
        <div className="lg:col-span-1 bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] p-[24px] flex flex-col items-center text-center">
          <label htmlFor="logo-upload" className="relative group cursor-pointer">
            <div className="w-[120px] h-[120px] rounded-full bg-[#F5F5F5] border border-[#D9D9D9] flex items-center justify-center overflow-hidden">
              {formData.logoUrl ? (
                <img src={formData.logoUrl} alt="Logo Toko" className="w-full h-full object-cover" />
              ) : (
                <Store size={48} className="text-[#CCCCCC]" />
              )}
            </div>
            <div className="absolute inset-0 bg-[#000000]/50 rounded-full opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity">
              <Camera size={24} className="text-[#FFFFFF] mb-[4px]" />
              <span className="text-[10px] text-[#FFFFFF] font-medium">Ubah Logo</span>
            </div>
            <input id="logo-upload" type="file" accept="image/jpeg, image/png" className="hidden" onChange={handleLogoUpload} />
          </label>
          <h3 className="text-[16px] font-bold text-[#222222] mt-[16px]">{formData.namaUsaha || "Nama Toko Belum Diisi"}</h3>
          <p className="text-[12px] text-[#555555] mt-[4px]">Format gambar: JPEG, PNG. Maks 2MB.</p>
          <label htmlFor="logo-upload" className="mt-[16px] w-full flex items-center justify-center h-[32px] px-[12px] rounded-[2px] border border-[#D9D9D9] text-[14px] text-[#555555] bg-[#FFFFFF] hover:bg-[#F5F5F5] hover:text-[#EE4D2D] hover:border-[#EE4D2D] transition-colors cursor-pointer">
            Pilih Gambar Baru
          </label>
        </div>

        {/* KOLOM KANAN: FORMULIR */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] p-[24px]">
          <form onSubmit={handleSave} className="space-y-[20px]">
            <h3 className="text-[16px] font-semibold text-[#222222] border-b border-[#F5F5F5] pb-[12px] mb-[16px]">Informasi Dasar</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
              <div>
                <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><Store size={14} className="text-[#999999]" /> Nama Usaha / Toko</label>
                <input type="text" name="namaUsaha" required value={formData.namaUsaha} onChange={handleChange} className="block w-full h-[40px] px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D]" />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><User size={14} className="text-[#999999]" /> Nama Pemilik</label>
                <input type="text" name="namaPemilik" required value={formData.namaPemilik} onChange={handleChange} className="block w-full h-[40px] px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D]" />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><Tag size={14} className="text-[#999999]" /> Kategori Produk</label>
                <select name="kategori" value={formData.kategori} onChange={handleChange} className="block w-full h-[40px] px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D]">
                  <option value="Kuliner & Makanan">Kuliner & Makanan</option>
                  <option value="Minuman Kemasan">Minuman Kemasan</option>
                  <option value="Retail & Produk Umum">Retail & Produk Umum</option>
                  <option value="Pakaian & Fashion">Pakaian & Fashion</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><Mail size={14} className="text-[#999999]" /> Email Kontak</label>
                <input 
                  type="email" 
                  name="email" 
                  value={formData.email} 
                  onChange={handleChange} 
                  placeholder="Contoh: kontak@toko.com"
                  className="block w-full h-[40px] px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D]" 
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><Phone size={14} className="text-[#999999]" /> Nomor WhatsApp</label>
                <input type="tel" name="telepon" required value={formData.telepon} onChange={handleChange} className="block w-full h-[40px] px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D]" />
              </div>
            </div>
            <div className="pt-[8px]">
              <label className="block text-[12px] font-medium text-[#222222] mb-[4px] flex items-center gap-[4px]"><MapPin size={14} className="text-[#999999]" /> Alamat Usaha</label>
              <textarea name="alamat" rows={2} required value={formData.alamat} onChange={handleChange} className="block w-full px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D] resize-none" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#222222] mb-[4px]">Deskripsi Singkat Produk/Usaha</label>
              <textarea name="deskripsi" rows={3} required value={formData.deskripsi} onChange={handleChange} className="block w-full px-[12px] py-[8px] text-[14px] font-normal text-[#000000] border border-[#D9D9D9] rounded-[2px] focus:outline-none focus:border-[#EE4D2D] resize-none" />
            </div>
            <div className="pt-[16px] border-t border-[#F5F5F5] flex justify-end">
              <button type="submit" disabled={isSaving} className={`flex justify-center items-center h-[40px] rounded-[2px] px-[24px] text-[14px] font-medium transition-all min-w-[140px] ${isSaving ? "bg-[#CCCCCC] text-[#666666] cursor-not-allowed" : "bg-[#EE4D2D] text-[#FFFFFF] hover:bg-[#D0011B]"}`}>
                {isSaving ? "Menyimpan..." : <><Save size={16} className="mr-[8px]" /> Simpan Perubahan</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}