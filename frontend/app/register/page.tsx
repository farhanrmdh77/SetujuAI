'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      
      const response = await fetch(`${apiUrl}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password, 
          business_name: businessName 
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert('Registrasi berhasil! Silakan masuk dengan akun Anda.');
        router.push('/login');
      } else {
        const errorMessage = typeof data.detail === 'string' ? data.detail : 'Gagal mendaftar, coba lagi.';
        alert(`Gagal Mendaftar:\n${errorMessage}`);
      }
    } catch (error) {
      alert('Gagal terhubung ke server. Pastikan backend FastAPI sudah menyala.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] px-[16px] sm:px-[20px] font-sans">
      <div className="w-full max-w-[400px] bg-[#FFFFFF] p-[24px] rounded-[4px] shadow-[0px_4px_12px_rgba(0,0,0,0.12)]">
        
        <div className="text-center mb-[24px]">
          <h2 className="text-[24px] font-bold leading-[32px] text-[#000000]">
            Daftar UMKM Setuju
          </h2>
          <p className="mt-[4px] text-[14px] font-normal leading-[20px] text-[#555555]">
            Mulai pantau kualitas produk kulinermu hari ini
          </p>
        </div>

        <form className="space-y-[20px]" onSubmit={handleRegister}>
          
          {/* Input: Nama Usaha (PERBAIKAN WARNA TEKS DITAMBAHKAN DI SINI: text-[#000000]) */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Nama Usaha Kuliner
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 transition-all"
              placeholder="Contoh: Kedai Makmur"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />
          </div>

          {/* Input: Email */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Alamat Email
            </label>
            <input
              type="email"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 transition-all"
              placeholder="email@contoh.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Input: Password */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Kata Sandi
            </label>
            <input
              type="password"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 transition-all"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`flex w-full justify-center items-center min-h-[44px] rounded-[2px] text-[14px] font-medium text-[#FFFFFF] transition-all ${
              isLoading ? 'bg-[#CCCCCC]' : 'bg-[#EE4D2D] hover:bg-[#D0011B]'
            }`}
          >
            {isLoading ? 'Memproses...' : 'Daftar Sekarang'}
          </button>
        </form>

        <div className="mt-[24px] text-center text-[14px] font-normal text-[#555555]">
          <span>Sudah punya akun? </span>
          <Link href="/login" className="text-[#0000EE] font-medium hover:underline p-[4px]">
            Masuk di sini
          </Link>
        </div>
        
      </div>
    </div>
  );
}