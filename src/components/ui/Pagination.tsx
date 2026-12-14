import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, totalItems);

  if (totalItems === 0) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E5ECE8] bg-[#FBFDFC] px-5 py-3 text-xs text-[#52665E] sm:flex-row">
      <div className="font-mono tabular-nums">
        Menunjukkan {startIdx}–{endIdx} daripada {totalItems} rekod
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] bg-white px-2.5 py-1.5 font-medium text-[#293B34] hover:bg-[#F3F7F5] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Sebelum</span>
        </button>

        <span className="px-2 font-mono font-semibold text-[#0B3B2E] tabular-nums">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] bg-white px-2.5 py-1.5 font-medium text-[#293B34] hover:bg-[#F3F7F5] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
        >
          <span>Seterusnya</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
