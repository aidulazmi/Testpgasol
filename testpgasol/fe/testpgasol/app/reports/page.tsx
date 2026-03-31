"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession } from "../lib/session";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE!;

type Role = "Admin" | "User" | null;

type CombinedRow = {
  spendingId: number;
  employeeName: string;
  departmentName: string;
  spendingDate: string;
  spendingAmount: number;
};

type ValuePreset = {
  label: string;
  min: number;
  max: number;
};

const VALUE_PRESETS: ValuePreset[] = [
  { label: "Semua", min: 0, max: Number.MAX_SAFE_INTEGER },
  { label: "< 1.000", min: 0, max: 999 },
  { label: "1.000 - 5.000", min: 1000, max: 5000 },
  { label: "5.000 - 10.000", min: 5000, max: 10000 },
  { label: "> 10.000", min: 10001, max: Number.MAX_SAFE_INTEGER }
];

export default function SpendingReportPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [data, setData] = useState<CombinedRow[]>([]);
  const [year, setYear] = useState<string>("all");
  const [month, setMonth] = useState<string>("all");
  const [minValue, setMinValue] = useState<number>(0);
  const [maxValue, setMaxValue] = useState<number>(0);
  const [presetLabel, setPresetLabel] = useState<string>(VALUE_PRESETS[0].label);
  const [sliderMax, setSliderMax] = useState<number>(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const headers = useMemo(() => {
    const base: Record<string, string> = { "Content-Type": "application/json" };
    if (token) base.Authorization = `Bearer ${token}`;
    return base;
  }, [token]);

  useEffect(() => {
    const session = getSession();
    if (!session.token) {
      router.replace("/login");
      return;
    }
    setToken(session.token);
    setRole(session.role);
  }, [router]);

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  const loadData = async () => {
    const res = await fetch(`${API_BASE}/api/combined`, { headers });
    if (res.ok) {
      const json = await res.json();
      const mapped: CombinedRow[] = json.map((row: any) => ({
        spendingId: row.spendingId,
        employeeName: row.employeeName,
        departmentName: row.departmentName,
        spendingDate: row.spendingDate,
        spendingAmount: row.spendingAmount,
      }));
      setData(mapped);
      const maxVal = mapped.reduce((m, r) => Math.max(m, r.spendingAmount), 0);
      setMaxValue(maxVal);
      setSliderMax(maxVal || 10000);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [year, month, minValue, maxValue, data.length]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const list: number[] = [];
    for (let y = 2020; y <= current; y++) list.push(y);
    return list;
  }, []);

  const filtered = useMemo(() => {
    return data.filter((row) => {
      const d = new Date(row.spendingDate);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const withinYear = year === "all" || y === Number(year);
      const withinMonth = month === "all" || m === Number(month);
      const withinValue = row.spendingAmount >= minValue && row.spendingAmount <= maxValue;
      return withinYear && withinMonth && withinValue;
    });
  }, [data, year, month, minValue, maxValue]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filtered.slice(start, end);
  }, [filtered, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filtered.length / pageSize)), [filtered.length]);
  const totalValue = useMemo(() => filtered.reduce((sum, r) => sum + r.spendingAmount, 0), [filtered]);

  const applyPreset = (label: string) => {
    const preset = VALUE_PRESETS.find((p) => p.label === label) ?? VALUE_PRESETS[0];
    setPresetLabel(label);
    setMinValue(preset.min);
    setMaxValue(preset.max === Number.MAX_SAFE_INTEGER ? sliderMax : preset.max);
  };

  const handleExportXlsx = async () => {
    const XLSX = await import("xlsx");
    const rows = filtered.map((r) => ({
      Date: r.spendingDate,
      Employee: r.employeeName,
      Department: r.departmentName,
      Value: r.spendingAmount,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spending-report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF();
    autoTable(doc, {
      head: [["Tanggal", "Karyawan", "Departemen", "Nilai"]],
      body: filtered.map((r) => [r.spendingDate, r.employeeName, r.departmentName, r.spendingAmount.toLocaleString("id-ID")]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
    });
    doc.save("spending-report.pdf");
  };

  const handleLogout = () => {
    clearSession();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-indigo-50 text-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400" />
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Pgasol</p>
            <p className="text-sm font-semibold text-slate-900">Spending Report</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-slate-100 px-3 py-1">{role}</span>
          <button onClick={() => router.replace("/employees")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Employees</button>
          <button onClick={() => router.replace("/departments")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Departemen</button>
          <button onClick={() => router.replace("/spendings")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Spendings</button>
          <button onClick={handleLogout} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 hover:bg-rose-100">Keluar</button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Laporan pengeluaran</p>
              <h3 className="text-lg font-semibold text-slate-900">Periode 2020 - Saat Ini</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={handleExportXlsx} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700">
                Export Excel
              </button>
              <button onClick={handleExportPdf} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700">
                Export PDF
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Tahun</label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                <option value="all">Semua</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Bulan</label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                <option value="all">Semua</option>
                {[
                  "Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"
                ].map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Preset nilai (dropdown)</label>
              <select
                value={presetLabel}
                onChange={(e) => applyPreset(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                {VALUE_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Slider batas maksimal</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={sliderMax || 1}
                  value={Math.min(maxValue, sliderMax || 1)}
                  onChange={(e) => setMaxValue(Number(e.target.value))}
                  className="flex-1 accent-sky-500"
                />
                <span className="w-16 text-right text-xs text-slate-600">{Math.min(maxValue, sliderMax || 1).toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Nilai minimum</label>
              <input
                type="number"
                value={minValue}
                onChange={(e) => setMinValue(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Nilai maksimum</label>
              <input
                type="number"
                value={maxValue}
                onChange={(e) => setMaxValue(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>Total baris: {filtered.length}</span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Jumlah nilai: {totalValue.toLocaleString("id-ID")}</span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Karyawan</th>
                  <th className="px-4 py-3">Departemen</th>
                  <th className="px-4 py-3">Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((row) => (
                  <tr key={row.spendingId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600">{row.spendingDate}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{row.employeeName}</td>
                    <td className="px-4 py-3 text-slate-600">{row.departmentName}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.spendingAmount.toLocaleString("id-ID")}</td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-500">Tidak ada data pada filter ini.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>
                Menampilkan {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filtered.length)} dari {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-xs font-semibold text-slate-500">Hal {page} / {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
