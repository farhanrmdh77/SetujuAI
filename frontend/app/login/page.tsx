'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      
      // 1. UBAH FORMAT JSON MENJADI URL ENCODED (FORM DATA)
      const formData = new URLSearchParams();
      // Standar OAuth2 FastAPI menggunakan key 'username', jadi kita mapping email ke username
      formData.append('username', email); 
      formData.append('password', password);

      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          // 2. UBAH HEADER CONTENT-TYPE
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.access_token);
        router.push('/dashboard');
      } else {
        // 3. PENANGANAN ERROR FASTAPI YANG LEBIH PINTAR
        let errorMessage = 'Login gagal. Periksa kembali kredensial Anda.';
        
        if (typeof data.detail === 'string') {
          // Jika backend mengirimkan string (misal: "Incorrect username or password")
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail)) {
          // Jika backend mengirimkan Error 422 (Validation Error)
          errorMessage = data.detail.map((err: any) => `${err.loc[err.loc.length - 1]}: ${err.msg}`).join('\n');
        } else if (data.detail) {
          // Fallback jika bentuk object lain
          errorMessage = JSON.stringify(data.detail);
        }

        alert(`Gagal Masuk:\n${errorMessage}`);
      }
    } catch (error) {
      console.error("Login error:", error);
      alert('Gagal terhubung ke server. Pastikan backend FastAPI sudah berjalan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Background Light Gray
    <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] px-[16px] sm:px-[20px] font-sans">
      
      {/* Card Elevated */}
      <div className="w-full max-w-[400px] bg-[#FFFFFF] p-[24px] rounded-[4px] shadow-[0px_4px_12px_rgba(0,0,0,0.12)]">
        
        {/* Header / Titles */}
        <div className="text-center mb-[24px]">
          <h2 className="text-[24px] font-bold leading-[32px] text-[#000000]">
            Masuk ke Akun
          </h2>
          <p className="mt-[4px] text-[14px] font-normal leading-[20px] text-[#555555]">
            Selamat datang kembali di SetujuAI
          </p>
        </div>

        {/* Form Group */}
        <form className="space-y-[20px]" onSubmit={handleLogin}>
          
          {/* Input: Email */}
          <div>
            <label className="block text-[14px] font-medium text-[#222222] mb-[6px]">
              Alamat Email
            </label>
            <input
              type="email"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] font-normal text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] placeholder:italic focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 disabled:bg-[#F5F5F5] transition-all"
              placeholder="email@contoh.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Input: Password */}
          <div>
            <div className="flex justify-between items-center mb-[6px]">
              <label className="block text-[14px] font-medium text-[#222222]">
                Kata Sandi
              </label>
              {/* Lupa Password Link */}
              <Link 
                href="/forgot-password" 
                className="text-[14px] text-[#0000EE] hover:text-[#0046AB] hover:underline transition-colors"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <input
              type="password"
              required
              disabled={isLoading}
              className="block w-full h-[44px] px-[12px] text-[14px] font-normal text-[#000000] bg-[#FFFFFF] border border-[#D9D9D9] rounded-[2px] placeholder:text-[#999999] placeholder:italic focus:outline-none focus:border-[#EE4D2D] focus:ring-[3px] focus:ring-[#EE4D2D]/20 disabled:bg-[#F5F5F5] transition-all"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {/* Submit Button (Primary) */}
          <div className="pt-[8px]">
            <button
              type="submit"
              disabled={isLoading}
              className={`flex w-full justify-center items-center min-h-[44px] rounded-[2px] px-[16px] text-[14px] font-medium leading-[20px] text-[#FFFFFF] border-none transition-all ${
                isLoading 
                  ? 'bg-[#CCCCCC] cursor-not-allowed' 
                  : 'bg-[#EE4D2D] hover:bg-[#D0011B] hover:shadow-[0px_2px_8px_rgba(0,0,0,0.12)] active:bg-[#C70914] active:scale-[0.98] focus:outline-none focus:ring-[3px] focus:ring-[#EE4D2D]/20'
              }`}
            >
              {isLoading ? (
                <span className="flex items-center gap-[8px]">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Memproses...
                </span>
              ) : (
                'Masuk'
              )}
            </button>
          </div>
        </form>

        {/* Footer / Secondary Link */}
        <div className="mt-[24px] text-center text-[14px] font-normal text-[#555555]">
          <span>Belum punya akun? </span>
          <Link 
            href="/register" 
            className="text-[#0000EE] font-medium hover:text-[#0046AB] hover:underline transition-colors p-[4px]"
          >
            Daftar di sini
          </Link>
        </div>
        
      </div>
    </div>
  );
}