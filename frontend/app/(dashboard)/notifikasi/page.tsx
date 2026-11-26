'use client';

import { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertCircle, 
  Info, 
  MessageSquare,
  Check
} from 'lucide-react';

export default function NotificationPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        // 1. Ambil daftar ID notifikasi yang sudah dibaca dari localStorage
        const readNotifIds = JSON.parse(localStorage.getItem('readNotifs') || '[]');

        // 2. Data Bawaan / Sistem
        const baseNotifs = [{
          id: 'sys-1',
          kategori: 'Sistem',
          judul: 'Selamat datang di SetujuAI!',
          pesan: 'Akun Anda berhasil dibuat. Mulai gunakan fitur AI kami untuk menganalisis produk.',
          waktu: 'Sistem',
          dibaca: readNotifIds.includes('sys-1'),
          ikon: Info,
          warnaIkon: 'text-[#066BC8]',
          bgIkon: 'bg-[#E6F0F9]'
        }];

        // 3. Tarik Peringatan QC (Dari LocalStorage)
        const qcHistory = JSON.parse(localStorage.getItem('qcHistory') || '[]');
        const qcNotifs = qcHistory
          .filter((qc: any) => qc.status === 'Tidak Lolos')
          .map((qc: any) => ({
            id: `qc-${qc.id}`,
            kategori: 'Peringatan QC',
            judul: `Cacat pada ${qc.nama}`,
            pesan: `Sistem AI mendeteksi kecacatan visual pada produk ${qc.nama}. Segera periksa detail analisisnya di halaman Riwayat QC.`,
            waktu: qc.waktu,
            dibaca: readNotifIds.includes(`qc-${qc.id}`),
            ikon: AlertCircle,
            warnaIkon: 'text-[#EE4D2D]',
            bgIkon: 'bg-[#FEF5F3]'
          }));

        // 4. Tarik Sentimen Negatif LANGSUNG DARI API BACKEND
        let sentimenNotifs: any[] = [];
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:8000/ai/sentiment/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.status === 'success') {
            sentimenNotifs = result.data
              .filter((s: any) => s.sentimen === 'Negatif')
              .map((s: any) => ({
                id: `sentimen-${s.id}`,
                kategori: 'Analisis Sentimen',
                judul: 'Ulasan Pelanggan Negatif',
                pesan: `Pelanggan ${s.nama} memberikan ulasan negatif pada produk ${s.produk}: "${s.teks}". Segera tindak lanjuti.`,
                waktu: s.waktu,
                dibaca: readNotifIds.includes(`sentimen-${s.id}`),
                ikon: MessageSquare,
                warnaIkon: 'text-[#F69113]',
                bgIkon: 'bg-[#FFF8E4]'
              }));
          }
        }

        // Gabungkan Semua Notifikasi
        const allNotifs = [...qcNotifs, ...sentimenNotifs, ...baseNotifs];
        
        // Sortir: Yang belum dibaca ada di paling atas
        allNotifs.sort((a, b) => (a.dibaca === b.dibaca) ? 0 : a.dibaca ? 1 : -1);
        
        setNotifications(allNotifs);
        
        // Update angka merah (badge) di Sidebar
        const unreadCount = allNotifs.filter(n => !n.dibaca).length;
        localStorage.setItem('unreadNotifCount', unreadCount.toString());
        window.dispatchEvent(new Event('storage'));

      } catch (error) {
        console.error("Gagal menarik data notifikasi:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  // Fungsi untuk menandai 1 notif sebagai 'Sudah Dibaca'
  const markAsRead = (id: string) => {
    // Simpan ke daftar sudah dibaca
    const readNotifIds = JSON.parse(localStorage.getItem('readNotifs') || '[]');
    if (!readNotifIds.includes(id)) {
      readNotifIds.push(id);
      localStorage.setItem('readNotifs', JSON.stringify(readNotifIds));
    }

    // Update UI
    const updated = notifications.map(notif => 
      notif.id === id ? { ...notif, dibaca: true } : notif
    );
    setNotifications(updated);
    updateSidebarBadge(updated);
  };

  // Fungsi untuk menandai SEMUA notif sebagai 'Sudah Dibaca'
  const markAllAsRead = () => {
    const readNotifIds = JSON.parse(localStorage.getItem('readNotifs') || '[]');
    
    const updated = notifications.map(notif => {
      if (!readNotifIds.includes(notif.id)) readNotifIds.push(notif.id);
      return { ...notif, dibaca: true };
    });

    localStorage.setItem('readNotifs', JSON.stringify(readNotifIds));
    setNotifications(updated);
    updateSidebarBadge(updated);
  };

  // Pemicu untuk mengubah angka badge di Layout/Sidebar
  const updateSidebarBadge = (updatedNotifs: any[]) => {
    const unread = updatedNotifs.filter(n => !n.dibaca).length;
    localStorage.setItem('unreadNotifCount', unread.toString());
    window.dispatchEvent(new Event('storage'));
  };

  const unreadCount = notifications.filter(n => !n.dibaca).length;

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1024px] mx-auto space-y-[24px] font-sans">
      
      {/* Header Halaman */}
      <div className="bg-[#FFFFFF] p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex flex-col sm:flex-row sm:items-center justify-between gap-[16px]">
        <div>
          <div className="flex items-center gap-[8px]">
            <h2 className="text-[20px] md:text-[24px] font-bold text-[#000000]">
              Notifikasi Sistem
            </h2>
            {unreadCount > 0 && (
              <span className="bg-[#EE4D2D] text-[#FFFFFF] text-[12px] font-bold px-[8px] py-[2px] rounded-full shadow-sm">
                {unreadCount} Baru
              </span>
            )}
          </div>
          <p className="text-[14px] text-[#555555] mt-[4px]">
            Pembaruan terbaru mengenai analisis produk dan aktivitas akun Anda.
          </p>
        </div>

        {unreadCount > 0 && (
          <button 
            onClick={markAllAsRead}
            className="flex items-center justify-center gap-[6px] text-[14px] font-medium text-[#0000EE] hover:text-[#0046AB] bg-[#E6F0F9] px-[16px] py-[8px] rounded-[4px] hover:bg-[#D4E4F7] transition-colors self-start sm:self-auto shrink-0"
          >
            <Check size={16} />
            Tandai semua dibaca
          </button>
        )}
      </div>

      {/* DAFTAR NOTIFIKASI */}
      <div className="bg-[#FFFFFF] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] overflow-hidden">
        {isLoading ? (
           <div className="p-[60px] flex justify-center text-[#999999] text-[14px]">
             Memuat notifikasi...
           </div>
        ) : notifications.length === 0 ? (
          <div className="p-[60px] flex flex-col items-center justify-center text-center">
            <Bell size={48} className="text-[#E5E5E5] mb-[16px]" />
            <p className="text-[16px] font-medium text-[#222222]">Tidak ada notifikasi</p>
            <p className="text-[14px] text-[#999999] mt-[8px]">Semua peringatan sistem akan muncul di sini.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#F5F5F5]">
            {notifications.map((notif) => {
              const IconComponent = notif.ikon;
              return (
                <div 
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-[16px] md:p-[20px] flex gap-[16px] transition-colors cursor-pointer relative ${
                    notif.dibaca ? 'bg-[#FFFFFF] hover:bg-[#FAFAFA]' : 'bg-[#FEF5F3] hover:bg-[#FFECE8]'
                  }`}
                >
                  {/* Indikator Belum Dibaca */}
                  {!notif.dibaca && (
                    <div className="absolute top-[24px] right-[20px] w-[10px] h-[10px] bg-[#EE4D2D] rounded-full shadow-[0_0_4px_rgba(238,77,45,0.5)]"></div>
                  )}

                  {/* Ikon Notifikasi */}
                  <div className={`shrink-0 w-[48px] h-[48px] rounded-full flex items-center justify-center ${notif.bgIkon} ${notif.warnaIkon}`}>
                    <IconComponent size={24} />
                  </div>

                  {/* Konten Notifikasi */}
                  <div className="flex-1 pr-[24px]">
                    <div className="flex items-center gap-[8px] mb-[4px]">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${notif.warnaIkon}`}>
                        {notif.kategori}
                      </span>
                      <span className="text-[12px] text-[#999999]">•</span>
                      <span className="text-[12px] text-[#999999]">{notif.waktu}</span>
                    </div>
                    <h3 className={`text-[15px] mb-[4px] ${notif.dibaca ? 'font-medium text-[#222222]' : 'font-bold text-[#000000]'}`}>
                      {notif.judul}
                    </h3>
                    <p className={`text-[14px] leading-relaxed ${notif.dibaca ? 'text-[#666666]' : 'text-[#222222]'}`}>
                      {notif.pesan}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}