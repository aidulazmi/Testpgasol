"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession } from "../lib/session";

type Role = "Admin" | "User" | null;

type CombinedRow = {
  spendingId: number;
  employeeId: number;
  employeeName: string;
  departmentId: number;
  departmentName: string;
  spendingDate: string;
  spendingAmount: number;
};

type EmployeeItem = { id: number; name: string; departmentId: number | null; departmentName: string };
type DepartmentItem = { id: number; name: string };

const API_BASE = process.env.NEXT_PUBLIC_API_BASE!;

export default function SpendingsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [combined, setCombined] = useState<CombinedRow[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);

  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [spendingDate, setSpendingDate] = useState("");
  const [spendingValue, setSpendingValue] = useState("0");
  const [search, setSearch] = useState("");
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
    if (token) {
      loadData();
      loadEmployees();
      loadDepartments();
    }
  }, [token]);

  const loadData = async () => {
    const res = await fetch(`${API_BASE}/api/combined`, { headers });
    if (res.ok) {
      const data = await res.json();
      setCombined(data);
    }
  };

  const loadEmployees = async () => {
    const res = await fetch(`${API_BASE}/api/employees`, { headers });
    if (res.ok) {
      const data = await res.json();
      setEmployees(data);
    }
  };

  const loadDepartments = async () => {
    const res = await fetch(`${API_BASE}/api/departments`, { headers });
    if (res.ok) {
      const data = await res.json();
      setDepartments(data);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [search, combined.length]);

  useEffect(() => {
    if (!employeeId) {
      setDepartmentId("");
      return;
    }
    const emp = employees.find((e) => String(e.id) === employeeId);
    if (emp?.departmentId) {
      setDepartmentId(String(emp.departmentId));
    } else {
      setDepartmentId("");
    }
  }, [employeeId, employees]);

  const filteredCombined = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return combined;
    return combined.filter((row) =>
      row.employeeName.toLowerCase().includes(term) || row.departmentName.toLowerCase().includes(term)
    );
  }, [combined, search]);

  const pagedCombined = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredCombined.slice(start, end);
  }, [filteredCombined, page]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredCombined.length / pageSize)),
    [filteredCombined.length]
  );

  const handleCreate = async () => {
    if (!employeeId || !departmentId || !spendingDate) return;
    const res = await fetch(`${API_BASE}/api/spendings`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        employeeId: Number(employeeId),
        departmentId: Number(departmentId),
        amount: Number(spendingValue || 0),
        spendingDate,
      }),
    });
    if (!res.ok) {
      alert("Gagal membuat pengeluaran");
      return;
    }
    setEmployeeId("");
    setDepartmentId("");
    setSpendingDate("");
    setSpendingValue("0");
    loadData();
  };

  const handleUpdate = async (row: CombinedRow) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const amountInput = prompt("Ubah nilai pengeluaran", String(row.spendingAmount));
    if (amountInput === null) return;
    const dateInput = prompt("Ubah tanggal (yyyy-mm-dd)", row.spendingDate);
    if (!dateInput) return;
    const res = await fetch(`${API_BASE}/api/spendings/${row.spendingId}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        employeeId: row.employeeId,
        departmentId: row.departmentId,
        amount: Number(amountInput),
        spendingDate: dateInput,
      }),
    });
    if (!res.ok) {
      alert("Gagal update pengeluaran");
      return;
    }
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const ok = confirm("Hapus pengeluaran ini?");
    if (!ok) return;
    const res = await fetch(`${API_BASE}/api/spendings/${id}`, { method: "DELETE", headers });
    if (!res.ok) {
      alert("Gagal menghapus");
      return;
    }
    loadData();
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
            <p className="text-sm font-semibold text-slate-900">Spendings</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-slate-100 px-3 py-1">{role}</span>
          <button onClick={() => router.replace("/employees")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Employees</button>
          <button onClick={() => router.replace("/departments")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Departemen</button>
          <button onClick={() => router.replace("/reports")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Report</button>
          <button onClick={handleLogout} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 hover:bg-rose-100">Keluar</button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Tabel pengeluaran</p>
              <h3 className="text-lg font-semibold text-slate-900">Karyawan, departemen, dan nilai</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Update/Delete hanya Admin</span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Karyawan</label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                <option value="">Pilih karyawan</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} {emp.departmentName ? `- ${emp.departmentName}` : ""} (ID {emp.id})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Departemen (otomatis dari karyawan)</label>
              <select
                value={departmentId}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
              >
                <option value="">Pilih karyawan dulu</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} (ID {dept.id})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">Departemen terkunci mengikuti pilihan karyawan.</p>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Tanggal</label>
              <input
                type="date"
                value={spendingDate}
                onChange={(e) => setSpendingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Nilai</label>
              <input
                type="number"
                step="0.01"
                value={spendingValue}
                onChange={(e) => setSpendingValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>
            <div className="md:col-span-2">
              <button
                onClick={handleCreate}
                className="w-full rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
              >
                Simpan pengeluaran
              </button>
              <p className="mt-1 text-[11px] text-slate-500">User hanya bisa create & read; update/delete hanya Admin.</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <p className="text-sm font-semibold text-slate-700">Filter pengeluaran</p>
              <div className="flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-end">
                <div className="w-full md:w-72">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="Cari nama karyawan atau departemen..."
                  />
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-sky-300 hover:text-sky-700"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama karyawan</th>
                  <th className="px-4 py-3">Departemen</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Nilai</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedCombined.map((row) => (
                  <tr key={row.spendingId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{row.employeeName}</td>
                    <td className="px-4 py-3 text-slate-600">{row.departmentName} (ID {row.departmentId})</td>
                    <td className="px-4 py-3 text-slate-500">{row.spendingDate}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.spendingAmount.toLocaleString("id-ID")}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">
                      <button
                        onClick={() => handleUpdate(row)}
                        className="mr-2 rounded-full border border-slate-200 px-3 py-1 hover:border-amber-300 hover:text-amber-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(row.spendingId)}
                        className="rounded-full border border-slate-200 px-3 py-1 hover:border-rose-300 hover:text-rose-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredCombined.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      Belum ada data.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredCombined.length > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>
                Menampilkan {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filteredCombined.length)} dari {filteredCombined.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-xs font-semibold text-slate-500">
                  Hal {page} / {totalPages}
                </span>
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
