import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Role, UserAccount } from '../../types/tasmik';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { GeneralStatusText } from '../ui/StatusText';

interface UserFormState {
  nama: string;
  emel: string;
  role: Role;
  kataLaluan: string;
  noTelefon: string;
  status: 'Aktif' | 'Tidak Aktif';
  linkedEntityId: string;
}

const DEFAULT_PASSWORD_BY_ROLE: Record<Role, string> = {
  [Role.ADMIN]: 'tasmik1',
  [Role.TEACHER]: 'tasmik2',
  [Role.STUDENT]: 'tasmik3',
};

const EMPTY_FORM: UserFormState = {
  nama: '',
  emel: '',
  role: Role.TEACHER,
  kataLaluan: DEFAULT_PASSWORD_BY_ROLE[Role.TEACHER],
  noTelefon: '',
  status: 'Aktif',
  linkedEntityId: '',
};

export function PenggunaView() {
  const {
    currentUser,
    users,
    teachers,
    students,
    addUser,
    updateUser,
    deleteUser,
  } = useTasmik();

  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [deletingUser, setDeletingUser] = useState<UserAccount | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filterRole !== 'all' && u.role !== filterRole) return false;
      if (q) {
        return u.nama.toLowerCase().includes(q) || u.emel.toLowerCase().includes(q);
      }
      return true;
    });
  }, [users, search, filterRole]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u: UserAccount) => {
    setEditingId(u.id);
    setForm({
      nama: u.nama,
      emel: u.emel,
      role: u.role,
      kataLaluan: u.kataLaluan,
      noTelefon: u.noTelefon,
      status: u.status,
      linkedEntityId: u.linkedEntityId || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.emel.trim()) return;
    if (editingId) {
      updateUser(editingId, form);
    } else {
      addUser(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            Pengurusan Pengguna &amp; Peranan (RBAC)
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Urus akaun Pentadbir (`admin`), Guru (`teacher`) dan Murid (`student`) secara berpusat.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 text-[#E6C567]" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5E0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama pengguna atau emel..."
            className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-9 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5F3] p-1">
          {[
            { id: 'all', label: 'Semua' },
            { id: Role.ADMIN, label: 'Pentadbir' },
            { id: Role.TEACHER, label: 'Guru' },
            { id: Role.STUDENT, label: 'Murid' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFilterRole(item.id);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filterRole === item.id
                  ? 'bg-white font-semibold text-[#0B3B2E] shadow-xs'
                  : 'text-[#52665E] hover:text-[#0B3B2E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3.5">Nama Pengguna</th>
                <th className="px-4 py-3.5">Emel &amp; Telefon</th>
                <th className="px-4 py-3.5">Peranan</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Log Masuk Terakhir</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginated.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-[#F9FBFA]">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#111C18]">
                        {u.nama}
                        {isSelf && (
                          <span className="ml-2 font-medium text-[#9A7417]">(Akaun Anda)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-[#2D4039]">{u.emel}</div>
                      <div className="font-mono text-[11px] text-[#60756D]">{u.noTelefon}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B3B2E]">
                        {u.role === Role.ADMIN ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-[#C59B27]" />
                        ) : u.role === Role.TEACHER ? (
                          <UserCheck className="h-3.5 w-3.5 text-[#0B3B2E]" />
                        ) : (
                          <GraduationCap className="h-3.5 w-3.5 text-[#4B6058]" />
                        )}
                        <span>
                          {u.role === Role.ADMIN
                            ? 'Pentadbir (admin)'
                            : u.role === Role.TEACHER
                            ? 'Guru (teacher)'
                            : 'Murid (student)'}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[#52665E] tabular-nums whitespace-nowrap">
                      {u.terakhirLogMasuk}
                    </td>
                    <td className="px-4 py-3.5">
                      <GeneralStatusText status={u.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Kemas Kini"
                          className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeletingUser(u)}
                          title="Padam"
                          className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Kemas Kini Akaun Pengguna' : 'Tambah Akaun Pengguna'}
        subtitle="Pengguna tidak dibenarkan menaikkan peranan sendiri."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Nama Penuh</label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Emel</label>
              <input
                type="email"
                required
                value={form.emel}
                onChange={(e) => setForm({ ...form, emel: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">No. Telefon</label>
              <input
                type="text"
                required
                value={form.noTelefon}
                onChange={(e) => setForm({ ...form, noTelefon: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Peranan</label>
              <select
                disabled={editingId === currentUser?.id}
                value={form.role}
                onChange={(e) => {
                  const nextRole = e.target.value as Role;
                  const isDefaultPass = Object.values(DEFAULT_PASSWORD_BY_ROLE).includes(
                    form.kataLaluan
                  );
                  setForm({
                    ...form,
                    role: nextRole,
                    kataLaluan:
                      !editingId && isDefaultPass
                        ? DEFAULT_PASSWORD_BY_ROLE[nextRole]
                        : form.kataLaluan,
                  });
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E] disabled:bg-[#F5F8F6]"
              >
                <option value={Role.ADMIN}>Pentadbir (admin)</option>
                <option value={Role.TEACHER}>Guru (teacher)</option>
                <option value={Role.STUDENT}>Murid (student)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'Aktif' | 'Tidak Aktif' })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              >
                <option value="Aktif">Aktif</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Kata Laluan</label>
              <input
                type="text"
                required
                value={form.kataLaluan}
                onChange={(e) => setForm({ ...form, kataLaluan: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                Pautan Profil (Guru / Murid)
              </label>
              <select
                value={form.linkedEntityId}
                onChange={(e) => setForm({ ...form, linkedEntityId: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              >
                <option value="">Tiada pautan</option>
                {form.role === Role.TEACHER &&
                  teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                {form.role === Role.STUDENT &&
                  students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#E6ECE9] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D4DFD9] px-4 py-2 text-sm font-medium text-[#394B44]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B3B2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F4C3A]"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambah Pengguna'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => deletingUser && deleteUser(deletingUser.id)}
        title="Padam Akaun Pengguna?"
        description={`Adakah anda pasti mahu memadam akaun "${deletingUser?.nama}"?`}
      />
    </div>
  );
}
