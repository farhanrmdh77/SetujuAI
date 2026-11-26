'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, ScanSearch, MessageSquare, Bell, Store, Package, LogOut } from 'lucide-react';
import Swal from 'sweetalert2'; // <-- Import SweetAlert2

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const coreNavItems = [
    { name: 'Dasbor', href: '/dashboard', icon: Home },
    { name: 'QC', href: '/qc', icon: ScanSearch },
    { name: 'Sentimen', href: '/sentimen', icon: MessageSquare },
    { name: 'Produk', href: '/produk', icon: Package }, 
  ];

  const actionNavItems = [
    { name: 'Notifikasi', href: '/notifikasi', icon: Bell },
    { name: 'Profil', href: '/profil', icon: Store },
  ];

  const handleLogout = () => {
    // === SWEETALERT KONFIRMASI LOGOUT ===
    Swal.fire({
      title: 'Keluar Akun?',
      text: "Apakah Anda yakin ingin keluar dari SetujuAI?",
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#EE4D2D',
      cancelButtonColor: '#999999',
      confirmButtonText: 'Ya, Keluar',
      cancelButtonText: 'Batal',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        router.push('/login'); 
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans">
      <header className="md:hidden fixed top-0 left-0 right-0 h-[60px] bg-[#FFFFFF] border-b border-[#E6F0F9] z-50 px-[16px] flex items-center justify-between shadow-sm">
        <h1 className="text-[18px] font-bold text-[#EE4D2D]">SetujuAI</h1>
        <div className="flex items-center gap-[12px]">
          {actionNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.name} href={item.href} className={`relative flex items-center justify-center w-[40px] h-[40px] rounded-full transition-colors ${isActive ? 'bg-[#FEF5F3] text-[#EE4D2D]' : 'text-[#555555] bg-[#F8F8F8]'}`}>
                <Icon size={20} />
                {item.name === 'Notifikasi' && <span className="absolute top-[8px] right-[10px] w-[8px] h-[8px] bg-[#EE4D2D] rounded-full border border-[#FFFFFF]"></span>}
              </Link>
            );
          })}
          <button onClick={handleLogout} title="Keluar Akun" className="flex items-center justify-center w-[40px] h-[40px] rounded-full text-[#EE4D2D] bg-[#FEF5F3] hover:bg-[#FDD8D3] transition-colors">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 w-[240px] bg-[#FFFFFF] border-r border-[#E6F0F9] z-50 shadow-[rgba(0,0,0,0.06)_0px_2px_4px]">
        <div className="flex items-center justify-center h-[84px] border-b border-[#F5F5F5] shrink-0">
          <h1 className="text-[20px] font-bold text-[#EE4D2D]">SetujuAI</h1>
        </div>
        <nav className="flex-1 px-[16px] py-[24px] space-y-[8px] overflow-y-auto">
          <div className="text-[12px] font-bold text-[#999999] px-[16px] mb-[8px] uppercase">Menu Utama</div>
          {coreNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.name} href={item.href} className={`flex items-center gap-[12px] px-[16px] py-[12px] rounded-[4px] transition-colors min-h-[48px] ${isActive ? 'bg-[#FEF5F3] text-[#EE4D2D] font-medium' : 'text-[#555555] hover:bg-[#F5F5F5] hover:text-[#EE4D2D]'}`}>
                <Icon size={20} className={isActive ? 'text-[#EE4D2D]' : 'text-[#555555]'} />
                <span className="text-[14px]">{item.name}</span>
              </Link>
            );
          })}
          <div className="text-[12px] font-bold text-[#999999] px-[16px] mt-[24px] mb-[8px] uppercase">Pengaturan</div>
          {actionNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.name} href={item.href} className={`flex items-center gap-[12px] px-[16px] py-[12px] rounded-[4px] transition-colors min-h-[48px] ${isActive ? 'bg-[#FEF5F3] text-[#EE4D2D] font-medium' : 'text-[#555555] hover:bg-[#F5F5F5] hover:text-[#EE4D2D]'}`}>
                <Icon size={20} className={isActive ? 'text-[#EE4D2D]' : 'text-[#555555]'} />
                <span className="text-[14px]">{item.name}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-[16px] border-t border-[#F5F5F5] shrink-0">
          <button onClick={handleLogout} className="flex items-center justify-center md:justify-start gap-[12px] w-full px-[16px] py-[12px] rounded-[4px] text-[#EE4D2D] font-medium hover:bg-[#FEF5F3] transition-colors min-h-[48px]">
            <LogOut size={20} />
            <span className="text-[14px]">Keluar Akun</span>
          </button>
        </div>
      </aside>

      <main className="md:ml-[240px] pt-[76px] md:pt-0 pb-[96px] md:pb-0 min-h-screen">
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[76px] bg-[#FFFFFF] border-t border-[#E6F0F9] z-50 shadow-[rgba(0,0,0,0.06)_0px_-2px_4px] grid grid-cols-4 px-[4px] pb-[env(safe-area-inset-bottom)]">
        {coreNavItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link key={item.name} href={item.href} className={`flex flex-col items-center justify-center w-full h-full space-y-[4px] ${isActive ? 'text-[#EE4D2D]' : 'text-[#999999]'}`}>
              <Icon size={24} />
              <span className={`text-[14px] tracking-tight whitespace-nowrap ${isActive ? 'font-medium' : 'font-normal'}`}>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}