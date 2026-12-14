import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface PdfExportOptions {
  title: string;
  subtitle?: string;
  schoolName?: string;
  summaryItems?: { label: string; value: string }[];
  columns: string[];
  rows: (string | number)[][];
  filename: string;
  orientation?: 'portrait' | 'landscape';
}

export function exportToPDF({
  title,
  subtitle,
  schoolName = 'SK Sri Pulai Perdana · SISTEM e-TASMIK',
  summaryItems,
  columns,
  rows,
  filename,
  orientation = 'landscape',
}: PdfExportOptions): void {
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark Green Header Banner
  doc.setFillColor(11, 59, 46);
  doc.rect(0, 0, pageWidth, 27, 'F');

  // Gold accent strip
  doc.setFillColor(197, 155, 39);
  doc.rect(0, 27, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(schoolName, 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(235, 224, 185);
  doc.text(title, 14, 18.5);

  const nowStr = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.setFontSize(8.5);
  doc.setTextColor(220, 232, 226);
  doc.text(`Dijana: ${nowStr}`, pageWidth - 14, 18.5, { align: 'right' });

  let startY = 35;

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(55, 75, 68);
    doc.text(subtitle, 14, startY);
    startY += 6;
  }

  if (summaryItems && summaryItems.length > 0) {
    const colW = (pageWidth - 28) / Math.min(summaryItems.length, 4);
    summaryItems.slice(0, 4).forEach((item, idx) => {
      const x = 14 + idx * colW;
      doc.setFillColor(246, 248, 247);
      doc.setDrawColor(218, 227, 223);
      doc.roundedRect(x, startY, colW - 3, 14, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(92, 112, 104);
      doc.text(item.label, x + 3, startY + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(11, 59, 46);
      doc.text(item.value, x + 3, startY + 11);
    });
    startY += 19;
  }

  autoTable(doc, {
    startY,
    head: [columns],
    body: rows.map((row) => row.map((cell) => String(cell))),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: [24, 38, 33],
      lineColor: [224, 231, 228],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [11, 59, 46],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 249],
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(120, 134, 129);
      doc.text(
        `Halaman ${data.pageNumber} daripada ${pageCount}`,
        pageWidth - 14,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'right' }
      );
      doc.text(
        `${schoolName} · Sistem Pengurusan dan Pemantauan Tasmik Bacaan al-Quran`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export interface ExcelExportOptions {
  sheetName: string;
  title?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  summaryRows?: { label: string; value: string | number }[];
}

export function exportToExcel({
  sheetName,
  title,
  headers,
  rows,
  filename,
  summaryRows,
}: ExcelExportOptions): void {
  const wb = XLSX.utils.book_new();

  const sheetData: (string | number)[][] = [];
  if (title) {
    sheetData.push(['SK Sri Pulai Perdana · SISTEM e-TASMIK']);
    sheetData.push([title]);
    sheetData.push([`Tarikh Dijana: ${new Date().toLocaleDateString('ms-MY')}`]);
    sheetData.push([]);
  }
  sheetData.push(headers);
  rows.forEach((r) => sheetData.push(r));

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  const colWidths = headers.map((header, colIdx) => {
    const maxDataLen = rows.reduce((max, r) => {
      const val = r[colIdx] !== undefined && r[colIdx] !== null ? String(r[colIdx]) : '';
      return Math.max(max, val.length);
    }, header.length);
    return { wch: Math.min(Math.max(maxDataLen + 4, 12), 46) };
  });
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));

  if (summaryRows && summaryRows.length > 0) {
    const summaryData: (string | number)[][] = [
      ['Ringkasan Laporan', 'Nilai'],
      ...summaryRows.map((item) => [item.label, item.value]),
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 32 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');
  }

  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}
