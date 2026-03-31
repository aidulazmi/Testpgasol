"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession } from "../lib/session";

type Role = "Admin" | "User" | null;

type EmployeeItem = {
  id: number;
  name: string;
  departmentId: number | null;
  departmentName: string;
};

type DepartmentItem = { id: number; name: string };

const API_BASE = process.env.NEXT_PUBLIC_API_BASE!;

export default function EmployeesPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [employeeName, setEmployeeName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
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
      loadEmployees();
      loadDepartments();
    }
  }, [token]);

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
  }, [employees.length]);

  const filteredEmployees = useMemo(() => {
    const term = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesTerm =
        term === "" || emp.name.toLowerCase().includes(term) || emp.departmentName.toLowerCase().includes(term);
      const matchesDept = !departmentFilter || String(emp.departmentId ?? "") === departmentFilter;
      return matchesTerm && matchesDept;
    });
  }, [employees, search, departmentFilter]);

  const pagedEmployees = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredEmployees.slice(start, end);
  }, [filteredEmployees, page]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredEmployees.length / pageSize)),
    [filteredEmployees.length]
  );

  const handleCreate = async () => {
    if (!employeeName.trim() || !departmentId) return;
    const res = await fetch(`${API_BASE}/api/employees`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: employeeName.trim(), departmentId: Number(departmentId) }),
    });
    if (res.status === 403) {
      alert("Sesi kadaluarsa/akses ditolak. Silakan login ulang.");
      clearSession();
      router.replace("/login");
      return;
    }
    if (!res.ok) {
      alert("Gagal membuat karyawan");
      return;
    }
    setEmployeeName("");
    setDepartmentId("");
    loadEmployees();
  };

  const handleUpdate = async (id: number, currentName: string, currentDeptId: number) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const newName = prompt("Ubah nama karyawan", currentName);
    if (!newName) return;
    const newDept = prompt("Ubah ID departemen", String(currentDeptId));
    if (!newDept) return;
    const res = await fetch(`${API_BASE}/api/employees/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ name: newName.trim(), departmentId: Number(newDept) }),
    });
    if (!res.ok) {
      alert("Gagal update karyawan");
      return;
    }
    loadEmployees();
  };

  const handleDelete = async (id: number) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const ok = confirm("Hapus karyawan ini?");
    if (!ok) return;
    const res = await fetch(`${API_BASE}/api/employees/${id}`, { method: "DELETE", headers });
    if (!res.ok) {
      alert("Gagal menghapus karyawan");
      return;
    }
    loadEmployees();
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
            <p className="text-sm font-semibold text-slate-900">Employees</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-slate-100 px-3 py-1">{role}</span>
          <button onClick={() => router.replace("/departments")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Departemen</button>
          <button onClick={() => router.replace("/spendings")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Spendings</button>
          <button onClick={() => router.replace("/reports")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Report</button>
          <button onClick={handleLogout} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 hover:bg-rose-100">Keluar</button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Tabel karyawan</p>
              <h3 className="text-lg font-semibold text-slate-900">Daftar karyawan & departemen</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Update/Delete hanya Admin</span>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex-1">
              <label className="text-xs font-semibold text-slate-600">Nama karyawan</label>
              <input
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                placeholder="Nama"
              />
            </div>
            <div className="w-full md:w-48">
              <label className="text-xs font-semibold text-slate-600">Departemen</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                <option value="">Pilih departemen</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} (ID {dept.id})
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleCreate}
              className="w-full md:w-auto rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Simpan
            </button>
          </div>

          <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <p className="text-sm font-semibold text-slate-700">Filter data karyawan</p>
              <div className="flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-end">
                <div className="w-full md:w-64">
                  <input
                    value={search}
                    onChange={(e) => {
                      const term = e.target.value;
                      setSearch(term);
                      setPage(1);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="Cari nama atau departemen..."
                  />
                </div>
                <div className="w-full md:w-52">
                  <select
                    value={departmentFilter}
                    onChange={(e) => {
                      setDepartmentFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                  >
                    <option value="">Semua departemen</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id.toString()}>
                        {dept.name} (ID {dept.id})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                    setDepartmentFilter("");
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-sky-300 hover:text-sky-700"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Departemen</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{emp.name}</td>
                    <td className="px-4 py-3 text-slate-600">{emp.departmentName} (ID {emp.departmentId})</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">
                      <button
                        onClick={() => handleUpdate(emp.id, emp.name, emp.departmentId ?? 0)}
                        className="mr-2 rounded-full border border-slate-200 px-3 py-1 hover:border-amber-300 hover:text-amber-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(emp.id)}
                        className="rounded-full border border-slate-200 px-3 py-1 hover:border-rose-300 hover:text-rose-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                      Belum ada data karyawan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredEmployees.length > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>
                Menampilkan {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filteredEmployees.length)} dari {filteredEmployees.length}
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
