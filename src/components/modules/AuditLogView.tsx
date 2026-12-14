import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Pagination } from '../ui/Pagination';

export function AuditLogView() {
  const { auditLogs } = useTasmik();
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (filterAction !== 'all' && log.action !== filterAction) return false;
      if (q) {
        return (
          log.actorName.toLowerCase().includes(q) ||
          log.module.toLowerCase().includes(q) ||
          log.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, search, filterAction]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
          Rekod Audit Sistem
        </h1>
        <p className="mt-1 text-sm text-[#52665E]">
          Jejak aktiviti penting penambahan, pengemaskinian, pemadaman dan log masuk pengguna.
        </p>
      </div>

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
            placeholder="Cari pelaku, modul atau catatan audit..."
            className="w-full rounded-lg border border-[#D4DFD9] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <select
          value={filterAction}
          onChange={(e) => {
            setFilterAction(e.target.value);
            setPage(1);
          }}
          aria-label="Tapis tindakan audit"
          className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
        >
          <option value="all">Semua Tindakan</option>
          <option value="TAMBAH">TAMBAH</option>
          <option value="KEMAS KINI">KEMAS KINI</option>
          <option value="PADAM">PADAM</option>
          <option value="LOG MASUK">LOG MASUK</option>
          <option value="TETAPAN">TETAPAN</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3.5 whitespace-nowrap">Masa</th>
                <th className="px-4 py-3.5">Pengguna</th>
                <th className="px-4 py-3.5">Tindakan</th>
                <th className="px-4 py-3.5">Modul</th>
                <th className="px-5 py-3.5">Ringkasan Aktiviti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginated.map((log) => (
                <tr key={log.id} className="hover:bg-[#F9FBFA]">
                  <td className="px-5 py-3 font-mono text-[#465B53] tabular-nums whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#111C18]">{log.actorName}</div>
                    <div className="text-[11px] text-[#60756D]">{log.actorRole}</div>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0B3B2E]">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-[#3F534B] whitespace-nowrap">{log.module}</td>
                  <td className="px-5 py-3 text-[#243730]">{log.summary}</td>
                </tr>
              ))}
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
    </div>
  );
}
