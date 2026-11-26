'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Package, Plus, Trash2, Box, Tag, Upload, ImageIcon } from 'lucide-react';
import Swal from 'sweetalert2';

// Struktur Data Produk disesuaikan dengan database FastAPI
interface Product {
  id: number;
  name: string;
  image_url: string;
  created_at: string;
}

export default function ProdukPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  // 1. Tarik data dari FastAPI saat halaman dimuat
  const fetchProducts = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      const response = await fetch(`${apiUrl}/products/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Gagal mengambil data produk:', error);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Fungsi untuk menangani pilihan gambar
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  // 2. Fungsi untuk menambah produk baru ke FastAPI & MinIO
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !file) {
      Swal.fire({
        title: 'Oops!',
        text: 'Nama produk dan foto kemasan wajib diisi.',
        icon: 'warning',
        confirmButtonColor: '#EE4D2D'
      });
      return;
    }

    setIsLoading(true);
    const token = localStorage.getItem('token');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('file', file);

      const response = await fetch(`${apiUrl}/products/`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      if (response.ok) {
        // Refresh daftar produk dari server
        await fetchProducts();
        
        // Kosongkan form
        setName('');
        setFile(null);
        setPreview(null);

        Swal.fire({
          title: 'Berhasil!',
          text: 'Produk baru dan foto telah disimpan ke server.',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
          confirmButtonColor: '#26AA99'
        });
      } else {
        const data = await response.json();
        throw new Error(data.detail || 'Gagal menyimpan');
      }
    } catch (error: any) {
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Gagal terhubung ke server.',
        icon: 'error',
        confirmButtonColor: '#EE4D2D'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Fungsi untuk menghapus produk dari Database
  const handleDeleteProduct = (id: number) => {
    Swal.fire({
      title: 'Hapus Produk?',
      text: "Produk yang dihapus tidak akan muncul lagi di form ulasan pelanggan dan menu QC.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#EE4D2D',
      cancelButtonColor: '#999999',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then(async (result) => {
      if (result.isConfirmed) {
        const token = localStorage.getItem('token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
        
        try {
          const response = await fetch(`${apiUrl}/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (response.ok) {
            // Update UI langsung tanpa memuat ulang (Optimistic UI Update)
            setProducts(products.filter(product => product.id !== id));
            
            Swal.fire({ 
              title: 'Terhapus!', 
              text: 'Produk berhasil dihapus dari database.', 
              icon: 'success', 
              confirmButtonColor: '#26AA99', 
              timer: 1500, 
              showConfirmButton: false 
            });
          }
        } catch (error) {
          Swal.fire('Error!', 'Gagal menghapus produk.', 'error');
        }
      }
    });
  };

  // Format tanggal agar cantik (seperti desain aslimu)
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
  };

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">
      
      {/* Header Halaman */}
      <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
        <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000] flex items-center gap-[8px]">
          <Package className="text-[#EE4D2D]" />
          Katalog Produk
        </h2>
        <p className="text-[14px] text-[#555555] mt-[4px]">
          Kelola daftar produk UMKM Anda di sini. Produk yang didaftarkan akan otomatis muncul di form ulasan pelanggan dan pilihan form QC.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[24px]">
        
        {/* KOLOM KIRI: Form Tambah Produk */}
        <div className="lg:col-span-1 space-y-[16px]">
          <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
            <h3 className="text-[16px] font-semibold text-[#222222] mb-[16px] flex items-center gap-[8px]">
              <Plus size={18} className="text-[#EE4D2D]" />
              Tambah Produk Baru
            </h3>
            
            <form onSubmit={handleAddProduct} className="space-y-[16px]">
              {/* Input Nama Produk */}
              <div className="space-y-[8px]">
                <label htmlFor="productName" className="block text-[14px] font-medium text-[#222222]">
                  Nama Produk <span className="text-[#EE4D2D]">*</span>
                </label>
                <input
                  id="productName"
                  type="text"
                  placeholder="Cth: Keripik Singkong Balado"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isLoading}
                  className="w-full px-[16px] py-[12px] border border-[#D9D9D9] rounded-[4px] text-[14px] text-[#222222] bg-white placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-1 focus:ring-[#EE4D2D] transition-colors"
                  required
                />
              </div>

              {/* Area Upload Foto Baru */}
              <div className="space-y-[8px]">
                <label className="block text-[14px] font-medium text-[#222222]">
                  Foto Kemasan <span className="text-[#EE4D2D]">*</span>
                </label>
                <div className="relative border-2 border-dashed border-[#D9D9D9] rounded-[4px] bg-[#FAFAFA] hover:bg-[#F5F5F5] transition-colors group p-[16px] flex flex-col items-center justify-center text-center">
                  <input
                    type="file"
                    accept="image/*"
                    required
                    disabled={isLoading}
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  {preview ? (
                    <div className="relative w-full h-[120px] rounded-[4px] overflow-hidden border border-[#EEEEEE]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={preview} alt="Pratinjau" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-[12px] font-medium flex items-center gap-[4px]"><Upload size={14} /> Ganti Foto</p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-[12px]">
                      <div className="w-[40px] h-[40px] bg-[#FEF5F3] text-[#EE4D2D] rounded-full flex items-center justify-center mx-auto mb-[8px]">
                        <ImageIcon size={20} />
                      </div>
                      <p className="text-[13px] font-medium text-[#222222]">Pilih Foto Produk</p>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !name.trim() || !file}
                className={`flex w-full justify-center items-center min-h-[44px] rounded-[2px] px-[16px] text-[14px] font-medium transition-all ${
                  (name.trim() && file && !isLoading)
                    ? "bg-[#EE4D2D] text-[#FFFFFF] hover:bg-[#D0011B] shadow-[rgba(0,0,0,0.12)_0px_2px_8px]" 
                    : "bg-[#F5F5F5] text-[#999999] cursor-not-allowed border border-[#D9D9D9]"
                }`}
              >
                {isLoading ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </form>
          </div>
        </div>

        {/* KOLOM KANAN: Daftar Produk Terdaftar */}
        <div className="lg:col-span-2">
          <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
            <div className="p-[20px] border-b border-[#F5F5F5]">
              <h3 className="text-[16px] font-semibold text-[#222222] flex items-center gap-[8px]">
                <Box size={18} className="text-[#555555]" />
                Daftar Produk Terdaftar ({products.length})
              </h3>
            </div>
            
            <div className="divide-y divide-[#F5F5F5]">
              {isFetching ? (
                 <div className="p-[40px] text-center text-[#999999] text-[14px]">
                   Memuat data dari database...
                 </div>
              ) : products.length > 0 ? (
                products.map((product) => (
                  <div key={product.id} className="p-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] hover:bg-[#F8F8F8] transition-colors">
                    
                    <div className="flex items-center gap-[12px]">
                      {/* Menampilkan gambar thumbnail dari MinIO */}
                      <div className="w-[56px] h-[56px] rounded-[4px] bg-[#F5F5F5] border border-[#EEEEEE] overflow-hidden shrink-0">
                         {/* eslint-disable-next-line @next/next/no-img-element */}
                         <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                      
                      <div>
                        <h4 className="text-[15px] font-semibold text-[#222222]">{product.name}</h4>
                        <p className="text-[13px] text-[#999999] mt-[2px]">Ditambahkan: {formatDate(product.created_at)}</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => handleDeleteProduct(product.id)}
                      className="inline-flex items-center justify-center gap-[8px] min-h-[40px] px-[16px] text-[13px] font-medium text-[#EE4D2D] hover:bg-[#FEF5F3] border border-[#FECACA] rounded-[2px] transition-colors shrink-0"
                    >
                      <Trash2 size={16} />
                      Hapus
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-[40px] flex flex-col items-center justify-center text-center">
                   <Box size={40} className="text-[#CCCCCC] mb-[12px]" />
                   <p className="text-[14px] text-[#555555] font-medium">Belum ada produk yang didaftarkan.</p>
                   <p className="text-[12px] text-[#999999] mt-[4px]">Silakan tambah produk baru beserta fotonya melalui form di samping.</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}