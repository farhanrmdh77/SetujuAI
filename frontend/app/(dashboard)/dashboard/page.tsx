'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Package,
  CheckCircle2,
  XCircle,
  Smile,
  Frown,
  Meh,
  Plus
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function DashboardPage() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  const [greeting, setGreeting] = useState('');
  const [ownerName, setOwnerName] = useState('Memuat data...');
  const [currentDate, setCurrentDate] = useState('');

  // STATE UNTUK DATA DINAMIS
  const [qcStats, setQcStats] = useState({ total: 0, lolos: 0, tidakLolos: 0 });
  const [sentimentStats, setSentimentStats] = useState({ pos: 0, net: 0, neg: 0 });
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    setIsMounted(true);

    // 1. ATUR WAKTU & TANGGAL
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) setGreeting('Selamat Pagi');
    else if (hour >= 11 && hour < 15) setGreeting('Selamat Siang');
    else if (hour >= 15 && hour < 18) setGreeting('Selamat Sore');
    else setGreeting('Selamat Malam');

    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString('id-ID', options));

    // 2. TARIK DATA USER (PEMILIK TOKO)
    const fetchUserData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
        const response = await fetch(`${apiUrl}/auth/me`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          const data = await response.json();
          const displayName = data.business_name || data.email.split('@')[0];
          setOwnerName(displayName);
        } else {
          localStorage.removeItem('token');
          router.push('/login');
        }
      } catch (error) {
        setOwnerName('Pengguna SetujuAI');
      }
    };
    fetchUserData();

    // 3. OLAH DATA QUALITY CONTROL (Dari Riwayat LocalStorage)
    const qcHistory = JSON.parse(localStorage.getItem('qcHistory') || '[]');
    setQcStats({
      total: qcHistory.length,
      lolos: qcHistory.filter((item: any) => item.status === 'Lolos').length,
      tidakLolos: qcHistory.filter((item: any) => item.status !== 'Lolos').length
    });

    // 4. SIAPKAN DATA GRAFIK MINGGUAN (7 Hari Terakhir)
    const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const tempChart = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = hariIndo[d.getDay()];

      const dayNum = d.getDate();
      const monthShort = d.toLocaleDateString('id-ID', { month: 'short' });
      const year = d.getFullYear();
      const searchStr = `${dayNum} ${monthShort} ${year}`; // Format pencarian "15 Agu 2026"

      const todayQc = qcHistory.filter((q: any) => q.waktu && q.waktu.includes(searchStr));

      tempChart.push({
        hari: dayName,
        lolos: todayQc.filter((q: any) => q.status === 'Lolos').length,
        tidak_lolos: todayQc.filter((q: any) => q.status !== 'Lolos').length
      });
    }
    setChartData(tempChart);

    // 5. TARIK DATA SENTIMEN DARI API BACKEND
    const fetchSentimen = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:8000/ai/sentiment/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();

        if (result.status === 'success') {
          const data = result.data;
          const total = data.length;

          if (total > 0) {
            const pos = data.filter((r: any) => r.sentimen === 'Positif').length;
            const net = data.filter((r: any) => r.sentimen === 'Netral').length;
            const neg = data.filter((r: any) => r.sentimen === 'Negatif').length;

            // Konversi ke persentase
            setSentimentStats({
              pos: Math.round((pos / total) * 100),
              net: Math.round((net / total) * 100),
              neg: Math.round((neg / total) * 100),
            });
          }
        }
      } catch (e) {
        console.error("Gagal memuat data sentimen", e);
      }
    };
    fetchSentimen();

  }, [router]);

  return (
    <div className="p-[16px] md:p-[24px] max-w-[1440px] mx-auto space-y-[24px] font-sans">

      {/* HEADER DASHBOARD */}
      <div className="bg-[#FFFFFF] p-[20px] md:p-[24px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex flex-col md:flex-row justify-between md:items-center gap-[16px] relative overflow-hidden">

        <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-[#FEF5F3] rounded-full translate-x-1/3 -translate-y-1/3 opacity-50 pointer-events-none"></div>

        <div className="relative z-10">
          <h2 className="text-[22px] md:text-[28px] font-bold text-[#000000] leading-tight">
            <span className="block md:inline">{greeting},</span>
            <span className="hidden md:inline"> </span>
            <span className="block md:inline">{ownerName}! 👋</span>
          </h2>
          <p className="text-[14px] text-[#555555] mt-[6px]">
            Selamat datang di dasbor SetujuAI. Berikut adalah ringkasan performa kualitas produkmu.
          </p>
        </div>

        {/* Kontainer Tanggal dan Tombol Tambah Produk */}
        <div className="self-start md:self-auto relative z-10 flex flex-col sm:flex-row gap-[12px] w-full sm:w-auto">
          <div className="text-[13px] md:text-[14px] font-medium text-[#EE4D2D] bg-[#FEF5F3] px-[16px] py-[10px] rounded-[4px] border border-[#FECACA] flex items-center justify-center shrink-0">
            {currentDate || 'Memuat tanggal...'}
          </div>

          <Link
            href="/produk"
            className="flex items-center justify-center gap-[6px] text-[13px] md:text-[14px] font-medium text-[#FFFFFF] bg-[#EE4D2D] hover:bg-[#D0011B] px-[16px] py-[10px] rounded-[4px] transition-colors shadow-sm shrink-0 whitespace-nowrap"
          >
            <Package size={18} />
            Kelola Produk
          </Link>
        </div>

      </div>

      {/* SECTION 1: KARTU RINGKASAN QUALITY CONTROL */}
      <div>
        <h3 className="text-[16px] font-semibold text-[#222222] mb-[12px]">
          Quality Control (Keseluruhan)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#E6F0F9] text-[#066BC8] rounded-full">
              <Package size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Total Diperiksa</p>
              <p className="text-[24px] font-bold text-[#000000]">{qcStats.total}</p>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#E9F6F4] text-[#26AA99] rounded-full">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Lolos Standar</p>
              <p className="text-[24px] font-bold text-[#000000]">{qcStats.lolos}</p>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#FEF5F3] text-[#EE4D2D] rounded-full">
              <XCircle size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Tidak Lolos</p>
              <p className="text-[24px] font-bold text-[#000000]">{qcStats.tidakLolos}</p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: KARTU RINGKASAN SENTIMEN */}
      <div>
        <h3 className="text-[16px] font-semibold text-[#222222] mb-[12px]">
          Analisis Sentimen (Keseluruhan)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#E9F6F4] text-[#26AA99] rounded-full">
              <Smile size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Respon Positif</p>
              <p className="text-[24px] font-bold text-[#000000]">{sentimentStats.pos}%</p>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#F5F5F5] text-[#555555] rounded-full">
              <Meh size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Respon Netral</p>
              <p className="text-[24px] font-bold text-[#000000]">{sentimentStats.net}%</p>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-[16px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] flex items-center gap-[16px] hover:shadow-[rgba(0,0,0,0.1)_0px_4px_8px] transition-shadow">
            <div className="p-[12px] bg-[#FEF5F3] text-[#EE4D2D] rounded-full">
              <Frown size={24} />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#555555]">Respon Negatif</p>
              <p className="text-[24px] font-bold text-[#000000]">{sentimentStats.neg}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: GRAFIK TREN RECHARTS */}
      <div>
        <h3 className="text-[16px] font-semibold text-[#222222] mb-[12px]">
          Tren Quality Control Mingguan
        </h3>
        <div className="bg-[#FFFFFF] p-[16px] md:p-[20px] rounded-[4px] border border-[#F5F5F5] shadow-[rgba(0,0,0,0.06)_0px_2px_4px] h-[350px]">
          {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              {/* PERBAIKAN 1: Margin left diubah menjadi 0 (sebelumnya -10) */}
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F5F5" />
                <XAxis
                  dataKey="hari"
                  tick={{ fontSize: 11, fill: '#555555' }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                />
                {/* PERBAIKAN 2: Tambahkan allowDecimals={false} dan lebarkan width */}
                <YAxis
                  width={40}
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#555555' }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={5}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '4px', border: 'none', boxShadow: 'rgba(0,0,0,0.12) 0px 4px 12px' }}
                  labelStyle={{ fontWeight: 'bold', color: '#222222', marginBottom: '4px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', marginTop: '10px' }} />
                <Line
                  type="monotone"
                  name="Lolos"
                  dataKey="lolos"
                  stroke="#26AA99"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  name="Tidak Lolos"
                  dataKey="tidak_lolos"
                  stroke="#EE4D2D"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (

            <div className="w-full h-full flex items-center justify-center text-[#999999] text-[14px]">
              Memuat Grafik...
            </div>
          )}
        </div>
      </div>

    </div>
  );
}