"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession } from "../lib/session";

type Role = "Admin" | "User" | null;

type DepartmentItem = {
  id: number;
  name: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE!;

export default function DepartmentsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [departmentName, setDepartmentName] = useState("");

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
    if (token) loadDepartments();
  }, [token]);

  const loadDepartments = async () => {
    const res = await fetch(`${API_BASE}/api/departments`, { headers });
    if (res.ok) {
      const data = await res.json();
      setDepartments(data);
    }
  };

  const handleCreate = async () => {
    if (!departmentName.trim()) return;
    const res = await fetch(`${API_BASE}/api/departments`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: departmentName.trim() }),
    });
    if (!res.ok) {
      alert("Gagal membuat departemen");
      return;
    }
    setDepartmentName("");
    loadDepartments();
  };

  const handleUpdate = async (id: number, currentName: string) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const newName = prompt("Ubah nama departemen", currentName);
    if (!newName) return;
    const res = await fetch(`${API_BASE}/api/departments/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ name: newName.trim() }),
    });
    if (!res.ok) {
      alert("Gagal update departemen");
      return;
    }
    loadDepartments();
  };

  const handleDelete = async (id: number) => {
    if (role !== "Admin") {
      alert("Akses ditolak: Hanya Admin yang dapat melakukan aksi ini.");
      return;
    }
    const ok = confirm("Hapus departemen ini?");
    if (!ok) return;
    const res = await fetch(`${API_BASE}/api/departments/${id}`, { method: "DELETE", headers });
    if (!res.ok) {
      alert("Gagal menghapus departemen");
      return;
    }
    loadDepartments();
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
            <p className="text-sm font-semibold text-slate-900">Departments</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-slate-100 px-3 py-1">{role}</span>
          <button onClick={() => router.replace("/employees")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Employees</button>
          <button onClick={() => router.replace("/spendings")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Spendings</button>
          <button onClick={() => router.replace("/reports")} className="rounded-lg border border-slate-200 px-3 py-2 hover:border-sky-300 hover:text-sky-700">Report</button>
          <button onClick={handleLogout} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 hover:bg-rose-100">Keluar</button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Tabel departemen</p>
              <h3 className="text-lg font-semibold text-slate-900">Daftar departemen aktif</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Update/Delete hanya Admin</span>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex-1">
              <label className="text-xs font-semibold text-slate-600">Nama departemen</label>
              <input
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200"
                placeholder="Contoh: Finance"
              />
            </div>
            <button
              onClick={handleCreate}
              className="w-full md:w-auto rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
            >
              Simpan
            </button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{dept.name}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">
                      <button
                        onClick={() => handleUpdate(dept.id, dept.name)}
                        className="mr-2 rounded-full border border-slate-200 px-3 py-1 hover:border-amber-300 hover:text-amber-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(dept.id)}
                        className="rounded-full border border-slate-200 px-3 py-1 hover:border-rose-300 hover:text-rose-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {departments.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-slate-500">
                      Belum ada data departemen.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
