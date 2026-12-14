import { AlertCircle, CheckCircle2, Clock, RotateCcw, Sparkles } from 'lucide-react';
import { AssessmentGrade, TasmiqReadingStatus } from '../../types/tasmik';

export function TasmikStatusText({ status }: { status: TasmiqReadingStatus }) {
  if (status === TasmiqReadingStatus.SELESAI_MENGUASAI) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156C47] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Selesai dan menguasai</span>
      </span>
    );
  }
  if (status === TasmiqReadingStatus.SELESAI_PEMBETULAN) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B2E] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C59B27]" />
        <span>Selesai dengan pembetulan</span>
      </span>
    );
  }
  if (status === TasmiqReadingStatus.PERLU_MENGULANG) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B42318] whitespace-nowrap">
        <RotateCcw className="h-3.5 w-3.5 shrink-0" />
        <span>Perlu mengulang</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A16D0A] whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>Belum selesai</span>
    </span>
  );
}

export function AssessmentGradeText({ grade }: { grade: AssessmentGrade }) {
  if (grade === AssessmentGrade.CEMERLANG) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156C47] whitespace-nowrap">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C59B27]" />
        <span>Cemerlang</span>
      </span>
    );
  }
  if (grade === AssessmentGrade.BAIK) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B2E] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Baik</span>
      </span>
    );
  }
  if (grade === AssessmentGrade.MEMUASKAN) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A16D0A] whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Memuaskan</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B42318] whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>Perlu bimbingan</span>
    </span>
  );
}

export function GeneralStatusText({ status }: { status: string }) {
  if (status === 'Aktif') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156C47] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Aktif</span>
      </span>
    );
  }
  if (status === 'Perlu Bimbingan') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A16D0A] whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Perlu Bimbingan</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64746E] whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
