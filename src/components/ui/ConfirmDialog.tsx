import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Padam Rekod',
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-[#394B44]">{description}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E6ECE9] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[#D4DFD9] bg-white px-4 py-2 text-sm font-medium text-[#394B44] transition-colors hover:bg-[#F4F7F5] whitespace-nowrap shrink-0"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
