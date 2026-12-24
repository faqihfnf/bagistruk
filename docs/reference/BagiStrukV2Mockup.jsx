import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt,
  Monitor,
  Smartphone,
  Plus,
  Search,
  Copy,
  Trash2,
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  QrCode,
  Building2,
  Users,
  Settings,
  CreditCard,
  LogOut,
  X,
  CheckCircle2,
  ExternalLink,
  Mail,
  ShieldCheck,
  Sparkles,
  FileText,
  SlidersHorizontal
} from 'lucide-react';

// ============================================================================
// UTILITIES & INITIAL DATA
// ============================================================================

const formatRp = (amount) => {
  const isNeg = amount < 0;
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNeg ? '-' : ''}Rp${formatted}`;
};

const INITIAL_BILLS = [
  {
    id: 'b1',
    slug: 'makan-tim-9x2k',
    title: 'Makan Siang Tim Ops',
    merchant: 'Ayam Bakar Mas Mono (GoFood)',
    date: '25 Des 2026',
    source: 'GoFood',
    totalAmount: 228500,
    unpaidAmount: 168500,
    paidCount: 1,
    totalCount: 4,
    status: 'PENDING',
  },
  {
    id: 'b2',
    slug: 'ngopi-sore-4m1p',
    title: 'Ngopi Sore Kantor',
    merchant: 'Kopi Kenangan — Menara Kuningan',
    date: '23 Des 2026',
    source: 'GrabFood',
    totalAmount: 154000,
    unpaidAmount: 77000,
    paidCount: 2,
    totalCount: 4,
    status: 'PENDING',
  },
  {
    id: 'b3',
    slug: 'bukber-alumni-8k2q',
    title: 'Makan Malam Alumni',
    merchant: 'Warung Tekko — Tebet',
    date: '19 Des 2026',
    source: 'Restoran',
    totalAmount: 642000,
    unpaidAmount: 0,
    paidCount: 6,
    totalCount: 6,
    status: 'PAID',
  },
  {
    id: 'b4',
    slug: 'martabak-lembur-3p9z',
    title: 'Martabak Lembur',
    merchant: 'Martabak Pecenongan 78',
    date: '14 Des 2026',
    source: 'ShopeeFood',
    totalAmount: 118000,
    unpaidAmount: 0,
    paidCount: 3,
    totalCount: 3,
    status: 'PAID',
  },
];

const INITIAL_PAYMENTS = [
  {
    id: 'pm1',
    type: 'BANK',
    provider: 'BCA',
    accountNumber: '5410982311',
    accountName: 'Faqih Nur Fahmi',
    isDefault: true,
    note: null,
  },
  {
    id: 'pm2',
    type: 'EWALLET',
    provider: 'GoPay',
    accountNumber: '0899-4120-135',
    accountName: 'Faqih Nur Fahmi',
    isDefault: false,
    note: null,
  },
  {
    id: 'pm3',
    type: 'QRIS',
    provider: 'QRIS Pribadi',
    accountNumber: 'NMID: ID1024319800412',
    accountName: 'Faqih Nur Fahmi',
    isDefault: false,
    note: 'Tersimpan — siap auto-nominal',
  },
];

const INITIAL_GROUPS = [
  {
    id: 'g1',
    name: 'Tim Operasional',
    members: ['Faqih', 'Rina', 'Dimas', 'Budi', 'Andi'],
  },
  {
    id: 'g2',
    name: 'Tongkrongan Futsal',
    members: ['Reza', 'Bagas', 'Fajar', 'Ilham'],
  },
];

const FAQ_ITEMS = [
  {
    q: 'Apakah teman yang ditagih harus daftar akun atau instal aplikasi?',
    a: 'Tidak perlu. Teman cukup buka link publik dari grup WhatsApp lewat browser HP, pilih namanya, lihat rincian menu, lalu langsung transfer.',
  },
  {
    q: 'Apakah uang patungan lewat server atau rekening BagiStruk?',
    a: 'Tidak. Teman mentransfer langsung ke nomor rekening atau QRIS pribadi kamu. Tidak ada potongan biaya admin dan tidak ada jeda pencairan dana.',
  },
  {
    q: 'Bisa baca long screenshot dari GoFood, GrabFood, atau ShopeeFood?',
    a: 'Bisa. Gambar dikompres lebarnya saja di browser agar teks kecil tetap tajam, lalu Vision AI memisahkan harga coret promo, ongkir, biaya layanan, dan voucher.',
  },
  {
    q: 'Berapa batas pemakaian gratisnya?',
    a: 'Setiap akun mendapat 20 kali scan AI gratis per bulan, tanpa batas jumlah teman per struk. Input manual tetap gratis tanpa batas.',
  },
];

const CHIP_COLORS = ['#FDE047', '#86EFAC', '#93C5FD', '#FDA4AF', '#F4EFE2'];

// Inline Google Logo SVG
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

// ============================================================================
// MAIN APP
// ============================================================================

export default function App() {
  // Preview Shell Controls
  const [activeScreen, setActiveScreen] = useState('landing'); // landing | login | dashboard | payments | contacts | settings
  const [viewport, setViewport] = useState('desktop'); // desktop | mobile
  const [toast, setToast] = useState(null);

  // Landing State
  const [openFaq, setOpenFaq] = useState(0);

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  // Dashboard State
  const [bills, setBills] = useState(INITIAL_BILLS);
  const [billFilter, setBillFilter] = useState('ALL'); // ALL | PENDING | PAID
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteBillId, setConfirmDeleteBillId] = useState(null);

  // Payments State
  const [payments, setPayments] = useState(INITIAL_PAYMENTS);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [newPayType, setNewPayType] = useState('BANK');
  const [newPayProvider, setNewPayProvider] = useState('');
  const [newPayNumber, setNewPayNumber] = useState('');
  const [newPayName, setNewPayName] = useState('Faqih Nur Fahmi');

  // Contacts / Groups State
  const [groups, setGroups] = useState(INITIAL_GROUPS);
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState('');
  const [memberInputByGroup, setMemberInputByGroup] = useState({});

  // Settings State
  const [defaultWaTone, setDefaultWaTone] = useState('santai');

  const isMobile = viewport === 'mobile';

  const triggerToast = (message) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const copyText = (text, label) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    triggerToast(`${label} disalin`);
  };

  // Dashboard Derived Metrics
  const dashboardStats = useMemo(() => {
    const activeBills = bills.filter((b) => b.status === 'PENDING');
    const paidBills = bills.filter((b) => b.status === 'PAID');
    const totalUnpaid = activeBills.reduce((acc, b) => acc + b.unpaidAmount, 0);
    const unpaidPeople = activeBills.reduce((acc, b) => acc + (b.totalCount - b.paidCount), 0);
    return {
      totalUnpaid,
      unpaidPeople,
      activeCount: activeBills.length,
      paidCount: paidBills.length + 5, // realistic historical count
    };
  }, [bills]);

  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const matchesFilter = billFilter === 'ALL' || b.status === billFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.merchant.toLowerCase().includes(q) ||
        b.source.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [bills, billFilter, searchQuery]);

  // Handlers: Payments
  const handleSetDefaultPayment = (id) => {
    setPayments((prev) => prev.map((p) => ({ ...p, isDefault: p.id === id })));
    triggerToast('Rekening utama diperbarui');
  };

  const handleDeletePayment = (id) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
    triggerToast('Metode pembayaran dihapus');
  };

  const handleAddPayment = (e) => {
    e.preventDefault();
    if (!newPayProvider.trim() || !newPayNumber.trim()) return;
    const item = {
      id: `pm-${Date.now()}`,
      type: newPayType,
      provider: newPayProvider.trim(),
      accountNumber: newPayNumber.trim(),
      accountName: newPayName.trim() || 'Faqih Nur Fahmi',
      isDefault: payments.length === 0,
      note: newPayType === 'QRIS' ? 'Tersimpan — siap auto-nominal' : null,
    };
    setPayments((prev) => [...prev, item]);
    setNewPayProvider('');
    setNewPayNumber('');
    setShowAddPayment(false);
    triggerToast(`${item.provider} ditambahkan`);
  };

  // Handlers: Groups
  const handleAddGroup = (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const members = newGroupMembers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const created = {
      id: `g-${Date.now()}`,
      name: newGroupName.trim(),
      members: members.length > 0 ? members : ['Faqih'],
    };
    setGroups((prev) => [created, ...prev]);
    setNewGroupName('');
    setNewGroupMembers('');
    setShowAddGroup(false);
    triggerToast(`Grup "${created.name}" dibuat`);
  };

  const handleAddMemberToGroup = (groupId, e) => {
    e.preventDefault();
    const val = (memberInputByGroup[groupId] || '').trim();
    if (!val) return;
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, members: [...g.members, val] } : g))
    );
    setMemberInputByGroup((prev) => ({ ...prev, [groupId]: '' }));
    triggerToast(`${val} ditambahkan ke grup`);
  };

  const handleRemoveMemberFromGroup = (groupId, memberIndex) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, members: g.members.filter((_, idx) => idx !== memberIndex) }
          : g
      )
    );
  };

  const isDashboardRoute = ['dashboard', 'payments', 'contacts', 'settings'].includes(activeScreen);

  // ============================================================================
  // RENDER: AUTHENTICATED SHELL (TOP NAV DESKTOP / BOTTOM NAV MOBILE)
  // ============================================================================

  const renderDashboardNav = () => {
    const navItems = [
      { id: 'dashboard', label: 'Struk Saya', shortLabel: 'Struk', icon: Receipt },
      { id: 'payments', label: 'Rekening & QRIS', shortLabel: 'Rekening', icon: CreditCard },
      { id: 'contacts', label: 'Grup Teman', shortLabel: 'Grup', icon: Users },
      { id: 'settings', label: 'Pengaturan', shortLabel: 'Akun', icon: Settings },
    ];

    if (isMobile) {
      return (
        <header className="sticky top-0 z-20 bg-[#FFFDF5] border-b-2 border-[#171717] px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setActiveScreen('landing')}
            className="text-lg font-extrabold tracking-tight cursor-pointer"
          >
            BagiStruk<span className="text-[#FF6B35]">.</span>
          </button>
          <button
            onClick={() => triggerToast('Membuka alur Scan Struk (/dashboard/new)')}
            className="nb-btn-sm px-3 py-1.5 bg-[#FF6B35] text-[#171717] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" /> Scan Struk
          </button>
        </header>
      );
    }

    return (
      <header className="sticky top-0 z-20 bg-[#FFFDF5] border-b-2 border-[#171717]">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveScreen('landing')}
              className="text-xl font-extrabold tracking-tight cursor-pointer"
            >
              BagiStruk<span className="text-[#FF6B35]">.</span>
            </button>

            <nav className="flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveScreen(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#171717] text-[#FFFDF5] border-[#171717]'
                        : 'bg-transparent text-[#171717] border-transparent hover:bg-[#F4EFE2] hover:border-[#171717]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => triggerToast('Membuka alur Scan Struk (/dashboard/new)')}
              className="nb-btn-sm px-3.5 py-2 bg-[#FF6B35] text-[#171717] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" /> Scan Struk
            </button>
            <button
              onClick={() => setActiveScreen('settings')}
              className="px-2.5 py-1.5 bg-[#F4EFE2] border-2 border-[#171717] rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-[#FDE047] border border-[#171717] flex items-center justify-center text-[10px]">
                FN
              </span>
              Faqih
            </button>
          </div>
        </div>
      </header>
    );
  };

  const renderMobileBottomNav = () => {
    if (!isMobile || !isDashboardRoute) return null;
    const navItems = [
      { id: 'dashboard', label: 'Struk', icon: Receipt },
      { id: 'payments', label: 'Rekening', icon: CreditCard },
      { id: 'contacts', label: 'Grup', icon: Users },
      { id: 'settings', label: 'Akun', icon: Settings },
    ];

    return (
      <nav className="sticky bottom-0 z-20 bg-[#FFFDF5] border-t-2 border-[#171717] grid grid-cols-4 px-2 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveScreen(item.id)}
              className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold cursor-pointer ${
                active ? 'bg-[#171717] text-[#FFFDF5]' : 'text-[#171717]/75'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#EFECE4] text-[#171717] flex flex-col items-center pb-10">
      {/* Fonts & Soft Neobrutalism Tokens */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
        body {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
          background-color: #EFECE4;
        }
        .font-mono-num {
          font-family: 'JetBrains Mono', monospace;
          font-variant-numeric: tabular-nums;
        }
        .nb-card {
          background-color: #FFFFFF;
          border: 2px solid #171717;
          border-radius: 0.75rem;
          box-shadow: 3px 3px 0px 0px #171717;
        }
        .nb-btn {
          border: 2px solid #171717;
          border-radius: 0.75rem;
          box-shadow: 3px 3px 0px 0px #171717;
          transition: transform 0.1s ease, box-shadow 0.1s ease;
        }
        .nb-btn:active {
          transform: translate(2px, 2px);
          box-shadow: 0px 0px 0px 0px #171717;
        }
        .nb-btn-sm {
          border: 2px solid #171717;
          border-radius: 0.5rem;
          box-shadow: 2px 2px 0px 0px #171717;
          transition: transform 0.1s ease, box-shadow 0.1s ease;
        }
        .nb-btn-sm:active {
          transform: translate(2px, 2px);
          box-shadow: 0px 0px 0px 0px #171717;
        }
      `}</style>

      {/* ==================================================================== */}
      {/* STICKY PREVIEW WRAPPER CONTROLS                                      */}
      {/* ==================================================================== */}
      <div className="sticky top-0 z-50 w-full bg-[#171717] text-[#FFFDF5] border-b-2 border-[#171717] px-3 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Screen Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'landing', label: '1. Landing (/)' },
              { id: 'login', label: '2. Login (/login)' },
              { id: 'dashboard', label: '3. Dashboard (/dashboard)' },
              { id: 'payments', label: '4. Rekening & QRIS' },
              { id: 'contacts', label: '5. Grup Teman' },
              { id: 'settings', label: '6. Pengaturan' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveScreen(tab.id)}
                className={`px-2.5 py-1.5 text-xs font-extrabold rounded-lg border-2 transition-all cursor-pointer ${
                  activeScreen === tab.id
                    ? 'bg-[#FF6B35] text-[#171717] border-[#FFFDF5]'
                    : 'bg-[#262626] text-[#FFFDF5] border-[#404040] hover:border-[#FFFDF5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Viewport Toggle */}
          <div className="flex items-center gap-1 bg-[#262626] p-1 rounded-lg border border-[#404040]">
            <button
              onClick={() => setViewport('desktop')}
              className={`px-2.5 py-1 rounded text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                !isMobile ? 'bg-[#FDE047] text-[#171717]' : 'text-[#FFFDF5]/80 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> Desktop (Responsif)
            </button>
            <button
              onClick={() => setViewport('mobile')}
              className={`px-2.5 py-1 rounded text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                isMobile ? 'bg-[#FDE047] text-[#171717]' : 'text-[#FFFDF5]/80 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile (390px)
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* PREVIEW VIEWPORT FRAME                                               */}
      {/* ==================================================================== */}
      <div
        className={`mt-5 transition-all duration-200 bg-[#FFFDF5] border-2 border-[#171717] relative flex flex-col overflow-hidden ${
          isMobile
            ? 'w-[390px] min-h-[780px] rounded-[28px] shadow-[8px_8px_0px_0px_#171717]'
            : 'w-[calc(100%-2rem)] max-w-6xl min-h-[780px] rounded-2xl shadow-[6px_6px_0px_0px_#171717]'
        }`}
      >
        {/* Global Toast */}
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#171717] text-[#FFFDF5] px-4 py-2.5 rounded-xl border-2 border-[#86EFAC] shadow-[3px_3px_0px_0px_#86EFAC] flex items-center gap-2 text-xs font-extrabold">
            <CheckCircle2 className="w-4 h-4 text-[#86EFAC] shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 1: LANDING PAGE (/)                                         */}
        {/* ================================================================== */}
        {activeScreen === 'landing' && (
          <div className="flex-1 flex flex-col">
            {/* Landing Navbar */}
            <header className="sticky top-0 z-20 bg-[#FFFDF5] border-b-2 border-[#171717]">
              <div className={`max-w-5xl mx-auto px-4 ${isMobile ? 'h-14' : 'h-16'} flex items-center justify-between`}>
                <div className="text-xl font-extrabold tracking-tight">
                  BagiStruk<span className="text-[#FF6B35]">.</span>
                </div>

                {!isMobile && (
                  <nav className="flex items-center gap-6 text-xs font-extrabold text-[#171717]/80">
                    <a href="#cara-kerja" className="hover:text-[#171717]">Cara Kerja</a>
                    <a href="#fitur" className="hover:text-[#171717]">Fitur</a>
                    <a href="#faq" className="hover:text-[#171717]">FAQ</a>
                  </nav>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveScreen('login')}
                    className="px-3 py-1.5 text-xs font-extrabold border-2 border-[#171717] rounded-lg bg-white hover:bg-[#F4EFE2] cursor-pointer"
                  >
                    Masuk
                  </button>
                  <button
                    onClick={() => setActiveScreen('dashboard')}
                    className="nb-btn-sm px-3 py-1.5 text-xs font-extrabold bg-[#FF6B35] text-[#171717] cursor-pointer"
                  >
                    Mulai Gratis
                  </button>
                </div>
              </div>
            </header>

            {/* Hero Section */}
            <section className={`max-w-5xl mx-auto w-full ${isMobile ? 'px-4 py-8' : 'px-6 py-14'}`}>
              <div className={`grid gap-8 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                {/* Left Copy */}
                <div className={isMobile ? '' : 'col-span-7'}>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FDE047] border-2 border-[#171717] rounded-lg text-[11px] font-extrabold mb-4">
                    <Sparkles className="w-3.5 h-3.5" /> Khusus Struk Restoran & Pesanan Online Indonesia
                  </div>
                  <h1 className={`${isMobile ? 'text-3xl' : 'text-[42px]'} font-extrabold leading-[1.1] tracking-tight mb-4`}>
                    Foto struk atau screenshot GoFood. Bagi tagihan dalam 30 detik.
                  </h1>
                  <p className="text-sm sm:text-base text-[#171717]/80 font-medium leading-relaxed mb-6">
                    Vision AI membaca daftar menu, mengabaikan harga coret promo, lalu membagi pajak, ongkir, dan voucher secara proporsional. Kirim satu link ke grup WA—teman tinggal cek dan transfer tanpa login.
                  </p>

                  <div className={`flex gap-3 ${isMobile ? 'flex-col' : 'flex-row items-center'}`}>
                    <button
                      onClick={() => setActiveScreen('dashboard')}
                      className="nb-btn px-5 py-3.5 bg-[#FF6B35] text-[#171717] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Mulai Scan Struk <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      onClick={() => triggerToast('Membuka contoh link publik /b/makan-tim-9x2k')}
                      className="nb-btn px-5 py-3.5 bg-white text-[#171717] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Lihat Contoh Link <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="mt-5 text-xs font-bold text-[#171717]/70">
                    Tanpa potongan admin • Teman tidak perlu login • Data struk dihapus otomatis 30 hari
                  </p>
                </div>

                {/* Right Visual Receipt Preview */}
                <div className={isMobile ? '' : 'col-span-5'}>
                  <div className="nb-card p-4 bg-white">
                    <div className="flex items-center justify-between pb-3 border-b-2 border-dashed border-[#171717]/25">
                      <div>
                        <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold bg-[#86EFAC] border border-[#171717] rounded mb-1">
                          GoFood • Terbaca Otomatis
                        </span>
                        <div className="font-extrabold text-sm">Ayam Bakar Mas Mono</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-[#171717]/60">TOTAL</div>
                        <div className="font-mono-num font-extrabold text-sm">Rp228.500</div>
                      </div>
                    </div>

                    <div className="py-3 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold">Sate Taichan Dada (10 tusuk)</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono-num text-[11px] line-through text-[#171717]/45">Rp42.000</span>
                            <span className="px-1.5 py-0.2 bg-[#F4EFE2] border border-[#171717] rounded text-[10px] font-bold">
                              Harga coret diabaikan
                            </span>
                          </div>
                        </div>
                        <span className="font-mono-num font-extrabold">Rp36.000</span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold">Sate Kulit Sharing</span>
                          <span className="px-1.5 py-0.5 bg-[#93C5FD] border border-[#171717] rounded font-mono-num text-[10px] font-extrabold">
                            ÷4
                          </span>
                        </div>
                        <span className="font-mono-num font-extrabold">Rp54.000</span>
                      </div>

                      <div className="pt-2 border-t-2 border-dashed border-[#171717]/20 space-y-1">
                        <div className="flex justify-between text-[#171717]/75">
                          <span>Ongkir & Layanan (proporsional)</span>
                          <span className="font-mono-num font-bold">+Rp20.500</span>
                        </div>
                        <div className="flex justify-between text-emerald-800">
                          <span>Voucher Diskon GoFood</span>
                          <span className="font-mono-num font-bold">-Rp25.000</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t-2 border-[#171717] flex flex-wrap gap-1.5">
                      <span className="px-2 py-1 text-[11px] font-extrabold bg-[#86EFAC] border border-[#171717] rounded-md">
                        Faqih • LUNAS
                      </span>
                      <span className="px-2 py-1 text-[11px] font-extrabold bg-[#FDE047] border border-[#171717] rounded-md">
                        Rina • MENUNGGU
                      </span>
                      <span className="px-2 py-1 text-[11px] font-extrabold bg-[#FDA4AF] border border-[#171717] rounded-md">
                        Budi • BELUM
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Cara Kerjanya */}
            <section id="cara-kerja" className="border-t-2 border-[#171717] bg-[#F4EFE2]">
              <div className={`max-w-5xl mx-auto ${isMobile ? 'px-4 py-8' : 'px-6 py-12'}`}>
                <h2 className="text-xl font-extrabold mb-5">Cara Kerjanya</h2>
                <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {[
                    {
                      num: '01',
                      title: 'Upload Foto / Long Screenshot',
                      desc: 'Foto struk kasir atau unggah tangkapan layar panjang GoFood/GrabFood. Sistem membaca item dan memvalidasi totalnya.',
                    },
                    {
                      num: '02',
                      title: 'Tap Orang lalu Tap Menu',
                      desc: 'Pilih nama teman atau pakai preset grup, lalu ketuk menu pesanannya. Menu sharing otomatis dibagi rata.',
                    },
                    {
                      num: '03',
                      title: 'Bagikan Link ke Grup WA',
                      desc: 'Kirim satu link publik. Teman melihat bagiannya sendiri, menyalin rekening atau scan QRIS, lalu konfirmasi bayar.',
                    },
                  ].map((step) => (
                    <div key={step.num} className="nb-card p-4 bg-white">
                      <span className="inline-block px-2 py-0.5 font-mono-num text-xs font-extrabold bg-[#FDE047] border-2 border-[#171717] rounded-md mb-3">
                        {step.num}
                      </span>
                      <h3 className="font-extrabold text-sm mb-1.5">{step.title}</h3>
                      <p className="text-xs text-[#171717]/75 leading-relaxed font-medium">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Fitur Utama */}
            <section id="fitur" className="border-t-2 border-[#171717] bg-[#FFFDF5]">
              <div className={`max-w-5xl mx-auto ${isMobile ? 'px-4 py-8' : 'px-6 py-12'}`}>
                <h2 className="text-xl font-extrabold mb-5">Dirancang untuk Patungan Sehari-hari</h2>
                <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {[
                    {
                      badge: 'AI Vision',
                      color: '#93C5FD',
                      title: 'Paham Harga Coret & Voucher Online',
                      desc: 'Tidak bingung membaca promo bertingkat di GoFood, GrabFood, atau ShopeeFood. Harga asli yang dicoret otomatis diabaikan.',
                    },
                    {
                      badge: 'Deterministik',
                      color: '#86EFAC',
                      title: 'Hitungan Proporsional Tanpa Selisih Rp1',
                      desc: 'Pajak, service charge, dan diskon dibagi sesuai porsi belanja masing-masing dengan rekonsiliasi pembulatan yang selalu pas.',
                    },
                    {
                      badge: 'Langsung',
                      color: '#FDE047',
                      title: 'Transfer Langsung ke Rekening & QRIS Pribadi',
                      desc: 'Uang patungan tidak mampir ke server kami. Simpan nomor rekening dan QRIS sekali saja di dashboard agar tidak mengetik ulang.',
                    },
                  ].map((feat) => (
                    <div key={feat.title} className="nb-card p-4 bg-white">
                      <span
                        className="inline-block px-2 py-0.5 text-[11px] font-extrabold border-2 border-[#171717] rounded-md mb-3"
                        style={{ backgroundColor: feat.color }}
                      >
                        {feat.badge}
                      </span>
                      <h3 className="font-extrabold text-sm mb-1.5">{feat.title}</h3>
                      <p className="text-xs text-[#171717]/75 leading-relaxed font-medium">{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQ */}
            <section id="faq" className="border-t-2 border-[#171717] bg-[#F4EFE2]">
              <div className={`max-w-3xl mx-auto ${isMobile ? 'px-4 py-8' : 'px-6 py-12'}`}>
                <h2 className="text-xl font-extrabold mb-5">Pertanyaan Umum</h2>
                <div className="space-y-2.5">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.q} className="nb-card bg-white overflow-hidden">
                        <button
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="w-full p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <span className="font-extrabold text-sm">{item.q}</span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t-2 border-dashed border-[#171717]/20 text-xs text-[#171717]/80 font-medium leading-relaxed">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Footer */}
            <footer className="border-t-2 border-[#171717] bg-[#FFFDF5] px-6 py-6">
              <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-[#171717]/70">
                <div className="text-base font-extrabold text-[#171717]">
                  BagiStruk<span className="text-[#FF6B35]">.</span>
                </div>
                <div>Bagi tagihan makan bareng tanpa ribet hitung manual.</div>
              </div>
            </footer>
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 2: LOGIN PAGE (/login)                                      */}
        {/* ================================================================== */}
        {activeScreen === 'login' && (
          <div className="flex-1 flex flex-col items-center justify-center p-5 bg-[#FFFDF5]">
            <div className="w-full max-w-[400px]">
              <button
                onClick={() => setActiveScreen('landing')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-extrabold hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Beranda
              </button>

              <div className="nb-card p-6 bg-white">
                <div className="text-2xl font-extrabold tracking-tight mb-2">
                  Masuk ke BagiStruk<span className="text-[#FF6B35]">.</span>
                </div>
                <p className="text-xs text-[#171717]/75 font-medium leading-relaxed mb-5">
                  Simpan riwayat tagihan, rekening, dan QRIS sekali saja. Teman yang kamu tagih tetap tidak perlu login.
                </p>

                <button
                  onClick={() => {
                    triggerToast('Berhasil masuk sebagai Faqih');
                    setActiveScreen('dashboard');
                  }}
                  className="nb-btn w-full py-3 px-4 bg-white hover:bg-[#F4EFE2] text-[#171717] font-extrabold text-sm flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <GoogleIcon />
                  Lanjutkan dengan Google
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="flex-1 border-t-2 border-dashed border-[#171717]/25" />
                  <span className="text-[11px] font-extrabold uppercase text-[#171717]/55">
                    atau lewat email
                  </span>
                  <div className="flex-1 border-t-2 border-dashed border-[#171717]/25" />
                </div>

                {magicLinkSent ? (
                  <div className="p-4 bg-[#86EFAC]/40 border-2 border-[#171717] rounded-xl text-xs space-y-2">
                    <div className="font-extrabold flex items-center gap-1.5">
                      <Mail className="w-4 h-4" /> Link masuk sudah dikirim
                    </div>
                    <p className="font-medium text-[#171717]/80">
                      Cek kotak masuk <strong>{loginEmail}</strong> dan klik tautan untuk masuk ke dashboard.
                    </p>
                    <button
                      onClick={() => setMagicLinkSent(false)}
                      className="text-xs font-extrabold underline cursor-pointer"
                    >
                      Ganti alamat email
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!loginEmail.trim()) return;
                      setMagicLinkSent(true);
                      triggerToast('Magic link dikirim ke email');
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <label className="block text-xs font-extrabold mb-1.5">Alamat Email</label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full px-3 py-2.5 text-sm font-semibold bg-[#FFFDF5] border-2 border-[#171717] rounded-xl focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="nb-btn w-full py-3 bg-[#FF6B35] text-[#171717] font-extrabold text-sm cursor-pointer"
                    >
                      Kirim Link Masuk
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 3: DASHBOARD RIWAYAT STRUK (/dashboard)                     */}
        {/* ================================================================== */}
        {activeScreen === 'dashboard' && (
          <div className="flex-1 flex flex-col">
            {renderDashboardNav()}

            <main className={`flex-1 w-full max-w-5xl mx-auto ${isMobile ? 'p-4 space-y-4' : 'p-6 space-y-6'}`}>
              {/* Summary Metrics Strip */}
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                <div className="nb-card p-4 bg-[#FDE047]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#171717]/75">
                    Belum Kembali
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {formatRp(dashboardStats.totalUnpaid)}
                  </div>
                  <div className="text-xs font-bold mt-1">
                    dari {dashboardStats.unpaidPeople} orang di {dashboardStats.activeCount} struk
                  </div>
                </div>

                <div className="nb-card p-4 bg-white">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#171717]/65">
                    Struk Aktif
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {dashboardStats.activeCount} struk
                  </div>
                  <div className="text-xs font-semibold text-[#171717]/70 mt-1">
                    Menunggu konfirmasi pelunasan
                  </div>
                </div>

                <div className="nb-card p-4 bg-[#86EFAC]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#171717]/75">
                    Selesai Lunas
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {dashboardStats.paidCount} struk
                  </div>
                  <div className="text-xs font-bold mt-1">
                    Semua peserta sudah bayar
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className={`flex gap-3 ${isMobile ? 'flex-col' : 'items-center justify-between'}`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'ALL', label: 'Semua' },
                    { id: 'PENDING', label: 'Menunggu Pelunasan' },
                    { id: 'PAID', label: 'Lunas Semua' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setBillFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-extrabold rounded-lg border-2 border-[#171717] cursor-pointer ${
                        billFilter === tab.id
                          ? 'bg-[#171717] text-[#FFFDF5]'
                          : 'bg-white text-[#171717] hover:bg-[#F4EFE2]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className={`relative ${isMobile ? 'w-full' : 'w-64'}`}>
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#171717]/50" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul atau merchant..."
                    className="w-full pl-9 pr-3 py-2 text-xs font-semibold bg-white border-2 border-[#171717] rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {/* Bill Cards List */}
              <div className="space-y-3">
                {filteredBills.length === 0 ? (
                  <div className="nb-card p-8 text-center bg-white">
                    <div className="font-extrabold text-sm mb-1">Tidak ada struk yang cocok</div>
                    <p className="text-xs text-[#171717]/65">
                      Coba ubah filter atau kata kunci pencarian.
                    </p>
                  </div>
                ) : (
                  filteredBills.map((bill) => {
                    const pct = Math.round((bill.paidCount / bill.totalCount) * 100);
                    const isPaid = bill.status === 'PAID';
                    const isDeleting = confirmDeleteBillId === bill.id;

                    return (
                      <div key={bill.id} className="nb-card p-4 bg-white">
                        <div className={`flex justify-between gap-3 ${isMobile ? 'flex-col' : 'items-start'}`}>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[#93C5FD] border border-[#171717] rounded">
                                {bill.source}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-extrabold border border-[#171717] rounded ${
                                  isPaid ? 'bg-[#86EFAC]' : 'bg-[#FDE047]'
                                }`}
                              >
                                {isPaid ? 'LUNAS SEMUA' : 'MENUNGGU'}
                              </span>
                              <span className="text-[11px] font-semibold text-[#171717]/60">
                                {bill.date}
                              </span>
                            </div>
                            <h3 className="font-extrabold text-base leading-snug">{bill.title}</h3>
                            <p className="text-xs text-[#171717]/70 font-medium">{bill.merchant}</p>
                          </div>

                          <div className={isMobile ? 'flex items-baseline justify-between border-t-2 border-dashed border-[#171717]/20 pt-2' : 'text-right shrink-0'}>
                            <div className="text-[11px] font-bold text-[#171717]/60">
                              {isPaid ? 'Total Struk' : 'Sisa Belum Kembali'}
                            </div>
                            <div>
                              <span className="font-mono-num text-base font-extrabold">
                                {isPaid ? formatRp(bill.totalAmount) : formatRp(bill.unpaidAmount)}
                              </span>
                              {!isPaid && (
                                <span className="font-mono-num text-xs font-bold text-[#171717]/55 ml-1.5">
                                  / {formatRp(bill.totalAmount)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Progress + Actions */}
                        <div className={`mt-3 pt-3 border-t-2 border-dashed border-[#171717]/20 flex gap-3 ${isMobile ? 'flex-col' : 'items-center justify-between'}`}>
                          <div className="flex items-center gap-2.5 flex-1 max-w-xs">
                            <div className="flex-1 h-3 bg-[#F4EFE2] border-2 border-[#171717] rounded-md overflow-hidden">
                              <div
                                className="h-full bg-[#86EFAC]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono-num text-xs font-extrabold shrink-0">
                              {bill.paidCount}/{bill.totalCount} lunas
                            </span>
                          </div>

                          {isDeleting ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-[#171717]">Hapus struk?</span>
                              <button
                                onClick={() => {
                                  setBills((prev) => prev.filter((x) => x.id !== bill.id));
                                  setConfirmDeleteBillId(null);
                                  triggerToast('Struk dihapus');
                                }}
                                className="px-2.5 py-1 bg-[#FDA4AF] border-2 border-[#171717] rounded-lg text-xs font-extrabold cursor-pointer"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                onClick={() => setConfirmDeleteBillId(null)}
                                className="px-2.5 py-1 bg-white border-2 border-[#171717] rounded-lg text-xs font-bold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  copyText(`https://bagistruk.id/b/${bill.slug}`, 'Link tagihan')
                                }
                                className="nb-btn-sm px-2.5 py-1.5 bg-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" /> Salin Link
                              </button>
                              <button
                                onClick={() => triggerToast(`Membuka kelola /b/${bill.slug}/manage`)}
                                className="nb-btn-sm px-2.5 py-1.5 bg-[#FDE047] text-xs font-extrabold cursor-pointer"
                              >
                                Kelola
                              </button>
                              <button
                                onClick={() => setConfirmDeleteBillId(bill.id)}
                                className="p-1.5 bg-white hover:bg-[#FDA4AF] border-2 border-[#171717] rounded-lg cursor-pointer"
                                aria-label="Hapus struk"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </main>

            {renderMobileBottomNav()}
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 4: REKENING & QRIS TERSIMPAN (/dashboard/payments)          */}
        {/* ================================================================== */}
        {activeScreen === 'payments' && (
          <div className="flex-1 flex flex-col">
            {renderDashboardNav()}

            <main className={`flex-1 w-full max-w-4xl mx-auto ${isMobile ? 'p-4 space-y-4' : 'p-6 space-y-5'}`}>
              <div className={`flex justify-between gap-3 ${isMobile ? 'flex-col' : 'items-center'}`}>
                <div>
                  <h1 className="text-xl font-extrabold">Rekening & QRIS Tersimpan</h1>
                  <p className="text-xs text-[#171717]/75 font-medium mt-0.5">
                    Rekening Utama otomatis terisi setiap kali kamu membuat tagihan baru.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddPayment((v) => !v)}
                  className="nb-btn-sm px-3.5 py-2 bg-[#FF6B35] text-[#171717] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[3]" /> Tambah Rekening / QRIS
                </button>
              </div>

              {/* Add Payment Form */}
              {showAddPayment && (
                <form onSubmit={handleAddPayment} className="nb-card p-4 bg-[#F4EFE2] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">Tambah Tujuan Transfer</span>
                    <button
                      type="button"
                      onClick={() => setShowAddPayment(false)}
                      className="p-1 bg-white border-2 border-[#171717] rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    <div>
                      <label className="block text-xs font-extrabold mb-1">Jenis</label>
                      <select
                        value={newPayType}
                        onChange={(e) => setNewPayType(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-bold bg-white border-2 border-[#171717] rounded-lg"
                      >
                        <option value="BANK">Transfer Bank</option>
                        <option value="EWALLET">E-Wallet</option>
                        <option value="QRIS">QRIS Pribadi</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold mb-1">Bank / Penyedia</label>
                      <input
                        type="text"
                        required
                        value={newPayProvider}
                        onChange={(e) => setNewPayProvider(e.target.value)}
                        placeholder="Misal: Mandiri / OVO / QRIS"
                        className="w-full px-2.5 py-2 text-xs font-bold bg-white border-2 border-[#171717] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold mb-1">
                        {newPayType === 'QRIS' ? 'Label / NMID' : 'Nomor Rekening / HP'}
                      </label>
                      <input
                        type="text"
                        required
                        value={newPayNumber}
                        onChange={(e) => setNewPayNumber(e.target.value)}
                        placeholder="0812... / 123000..."
                        className="w-full px-2.5 py-2 text-xs font-mono-num font-bold bg-white border-2 border-[#171717] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="nb-btn-sm px-4 py-2 bg-[#86EFAC] text-xs font-extrabold cursor-pointer"
                    >
                      Simpan Rekening
                    </button>
                  </div>
                </form>
              )}

              {/* Saved Payment Cards */}
              <div className="space-y-3">
                {payments.map((pm) => (
                  <div key={pm.id} className="nb-card p-4 bg-white">
                    <div className={`flex justify-between gap-3 ${isMobile ? 'flex-col' : 'items-center'}`}>
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-[#F4EFE2] border-2 border-[#171717] rounded-xl flex items-center justify-center shrink-0">
                          {pm.type === 'QRIS' ? (
                            <QrCode className="w-5 h-5" />
                          ) : (
                            <Building2 className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm">{pm.provider}</span>
                            {pm.isDefault && (
                              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[#86EFAC] border border-[#171717] rounded">
                                UTAMA
                              </span>
                            )}
                          </div>
                          <div className="font-mono-num text-sm font-bold mt-0.5">
                            {pm.accountNumber}
                          </div>
                          <div className="text-xs text-[#171717]/65 font-medium">
                            a.n. {pm.accountName}
                            {pm.note && (
                              <span className="ml-2 px-1.5 py-0.5 bg-[#FDE047] text-[#171717] border border-[#171717] rounded text-[10px] font-bold">
                                {pm.note}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {!pm.isDefault && (
                          <button
                            onClick={() => handleSetDefaultPayment(pm.id)}
                            className="nb-btn-sm px-2.5 py-1.5 bg-[#F4EFE2] text-xs font-extrabold cursor-pointer"
                          >
                            Jadikan Utama
                          </button>
                        )}
                        <button
                          onClick={() => copyText(pm.accountNumber, pm.provider)}
                          className="nb-btn-sm px-2.5 py-1.5 bg-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" /> Salin
                        </button>
                        <button
                          onClick={() => handleDeletePayment(pm.id)}
                          className="p-1.5 bg-white hover:bg-[#FDA4AF] border-2 border-[#171717] rounded-lg cursor-pointer"
                          aria-label="Hapus rekening"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </main>

            {renderMobileBottomNav()}
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 5: GRUP TEMAN SERING (/dashboard/contacts)                  */}
        {/* ================================================================== */}
        {activeScreen === 'contacts' && (
          <div className="flex-1 flex flex-col">
            {renderDashboardNav()}

            <main className={`flex-1 w-full max-w-4xl mx-auto ${isMobile ? 'p-4 space-y-4' : 'p-6 space-y-5'}`}>
              <div className={`flex justify-between gap-3 ${isMobile ? 'flex-col' : 'items-center'}`}>
                <div>
                  <h1 className="text-xl font-extrabold">Grup Teman Sering</h1>
                  <p className="text-xs text-[#171717]/75 font-medium mt-0.5">
                    Preset ini mempermudah kamu mengisi daftar peserta dalam 1 ketukan saat membagi item.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddGroup((v) => !v)}
                  className="nb-btn-sm px-3.5 py-2 bg-[#FF6B35] text-[#171717] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[3]" /> Buat Grup
                </button>
              </div>

              {showAddGroup && (
                <form onSubmit={handleAddGroup} className="nb-card p-4 bg-[#F4EFE2] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">Buat Grup Baru</span>
                    <button
                      type="button"
                      onClick={() => setShowAddGroup(false)}
                      className="p-1 bg-white border-2 border-[#171717] rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <div>
                      <label className="block text-xs font-extrabold mb-1">Nama Grup</label>
                      <input
                        type="text"
                        required
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="Misal: Anak Kos Lt. 2"
                        className="w-full px-2.5 py-2 text-xs font-bold bg-white border-2 border-[#171717] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold mb-1">
                        Anggota (pisahkan dengan koma)
                      </label>
                      <input
                        type="text"
                        value={newGroupMembers}
                        onChange={(e) => setNewGroupMembers(e.target.value)}
                        placeholder="Faqih, Rina, Dimas"
                        className="w-full px-2.5 py-2 text-xs font-bold bg-white border-2 border-[#171717] rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="nb-btn-sm px-4 py-2 bg-[#86EFAC] text-xs font-extrabold cursor-pointer"
                    >
                      Simpan Grup
                    </button>
                  </div>
                </form>
              )}

              <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {groups.map((group) => (
                  <div key={group.id} className="nb-card p-4 bg-white flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-extrabold text-base">{group.name}</h3>
                        <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 bg-[#F4EFE2] border border-[#171717] rounded">
                          {group.members.length} orang
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {group.members.map((member, idx) => (
                          <span
                            key={`${group.id}-${idx}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-extrabold border-2 border-[#171717] rounded-lg"
                            style={{ backgroundColor: CHIP_COLORS[idx % CHIP_COLORS.length] }}
                          >
                            {member}
                            <button
                              onClick={() => handleRemoveMemberFromGroup(group.id, idx)}
                              className="hover:bg-[#171717] hover:text-white rounded p-0.5 cursor-pointer"
                              aria-label={`Hapus ${member}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => handleAddMemberToGroup(group.id, e)}
                      className="flex gap-2 pt-3 border-t-2 border-dashed border-[#171717]/20"
                    >
                      <input
                        type="text"
                        value={memberInputByGroup[group.id] || ''}
                        onChange={(e) =>
                          setMemberInputByGroup((prev) => ({
                            ...prev,
                            [group.id]: e.target.value,
                          }))
                        }
                        placeholder="Tambah nama anggota..."
                        className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-[#FFFDF5] border-2 border-[#171717] rounded-lg focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="nb-btn-sm px-3 py-1.5 bg-[#FDE047] text-xs font-extrabold cursor-pointer"
                      >
                        + Tambah
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            </main>

            {renderMobileBottomNav()}
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 6: PENGATURAN & KUOTA (/dashboard/settings)                 */}
        {/* ================================================================== */}
        {activeScreen === 'settings' && (
          <div className="flex-1 flex flex-col">
            {renderDashboardNav()}

            <main className={`flex-1 w-full max-w-3xl mx-auto ${isMobile ? 'p-4 space-y-4' : 'p-6 space-y-5'}`}>
              <h1 className="text-xl font-extrabold">Pengaturan & Kuota</h1>

              {/* Profile Card */}
              <div className="nb-card p-4 bg-white flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FDE047] border-2 border-[#171717] flex items-center justify-center font-extrabold text-base">
                    FN
                  </div>
                  <div>
                    <div className="font-extrabold text-base">Faqih Nur Fahmi</div>
                    <div className="text-xs text-[#171717]/70 font-medium">faqih@email.com</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-extrabold bg-[#86EFAC] border-2 border-[#171717] rounded-lg">
                  <ShieldCheck className="w-3.5 h-3.5" /> Google Terhubung
                </span>
              </div>

              {/* AI Scan Quota Card */}
              <div className="nb-card p-4 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wide text-[#171717]/65">
                      Kuota Scan AI Bulanan
                    </div>
                    <div className="font-mono-num text-xl font-extrabold mt-0.5">
                      7 / 20 scan bulan ini
                    </div>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-extrabold bg-[#F4EFE2] border-2 border-[#171717] rounded-lg">
                    Paket Gratis
                  </span>
                </div>

                <div className="w-full h-4 bg-[#F4EFE2] border-2 border-[#171717] rounded-lg overflow-hidden p-0.5">
                  <div className="h-full bg-[#FF6B35] rounded-sm" style={{ width: '35%' }} />
                </div>

                <div className="flex items-center justify-between text-xs text-[#171717]/75 font-medium flex-wrap gap-2">
                  <span>Reset otomatis pada 1 Jan 2027</span>
                  <span>Input manual selalu tanpa batas.</span>
                </div>

                <div className="p-3 bg-[#F4EFE2] border-2 border-dashed border-[#171717]/40 rounded-xl text-xs font-medium">
                  Butuh kuota scan lebih banyak untuk acara kantor atau liburan? Paket Pro (tanpa batas scan & mode trip) akan segera tersedia.
                </div>
              </div>

              {/* Default WA Reminder Tone */}
              <div className="nb-card p-4 bg-white space-y-3">
                <div>
                  <h2 className="font-extrabold text-sm">Nada Default Pengingat WhatsApp</h2>
                  <p className="text-xs text-[#171717]/70 font-medium mt-0.5">
                    Dipakai otomatis saat kamu menekan tombol "Ingatkan WA" di halaman kontrol tagihan.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'formal', label: 'Formal' },
                    { id: 'santai', label: 'Santai' },
                    { id: 'bercanda', label: 'Bercanda' },
                  ].map((tone) => (
                    <button
                      key={tone.id}
                      onClick={() => {
                        setDefaultWaTone(tone.id);
                        triggerToast(`Nada default diubah ke ${tone.label}`);
                      }}
                      className={`py-2.5 text-xs font-extrabold rounded-xl border-2 border-[#171717] cursor-pointer ${
                        defaultWaTone === tone.id
                          ? 'bg-[#FDE047] shadow-[2px_2px_0px_0px_#171717]'
                          : 'bg-white hover:bg-[#F4EFE2]'
                      }`}
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Logout */}
              <div className="pt-2">
                <button
                  onClick={() => {
                    triggerToast('Kamu berhasil keluar');
                    setActiveScreen('login');
                  }}
                  className="nb-btn-sm px-4 py-2.5 bg-[#FDA4AF] text-[#171717] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Keluar dari Akun
                </button>
              </div>
            </main>

            {renderMobileBottomNav()}
          </div>
        )}
      </div>
    </div>
  );
}