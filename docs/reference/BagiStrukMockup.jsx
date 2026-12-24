import React, { useMemo, useState } from "react";

/**
 * REFERENCE MOCKUP ONLY — BagiStruk (Soft Neobrutalism Mobile-First)
 *
 * Catatan untuk Coding Agent (Antigravity):
 * - File ini adalah acuan visual, token warna, tipografi, dan alur interaksi 4 layar.
 * - JANGAN salin file ini secara monolitik ke kode produksi.
 * - Pecah menjadi komponen modular, ganti data demo dengan API Neon/R2/Sumopod,
 *   dan gunakan `src/lib/split-calculator.ts` untuk kalkulasi produksi.
 */

const DESIGN_TOKENS = {
  colors: {
    canvas: "#FFFDF5",
    surface: "#FFFFFF",
    muted: "#F4EFE2",
    ink: "#171717",
    cta: "#FF6B35",
    paid: "#86EFAC",
    pending: "#FDE047",
    unpaid: "#FDA4AF",
    info: "#93C5FD",
  },
  classes: {
    card: "bg-white border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717]",
    button:
      "border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
    number: "font-mono tabular-nums",
  },
};

const AVATAR_COLORS = [
  "#FDE047",
  "#86EFAC",
  "#93C5FD",
  "#FDA4AF",
  "#FDBA74",
  "#D8B4FE",
];

const DEMO_GOFOOD_BILL = {
  title: "Makan Siang Tim Operasional",
  merchantName: "Ayam Bakar Mas Mono - Kuningan (GoFood)",
  receiptGrandTotal: 162500,
  items: [
    { id: "i1", name: "Paket Ayam Bakar Komplit", qty: 1, lineTotal: 42000, confidence: "high" },
    { id: "i2", name: "Nasi Goreng Kampung Spesial", qty: 1, lineTotal: 38000, confidence: "high" },
    { id: "i3", name: "Mie Goreng Jawa Pedas", qty: 1, lineTotal: 36000, confidence: "low" },
    { id: "i4", name: "Tahu Tempe Mendoan (Sharing)", qty: 1, lineTotal: 25000, confidence: "high" },
    { id: "i5", name: "Es Teh Manis Jumbo", qty: 2, lineTotal: 16000, confidence: "high" },
  ],
  fees: [
    { id: "f1", label: "Biaya Pengiriman", amount: 14000, allocation: "equal" },
    { id: "f2", label: "Biaya Layanan & Bungkus", amount: 11500, allocation: "proportional" },
  ],
  discounts: [
    { id: "d1", label: "Voucher Promo GoFood", amount: 20000, allocation: "proportional" },
  ],
};

const INITIAL_PARTICIPANTS = [
  { id: "p1", name: "Faqih (Host)", color: AVATAR_COLORS[0], status: "PAID", phone: "628120000001" },
  { id: "p2", name: "Rina", color: AVATAR_COLORS[1], status: "PENDING", phone: "628120000002" },
  { id: "p3", name: "Dimas", color: AVATAR_COLORS[2], status: "UNPAID", phone: "628120000003" },
  { id: "p4", name: "Budi", color: AVATAR_COLORS[3], status: "UNPAID", phone: "628120000004" },
];

const INITIAL_ASSIGNMENTS = {
  i1: ["p1"],
  i2: ["p2"],
  i3: ["p3"],
  i4: ["p1", "p2", "p3", "p4"],
  i5: ["p1", "p4"],
};

function formatRp(amount) {
  const sign = amount < 0 ? "-" : "";
  return `${sign}Rp${Math.abs(Math.round(amount)).toLocaleString("id-ID")}`;
}

function allocateLargestRemainder(total, weights) {
  const keys = Object.keys(weights);
  if (keys.length === 0 || total === 0) {
    return Object.fromEntries(keys.map((k) => [k, 0]));
  }
  const weightSum = keys.reduce((acc, k) => acc + weights[k], 0);
  if (weightSum <= 0) {
    return Object.fromEntries(keys.map((k) => [k, 0]));
  }

  const exacts = keys.map((k) => {
    const raw = (total * weights[k]) / weightSum;
    const floored = Math.floor(raw);
    return { key: k, floored, remainder: raw - floored };
  });

  let remaining = total - exacts.reduce((acc, e) => acc + e.floored, 0);
  const sorted = [...exacts].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < sorted.length && remaining > 0; i++) {
    sorted[i].floored += 1;
    remaining -= 1;
  }
  return Object.fromEntries(exacts.map((e) => [e.key, e.floored]));
}

export default function BagiStrukMockup() {
  const [step, setStep] = useState(1); // 1: Upload, 2: Koreksi, 3: Bagi Item, 4: Link Tagihan
  const [showTokens, setShowTokens] = useState(false);
  const [showReceiptSheet, setShowReceiptSheet] = useState(false);

  const [billTitle, setBillTitle] = useState(DEMO_GOFOOD_BILL.title);
  const [merchantName, setMerchantName] = useState(DEMO_GOFOOD_BILL.merchantName);
  const [items, setItems] = useState(DEMO_GOFOOD_BILL.items);
  const [fees, setFees] = useState(DEMO_GOFOOD_BILL.fees);
  const [discounts, setDiscounts] = useState(DEMO_GOFOOD_BILL.discounts);
  const [receiptGrandTotal, setReceiptGrandTotal] = useState(DEMO_GOFOOD_BILL.receiptGrandTotal);

  const [participants, setParticipants] = useState(INITIAL_PARTICIPANTS);
  const [selectedPersonId, setSelectedPersonId] = useState("p1");
  const [newPersonName, setNewPersonName] = useState("");
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);

  const [paymentInfo, setPaymentInfo] = useState({
    bank: "BCA",
    accountNumber: "5410982311",
    accountName: "Faqih Nur Fahmi",
    hasQris: true,
  });

  const [viewMode, setViewMode] = useState("friend"); // 'friend' | 'host'
  const [expandedFriendId, setExpandedFriendId] = useState("p3");
  const [useOriginalQris, setUseOriginalQris] = useState(false);
  const [reminderTone, setReminderTone] = useState("santai");
  const [copiedToast, setCopiedToast] = useState("");

  const triggerToast = (msg) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(""), 2000);
  };

  // Hitung total deterministik
  const itemsTotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0),
    [items]
  );
  const feesTotal = useMemo(
    () => fees.reduce((sum, f) => sum + Number(f.amount || 0), 0),
    [fees]
  );
  const discountsTotal = useMemo(
    () => discounts.reduce((sum, d) => sum + Number(d.amount || 0), 0),
    [discounts]
  );
  const computedTotal = itemsTotal + feesTotal - discountsTotal;
  const mismatch = computedTotal - receiptGrandTotal;

  // Hitung rincian per peserta dengan Largest Remainder Method
  const splitResults = useMemo(() => {
    const rawSubtotals = Object.fromEntries(participants.map((p) => [p.id, 0]));
    const personalLines = Object.fromEntries(participants.map((p) => [p.id, []]));
    let assignedTotal = 0;

    items.forEach((item) => {
      const assignedIds = (assignments[item.id] || []).filter((pid) =>
        participants.some((p) => p.id === pid)
      );
      if (assignedIds.length === 0) return;
      assignedTotal += item.lineTotal;
      const share = item.lineTotal / assignedIds.length;
      assignedIds.forEach((pid) => {
        rawSubtotals[pid] += share;
        personalLines[pid].push({
          id: item.id,
          name: item.name,
          sharedBy: assignedIds.length,
          shareAmount: share,
        });
      });
    });

    const itemSubtotals = allocateLargestRemainder(assignedTotal, rawSubtotals);
    const activeIds = participants.filter((p) => rawSubtotals[p.id] > 0).map((p) => p.id);
    const equalWeights = Object.fromEntries(
      participants.map((p) => [p.id, activeIds.includes(p.id) ? 1 : 0])
    );

    const feeShares = Object.fromEntries(participants.map((p) => [p.id, 0]));
    fees.forEach((fee) => {
      const weights = fee.allocation === "equal" ? equalWeights : rawSubtotals;
      const alloc = allocateLargestRemainder(fee.amount, weights);
      participants.forEach((p) => {
        feeShares[p.id] += alloc[p.id] || 0;
      });
    });

    const discountShares = Object.fromEntries(participants.map((p) => [p.id, 0]));
    discounts.forEach((disc) => {
      const weights = disc.allocation === "equal" ? equalWeights : rawSubtotals;
      const alloc = allocateLargestRemainder(disc.amount, weights);
      participants.forEach((p) => {
        discountShares[p.id] += alloc[p.id] || 0;
      });
    });

    return participants.map((p) => {
      const subtotal = itemSubtotals[p.id] || 0;
      const fee = feeShares[p.id] || 0;
      const discount = discountShares[p.id] || 0;
      return {
        ...p,
        lines: personalLines[p.id],
        subtotal,
        fee,
        discount,
        finalTotal: Math.max(0, subtotal + fee - discount),
      };
    });
  }, [participants, items, fees, discounts, assignments]);

  const unassignedCount = items.filter(
    (it) => !(assignments[it.id] && assignments[it.id].length > 0)
  ).length;

  const toggleItemForSelected = (itemId) => {
    setAssignments((prev) => {
      const current = prev[itemId] || [];
      const exists = current.includes(selectedPersonId);
      return {
        ...prev,
        [itemId]: exists
          ? current.filter((id) => id !== selectedPersonId)
          : [...current, selectedPersonId],
      };
    });
  };

  const addParticipant = (e) => {
    e.preventDefault();
    const trimmed = newPersonName.trim();
    if (!trimmed) return;
    const id = `p${Date.now()}`;
    const nextColor = AVATAR_COLORS[participants.length % AVATAR_COLORS.length];
    setParticipants((prev) => [
      ...prev,
      { id, name: trimmed, color: nextColor, status: "UNPAID", phone: "" },
    ]);
    setSelectedPersonId(id);
    setNewPersonName("");
  };

  const updateStatus = (pid, nextStatus) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === pid ? { ...p, status: nextStatus } : p))
    );
  };

  const buildWaMessage = (person) => {
    const amountText = formatRp(person.finalTotal);
    const link = "https://bagistruk.app/b/makan-tim-9x2k";
    if (reminderTone === "formal") {
      return `Halo ${person.name}, izin mengingatkan patungan ${billTitle} sebesar ${amountText}. Rincian & rekening ada di: ${link}. Terima kasih.`;
    }
    if (reminderTone === "bercanda") {
      return `Halo ${person.name}, dompet penyelamat makan siang tadi sudah mulai lemas nih. Bagianmu ${amountText} ya, cek struknya di ${link} biar makin ikhlas transfernya!`;
    }
    return `Hai ${person.name}, buat patungan ${billTitle} bagianmu ${amountText} ya. Cek detail + nomor rekeningnya di sini: ${link}`;
  };

  return (
    <div className="min-h-screen bg-[#EFECE4] text-neutral-900 p-4 font-sans">
      {/* Top Bar Preview Controls */}
      <div className="max-w-[440px] mx-auto mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 1, label: "1. Scan" },
            { id: 2, label: "2. Koreksi" },
            { id: 3, label: "3. Bagi" },
            { id: 4, label: "4. Tagihan" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStep(tab.id)}
              className={`px-2.5 py-1 text-xs font-bold border-2 border-neutral-900 rounded-lg transition-all ${
                step === tab.id
                  ? "bg-neutral-900 text-[#FFFDF5]"
                  : "bg-white text-neutral-900 shadow-[2px_2px_0px_0px_#171717]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowTokens((v) => !v)}
          className="px-2.5 py-1 text-xs font-bold bg-[#FDE047] border-2 border-neutral-900 rounded-lg shadow-[2px_2px_0px_0px_#171717]"
        >
          {showTokens ? "Tutup Tokens" : "Design Tokens"}
        </button>
      </div>

      {/* Optional Design Tokens Drawer */}
      {showTokens && (
        <div className="max-w-[440px] mx-auto mb-4 p-4 bg-white border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717] text-xs space-y-2">
          <div className="font-extrabold text-sm">Soft Neobrutalism Tokens</div>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(DESIGN_TOKENS.colors).map(([name, hex]) => (
              <div
                key={name}
                className="flex items-center gap-1.5 p-1.5 border border-neutral-900 rounded-md"
              >
                <span
                  className="w-4 h-4 rounded border border-neutral-900 shrink-0"
                  style={{ backgroundColor: hex }}
                />
                <div className="truncate">
                  <div className="font-bold">{name}</div>
                  <div className="font-mono text-[10px] text-neutral-600">{hex}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="font-mono text-[11px] bg-[#F4EFE2] p-2 rounded border border-neutral-900">
            Card: {DESIGN_TOKENS.classes.card}
          </div>
        </div>
      )}

      {/* Mobile Frame */}
      <div className="max-w-[440px] mx-auto min-h-[760px] bg-[#FFFDF5] border-2 border-neutral-900 rounded-2xl shadow-[6px_6px_0px_0px_#171717] overflow-hidden flex flex-col relative">
        {/* App Header */}
        <header className="px-4 py-3.5 bg-[#FFFDF5] border-b-2 border-neutral-900 flex items-center justify-between">
          <div>
            <div className="text-lg font-extrabold tracking-tight leading-none">
              BagiStruk<span className="text-[#FF6B35]">.</span>
            </div>
            <p className="text-[11px] font-medium text-neutral-600 mt-0.5">
              Patungan cepat, rincian jelas, bebas canggung
            </p>
          </div>
          <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#F4EFE2] border-2 border-neutral-900 rounded-md">
            STEP {step}/4
          </span>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          {/* STEP 1: UPLOAD & SCAN */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-wide">
                  Judul Acara (Opsional)
                </label>
                <input
                  value={billTitle}
                  onChange={(e) => setBillTitle(e.target.value)}
                  placeholder="Misal: Makan Siang Tim / Ngopi Sore"
                  className="w-full px-3 py-2.5 text-sm font-semibold bg-white border-2 border-neutral-900 rounded-xl focus:outline-none focus:bg-[#FFFDF5]"
                />
              </div>

              <div className="p-5 bg-white border-2 border-dashed border-neutral-900 rounded-xl text-center space-y-3">
                <div className="w-12 h-12 mx-auto bg-[#FDE047] border-2 border-neutral-900 rounded-xl shadow-[2px_2px_0px_0px_#171717] flex items-center justify-center font-mono font-extrabold text-lg">
                  QR
                </div>
                <div>
                  <div className="font-extrabold text-sm">
                    Unggah Foto Struk atau Long Screenshot
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">
                    Mendukung struk restoran, GoFood, GrabFood, dan ShopeeFood (harga coret &amp;
                    voucher otomatis dipisah).
                  </p>
                </div>
                <button
                  onClick={() => setStep(2)}
                  className={`w-full py-3 bg-[#FF6B35] text-neutral-900 font-extrabold text-sm ${DESIGN_TOKENS.classes.button}`}
                >
                  Coba Demo: Scan Screenshot GoFood
                </button>
              </div>

              <button
                onClick={() => setStep(2)}
                className="w-full py-2.5 bg-[#F4EFE2] text-neutral-900 font-bold text-xs border-2 border-neutral-900 rounded-xl"
              >
                Atau Input Item Secara Manual
              </button>

              <div className="p-3 bg-[#F4EFE2] border-2 border-neutral-900 rounded-xl text-xs space-y-1">
                <div className="font-extrabold">Tanpa Login. Tanpa Potongan Admin.</div>
                <p className="text-neutral-700 leading-relaxed">
                  Teman langsung transfer ke rekening atau QRIS pribadimu. Foto struk otomatis
                  terhapus dari server setelah 30 hari.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: KOREKSI STRUK */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-neutral-600 uppercase">Merchant</div>
                  <div className="font-extrabold text-sm truncate">{merchantName}</div>
                </div>
                <button
                  onClick={() => setShowReceiptSheet(true)}
                  className="shrink-0 px-3 py-1.5 text-xs font-extrabold bg-[#FDE047] border-2 border-neutral-900 rounded-lg shadow-[2px_2px_0px_0px_#171717]"
                >
                  Lihat Struk Asli
                </button>
              </div>

              {mismatch !== 0 && (
                <div className="p-3 bg-[#FDE047] border-2 border-neutral-900 rounded-xl shadow-[2px_2px_0px_0px_#171717] text-xs space-y-1">
                  <div className="font-extrabold">
                    Selisih Hitung Terdeteksi: {formatRp(mismatch)}
                  </div>
                  <p className="text-neutral-800">
                    Total hitung ({formatRp(computedTotal)}) belum sama dengan total struk (
                    {formatRp(receiptGrandTotal)}). Cek baris bertanda kuning di bawah.
                  </p>
                </div>
              )}

              {/* Daftar Item */}
              <div className={`p-3.5 space-y-2.5 ${DESIGN_TOKENS.classes.card}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">Daftar Menu</span>
                  <span className="text-xs font-mono font-bold">{formatRp(itemsTotal)}</span>
                </div>

                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-lg border-2 border-neutral-900 flex items-center justify-between gap-2 ${
                      item.confidence === "low" ? "bg-[#FEF9C3]" : "bg-[#FFFDF5]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="text-[11px] text-neutral-600">
                        Qty {item.qty}
                        {item.confidence === "low" && " • Perlu dicek ulang"}
                      </div>
                    </div>
                    <input
                      type="number"
                      value={item.lineTotal}
                      onChange={(e) => {
                        const val = Number(e.target.value || 0);
                        setItems((prev) =>
                          prev.map((it) => (it.id === item.id ? { ...it, lineTotal: val } : it))
                        );
                      }}
                      className="w-24 px-2 py-1 text-right text-xs font-mono font-bold tabular-nums bg-white border-2 border-neutral-900 rounded-md"
                    />
                  </div>
                ))}

                <div className="border-t-2 border-dashed border-neutral-300 pt-2.5 space-y-1.5 text-xs">
                  {fees.map((f) => (
                    <div key={f.id} className="flex justify-between">
                      <span className="text-neutral-700">
                        + {f.label}{" "}
                        <span className="text-[10px] font-bold uppercase text-neutral-500">
                          ({f.allocation})
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-bold">
                        {formatRp(f.amount)}
                      </span>
                    </div>
                  ))}
                  {discounts.map((d) => (
                    <div key={d.id} className="flex justify-between text-emerald-800">
                      <span>- {d.label}</span>
                      <span className="font-mono tabular-nums font-bold">
                        -{formatRp(d.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t-2 border-neutral-900 pt-2.5 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">Total Akhir</span>
                  <span className="text-base font-mono tabular-nums font-extrabold">
                    {formatRp(computedTotal)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setStep(3)}
                className={`w-full py-3 bg-[#FF6B35] text-neutral-900 font-extrabold text-sm ${DESIGN_TOKENS.classes.button}`}
              >
                Lanjut Bagi ke Teman
              </button>
            </div>
          )}

          {/* STEP 3: BAGI ITEM (TAP ORANG -> TAP MENU) */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Sticky Participant Selector */}
              <div className="sticky top-0 z-10 bg-[#FFFDF5] pb-2 pt-0.5 space-y-2 border-b-2 border-dashed border-neutral-300">
                <div className="text-xs font-extrabold uppercase">
                  1. Pilih Orang, lalu Ketuk Menunya
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {participants.map((p) => {
                    const active = selectedPersonId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPersonId(p.id)}
                        className={`px-2.5 py-1.5 text-xs font-extrabold border-2 border-neutral-900 rounded-lg transition-all ${
                          active
                            ? "bg-neutral-900 text-[#FFFDF5]"
                            : "text-neutral-900 shadow-[2px_2px_0px_0px_#171717]"
                        }`}
                        style={!active ? { backgroundColor: p.color } : undefined}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={addParticipant} className="flex gap-2">
                  <input
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    placeholder="Tambah nama teman..."
                    className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-white border-2 border-neutral-900 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-extrabold bg-[#86EFAC] border-2 border-neutral-900 rounded-lg"
                  >
                    + Orang
                  </button>
                </form>
              </div>

              {/* Menu List for Assignment */}
              <div className="space-y-2">
                {items.map((item) => {
                  const assigned = assignments[item.id] || [];
                  const isMine = assigned.includes(selectedPersonId);
                  return (
                    <button
                      key={item.id}
                      onClick={() => toggleItemForSelected(item.id)}
                      className={`w-full text-left p-3 border-2 border-neutral-900 rounded-xl transition-all ${
                        isMine
                          ? "bg-[#EFF6FF] shadow-[2px_2px_0px_0px_#171717]"
                          : "bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-xs">{item.name}</div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {assigned.length > 1 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-extrabold bg-[#93C5FD] border border-neutral-900 rounded">
                              ÷{assigned.length}
                            </span>
                          )}
                          <span className="text-xs font-mono tabular-nums font-extrabold">
                            {formatRp(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {assigned.length === 0 ? (
                          <span className="text-[10px] font-bold text-rose-700 bg-[#FDA4AF] px-1.5 py-0.5 rounded border border-neutral-900">
                            Belum dipilih siapa pun
                          </span>
                        ) : (
                          assigned.map((pid) => {
                            const person = participants.find((p) => p.id === pid);
                            if (!person) return null;
                            return (
                              <span
                                key={pid}
                                className="px-1.5 py-0.5 text-[10px] font-bold border border-neutral-900 rounded"
                                style={{ backgroundColor: person.color }}
                              >
                                {person.name}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Payment Destination Quick Form */}
              <div className={`p-3.5 space-y-2 ${DESIGN_TOKENS.classes.card}`}>
                <div className="text-xs font-extrabold uppercase">Tujuan Transfer Host</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={paymentInfo.bank}
                    onChange={(e) => setPaymentInfo({ ...paymentInfo, bank: e.target.value })}
                    className="px-2 py-1.5 text-xs font-bold border-2 border-neutral-900 rounded-lg"
                    placeholder="Bank"
                  />
                  <input
                    value={paymentInfo.accountNumber}
                    onChange={(e) =>
                      setPaymentInfo({ ...paymentInfo, accountNumber: e.target.value })
                    }
                    className="col-span-2 px-2 py-1.5 text-xs font-mono font-bold border-2 border-neutral-900 rounded-lg"
                    placeholder="Nomor Rekening"
                  />
                </div>
                <input
                  value={paymentInfo.accountName}
                  onChange={(e) => setPaymentInfo({ ...paymentInfo, accountName: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs font-semibold border-2 border-neutral-900 rounded-lg"
                  placeholder="Atas Nama"
                />
              </div>

              {unassignedCount > 0 && (
                <div className="text-xs font-bold text-rose-800 bg-[#FDA4AF] p-2.5 border-2 border-neutral-900 rounded-xl">
                  Masih ada {unassignedCount} menu yang belum di-assign ke peserta.
                </div>
              )}

              <button
                onClick={() => setStep(4)}
                className={`w-full py-3 bg-[#FF6B35] text-neutral-900 font-extrabold text-sm ${DESIGN_TOKENS.classes.button}`}
              >
                Terbitkan Link Tagihan
              </button>
            </div>
          )}

          {/* STEP 4: LINK TAGIHAN (PUBLIC FRIEND VIEW & HOST CONTROL) */}
          {step === 4 && (
            <div className="space-y-4">
              {/* Switcher Demo: Teman vs Host */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F4EFE2] border-2 border-neutral-900 rounded-xl">
                <button
                  onClick={() => setViewMode("friend")}
                  className={`py-1.5 text-xs font-extrabold rounded-lg ${
                    viewMode === "friend" ? "bg-neutral-900 text-[#FFFDF5]" : "text-neutral-700"
                  }`}
                >
                  Tampilan Teman
                </button>
                <button
                  onClick={() => setViewMode("host")}
                  className={`py-1.5 text-xs font-extrabold rounded-lg ${
                    viewMode === "host" ? "bg-neutral-900 text-[#FFFDF5]" : "text-neutral-700"
                  }`}
                >
                  Kontrol Host
                </button>
              </div>

              {/* Header Ringkasan */}
              <div className={`p-3.5 ${DESIGN_TOKENS.classes.card}`}>
                <div className="text-xs font-bold text-neutral-600">{merchantName}</div>
                <div className="text-base font-extrabold mt-0.5">{billTitle}</div>
                <div className="mt-2 pt-2 border-t-2 border-dashed border-neutral-300 flex justify-between items-baseline">
                  <span className="text-xs font-bold text-neutral-600">Total Tagihan</span>
                  <span className="text-lg font-mono tabular-nums font-extrabold">
                    {formatRp(computedTotal)}
                  </span>
                </div>
              </div>

              {/* MODE TEMAN */}
              {viewMode === "friend" && (
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase">Ketuk Namamu Untuk Bayar</div>
                  {splitResults.map((person) => {
                    const isOpen = expandedFriendId === person.id;
                    const badgeStyle =
                      person.status === "PAID"
                        ? "bg-[#86EFAC]"
                        : person.status === "PENDING"
                        ? "bg-[#FDE047]"
                        : "bg-[#FDA4AF]";
                    const badgeLabel =
                      person.status === "PAID"
                        ? "LUNAS"
                        : person.status === "PENDING"
                        ? "MENUNGGU"
                        : "BELUM BAYAR";

                    return (
                      <div key={person.id} className={DESIGN_TOKENS.classes.card}>
                        <button
                          onClick={() => setExpandedFriendId(isOpen ? null : person.id)}
                          className="w-full p-3 flex items-center justify-between gap-2 text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg border-2 border-neutral-900 flex items-center justify-center text-xs font-extrabold shrink-0"
                              style={{ backgroundColor: person.color }}
                            >
                              {person.name.charAt(0)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold truncate">{person.name}</div>
                              <span
                                className={`inline-block px-1.5 py-0.5 text-[10px] font-extrabold border border-neutral-900 rounded ${badgeStyle}`}
                              >
                                {badgeLabel}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-mono tabular-nums font-extrabold">
                              {formatRp(person.finalTotal)}
                            </div>
                            <div className="text-[10px] font-bold text-neutral-500">
                              {isOpen ? "Tutup" : "Lihat rincian"}
                            </div>
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-3 pb-3 pt-2 border-t-2 border-dashed border-neutral-300 space-y-3 text-xs">
                            <div className="space-y-1">
                              {person.lines.map((line) => (
                                <div key={line.id} className="flex justify-between gap-2">
                                  <span className="text-neutral-700">
                                    {line.name}{" "}
                                    {line.sharedBy > 1 && (
                                      <span className="font-mono font-bold text-[10px] bg-[#93C5FD] px-1 rounded border border-neutral-900">
                                        ÷{line.sharedBy}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono tabular-nums font-bold">
                                    {formatRp(line.shareAmount)}
                                  </span>
                                </div>
                              ))}
                              <div className="flex justify-between text-neutral-600 pt-1">
                                <span>Porsi Ongkir &amp; Biaya</span>
                                <span className="font-mono tabular-nums">
                                  +{formatRp(person.fee)}
                                </span>
                              </div>
                              <div className="flex justify-between text-emerald-800">
                                <span>Porsi Voucher Diskon</span>
                                <span className="font-mono tabular-nums">
                                  -{formatRp(person.discount)}
                                </span>
                              </div>
                            </div>

                            {/* Kartu Tujuan Transfer */}
                            <div className="p-2.5 bg-[#F4EFE2] border-2 border-neutral-900 rounded-xl space-y-2">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="font-extrabold">
                                    {paymentInfo.bank} — {paymentInfo.accountNumber}
                                  </div>
                                  <div className="text-[11px] text-neutral-600">
                                    a.n. {paymentInfo.accountName}
                                  </div>
                                </div>
                                {paymentInfo.hasQris && (
                                  <button
                                    onClick={() => setUseOriginalQris((v) => !v)}
                                    className="px-2 py-1 text-[10px] font-bold bg-white border border-neutral-900 rounded"
                                  >
                                    {useOriginalQris ? "QRIS Asli" : "QRIS Auto"}
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  onClick={() => triggerToast("Nomor rekening disalin")}
                                  className="py-1.5 bg-white font-extrabold border-2 border-neutral-900 rounded-lg"
                                >
                                  Salin No. Rek
                                </button>
                                <button
                                  onClick={() =>
                                    triggerToast(`Nominal ${person.finalTotal} disalin`)
                                  }
                                  className="py-1.5 bg-white font-extrabold border-2 border-neutral-900 rounded-lg"
                                >
                                  Salin Nominal
                                </button>
                              </div>
                            </div>

                            {person.status !== "PAID" && (
                              <button
                                onClick={() => {
                                  updateStatus(person.id, "PENDING");
                                  triggerToast("Status diubah ke Menunggu Konfirmasi");
                                }}
                                className={`w-full py-2.5 bg-[#FF6B35] font-extrabold ${DESIGN_TOKENS.classes.button}`}
                              >
                                Saya Sudah Bayar
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* MODE KONTROL HOST */}
              {viewMode === "host" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase">Nada Pengingat WA</span>
                    <div className="flex gap-1">
                      {["formal", "santai", "bercanda"].map((tone) => (
                        <button
                          key={tone}
                          onClick={() => setReminderTone(tone)}
                          className={`px-2 py-0.5 text-[10px] font-extrabold uppercase border-2 border-neutral-900 rounded ${
                            reminderTone === tone ? "bg-neutral-900 text-white" : "bg-white"
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  </div>

                  {splitResults.map((person) => (
                    <div
                      key={person.id}
                      className={`p-3 space-y-2 ${DESIGN_TOKENS.classes.card}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-extrabold">{person.name}</div>
                          <div className="text-xs font-mono tabular-nums font-bold">
                            {formatRp(person.finalTotal)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {person.status !== "PAID" ? (
                            <button
                              onClick={() => updateStatus(person.id, "PAID")}
                              className="px-2.5 py-1 text-[11px] font-extrabold bg-[#86EFAC] border-2 border-neutral-900 rounded-lg"
                            >
                              Tandai Lunas
                            </button>
                          ) : (
                            <button
                              onClick={() => updateStatus(person.id, "UNPAID")}
                              className="px-2.5 py-1 text-[11px] font-bold bg-[#F4EFE2] border-2 border-neutral-900 rounded-lg"
                            >
                              Batal Lunas
                            </button>
                          )}
                        </div>
                      </div>
                      {person.status !== "PAID" && (
                        <button
                          onClick={() => triggerToast(`Draft WA (${reminderTone}) disalin`)}
                          className="w-full py-1.5 text-[11px] font-extrabold bg-[#FDE047] border-2 border-neutral-900 rounded-lg"
                          title={buildWaMessage(person)}
                        >
                          Ingatkan via WA ({reminderTone})
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Bottom Sheet Struk Asli */}
        {showReceiptSheet && (
          <div className="absolute inset-0 bg-neutral-900/50 flex items-end z-20">
            <div className="w-full bg-[#FFFDF5] border-t-2 border-neutral-900 rounded-t-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm">Pratinjau Struk Asli (R2)</span>
                <button
                  onClick={() => setShowReceiptSheet(false)}
                  className="px-2.5 py-1 text-xs font-extrabold bg-white border-2 border-neutral-900 rounded-lg"
                >
                  Tutup
                </button>
              </div>
              <div className="h-56 bg-[#F4EFE2] border-2 border-dashed border-neutral-900 rounded-xl flex items-center justify-center text-xs font-mono text-neutral-600 p-4 text-center">
                [Gambar asli dari Cloudflare R2 dengan dukungan pinch-to-zoom]
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {copiedToast && (
          <div className="absolute bottom-4 left-4 right-4 py-2 px-3 bg-neutral-900 text-[#FFFDF5] text-xs font-bold rounded-xl text-center shadow-lg z-30">
            {copiedToast}
          </div>
        )}
      </div>
    </div>
  );
}
