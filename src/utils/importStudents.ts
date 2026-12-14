import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { PRIMARY_YEAR_LEVELS, ReadingCategory } from '../types/tasmik';

export interface ParsedImportStudentRow {
  rowKey: string;
  selected: boolean;
  nama: string;
  className: string;
  tahunTingkatan: string;
  noPengenalan: string;
  tahapBacaan: ReadingCategory;
  iqraSemasa: number;
  juzukSemasa: number;
  mukaSuratSemasa: number;
}

function normalizeHeaderKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function normalizeYearLevel(raw: string, fallbackClass = ''): string {
  const combined = `${raw} ${fallbackClass}`.toLowerCase();
  if (combined.includes('pra')) return 'Prasekolah';
  const match = combined.match(/(?:tahun|thn|t)?\s*([1-6])\b/);
  if (match) {
    return `Tahun ${match[1]}`;
  }
  const exact = PRIMARY_YEAR_LEVELS.find(
    (y) => y.toLowerCase() === raw.trim().toLowerCase()
  );
  return exact || 'Tahun 1';
}

function parseReadingStage(
  tahapRaw: string,
  levelRaw: string,
  pageRaw: string
): {
  tahapBacaan: ReadingCategory;
  iqraSemasa: number;
  juzukSemasa: number;
  mukaSuratSemasa: number;
} {
  const combined = `${tahapRaw} ${levelRaw}`.toLowerCase();
  const numMatch = `${levelRaw} ${tahapRaw}`.match(/\d+/);
  const numVal = numMatch ? Number(numMatch[0]) : 1;
  const pageMatch = pageRaw.match(/\d+/);
  const pageVal = pageMatch ? Math.max(1, Number(pageMatch[0])) : 1;

  if (
    combined.includes('quran') ||
    combined.includes('al-quran') ||
    combined.includes('juz')
  ) {
    return {
      tahapBacaan: 'Al-Quran',
      iqraSemasa: 1,
      juzukSemasa: Math.min(30, Math.max(1, numVal)),
      mukaSuratSemasa: pageVal,
    };
  }

  return {
    tahapBacaan: 'Iqra',
    iqraSemasa: Math.min(6, Math.max(1, numVal)),
    juzukSemasa: 1,
    mukaSuratSemasa: pageVal,
  };
}

function isLikelyHeaderRow(cells: string[]): boolean {
  const joined = cells.map((c) => c.toLowerCase()).join(' ');
  return (
    joined.includes('nama') ||
    joined.includes('murid') ||
    joined.includes('pelajar') ||
    joined.includes('student')
  ) && (
    joined.includes('kelas') ||
    joined.includes('tahun') ||
    joined.includes('no') ||
    joined.includes('tahap') ||
    joined.includes('iqra') ||
    joined.includes('juzuk') ||
    cells.every((c) =>
      /^(bil|no|nama|nama murid|nama penuh|kelas|tahun|tahap|iqra|juzuk|muka surat|no\.? ic|no\.? kp|no\.? pengenalan)$/i.test(
        c.trim()
      )
    )
  );
}

function rowsMatrixToParsedStudents(matrix: string[][]): ParsedImportStudentRow[] {
  const cleanedMatrix = matrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (cleanedMatrix.length === 0) return [];

  // Check if first non-empty row is a header row
  const firstRow = cleanedMatrix[0];
  const hasHeader = isLikelyHeaderRow(firstRow);

  if (hasHeader) {
    const headerKeys = firstRow.map(normalizeHeaderKey);
    const findCol = (candidates: string[]) =>
      headerKeys.findIndex((h) => candidates.some((c) => h.includes(c)));

    const nameIdx = findCol(['namamurid', 'namapelajar', 'namapenuh', 'nama', 'name', 'student']);
    const classIdx = findCol(['kelas', 'class']);
    const yearIdx = findCol(['tahun', 'darjah', 'tingkatan', 'year']);
    const icIdx = findCol(['pengenalan', 'kp', 'mykid', 'ic', 'nokp']);
    const stageIdx = findCol(['tahap', 'kategori', 'bacaan']);
    const levelIdx = findCol(['iqra', 'juzuk', 'juz', 'aras', 'peringkat']);
    const pageIdx = findCol(['mukasurat', 'ms', 'page', 'halaman']);

    const rows: ParsedImportStudentRow[] = [];
    cleanedMatrix.slice(1).forEach((row, idx) => {
      const resolvedNameIdx = nameIdx >= 0 ? nameIdx : row.length > 1 && /^\d+\.?$/.test(row[0]) ? 1 : 0;
      const nama = (row[resolvedNameIdx] || '').trim();
      if (!nama || /^\d+$/.test(nama)) return;

      const className = classIdx >= 0 ? (row[classIdx] || '').trim() : '';
      const rawYear = yearIdx >= 0 ? (row[yearIdx] || '').trim() : '';
      const noPengenalan = icIdx >= 0 ? (row[icIdx] || '').trim() : '';
      const tahapRaw = stageIdx >= 0 ? (row[stageIdx] || '').trim() : '';
      const levelRaw = levelIdx >= 0 ? (row[levelIdx] || '').trim() : '';
      const pageRaw = pageIdx >= 0 ? (row[pageIdx] || '').trim() : '';

      const stage = parseReadingStage(tahapRaw, levelRaw, pageRaw);

      rows.push({
        rowKey: `imp-${idx}-${Date.now()}`,
        selected: true,
        nama,
        className,
        tahunTingkatan: normalizeYearLevel(rawYear, className),
        noPengenalan,
        ...stage,
      });
    });
    return rows;
  }

  // Headerless format: e.g. ["1", "Ali bin Abu", "1 Al-Bukhari"] or ["Ali bin Abu"]
  const rows: ParsedImportStudentRow[] = [];
  cleanedMatrix.forEach((row, idx) => {
    const startOffset = /^\d+\.?$/.test(row[0]) && row.length > 1 ? 1 : 0;
    const nama = (row[startOffset] || '').trim();
    if (!nama || /^(bil|no\.?)$/i.test(nama)) return;

    const className = (row[startOffset + 1] || '').trim();
    const rawYear = (row[startOffset + 2] || '').trim();
    const noPengenalan = (row[startOffset + 3] || '').trim();
    const tahapRaw = (row[startOffset + 4] || '').trim();
    const levelRaw = (row[startOffset + 5] || '').trim();
    const pageRaw = (row[startOffset + 6] || '').trim();
    const stage = parseReadingStage(tahapRaw, levelRaw, pageRaw);

    rows.push({
      rowKey: `imp-${idx}-${Date.now()}`,
      selected: true,
      nama,
      className,
      tahunTingkatan: normalizeYearLevel(rawYear, className),
      noPengenalan,
      ...stage,
    });
  });

  return rows;
}

function splitDelimitedLine(line: string): string[] {
  const cleaned = line.replace(/^\d+[.)]\s+/, '').trim();
  if (!cleaned) return [];
  if (cleaned.includes('\t')) return cleaned.split('\t').map((s) => s.trim());
  if (cleaned.includes('|')) return cleaned.split('|').map((s) => s.trim());
  if (cleaned.includes(';')) return cleaned.split(';').map((s) => s.trim());
  if (cleaned.includes(',')) return cleaned.split(',').map((s) => s.trim());
  return [cleaned];
}

async function parseDocxToMatrix(file: File): Promise<string[][]> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const docXml = await zip.file('word/document.xml')?.async('string');
  if (!docXml) {
    throw new Error('Fail Word (.docx) tidak sah atau tidak mengandungi kandungan dokumen.');
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(docXml, 'application/xml');
  const extractText = (el: Element): string => {
    const texts = Array.from(el.getElementsByTagName('*')).filter(
      (node) => node.localName === 't'
    );
    return texts.map((t) => t.textContent || '').join('').trim();
  };

  // Prefer Word tables if present
  const tableRows = Array.from(xmlDoc.getElementsByTagName('*')).filter(
    (node) => node.localName === 'tr'
  );

  const matrix: string[][] = [];
  if (tableRows.length > 0) {
    tableRows.forEach((tr) => {
      const cells = Array.from(tr.children).filter((child) => child.localName === 'tc');
      const rowValues = cells.map((tc) => {
        const paragraphs = Array.from(tc.getElementsByTagName('*')).filter(
          (node) => node.localName === 'p'
        );
        if (paragraphs.length === 0) return extractText(tc);
        return paragraphs.map(extractText).filter(Boolean).join(' ');
      });
      if (rowValues.some((v) => v.length > 0)) {
        matrix.push(rowValues);
      }
    });
  }

  // Fallback to document paragraphs if no tables or tables yielded nothing
  if (matrix.length === 0) {
    const paragraphs = Array.from(xmlDoc.getElementsByTagName('*')).filter(
      (node) => node.localName === 'p'
    );
    paragraphs.forEach((p) => {
      const line = extractText(p);
      if (line) {
        const split = splitDelimitedLine(line);
        if (split.length > 0) matrix.push(split);
      }
    });
  }

  return matrix;
}

export async function parseStudentsFromFile(file: File): Promise<ParsedImportStudentRow[]> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.doc') && !lower.endsWith('.docx')) {
    throw new Error(
      'Format Word lama (.doc) tidak disokong oleh pelayar. Sila simpan sebagai Word (.docx) atau Excel (.xlsx).'
    );
  }

  if (lower.endsWith('.docx')) {
    const matrix = await parseDocxToMatrix(file);
    return rowsMatrixToParsedStudents(matrix);
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return [];
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const stringMatrix = matrix.map((row) =>
      Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
    );
    return rowsMatrixToParsedStudents(stringMatrix);
  }

  if (lower.endsWith('.txt')) {
    const text = await file.text();
    const matrix = text
      .split(/\r?\n/)
      .map(splitDelimitedLine)
      .filter((r) => r.length > 0);
    return rowsMatrixToParsedStudents(matrix);
  }

  throw new Error(
    'Format fail tidak disokong. Sila muat naik fail Word (.docx) atau Excel (.xlsx, .xls, .csv).'
  );
}

export function downloadStudentImportTemplateExcel(): void {
  const rows = [
    [
      'Nama Murid',
      'Kelas',
      'Tahun',
      'No. Pengenalan',
      'Tahap Bacaan',
      'Iqra / Juzuk',
      'Muka Surat',
    ],
    ['Muhammad Danial Hakim bin Roslan', '1 Al-Bukhari', 'Tahun 1', '200105-01-5101', 'Iqra', '2', '14'],
    ['Nurul Iman Syahirah binti Zulkifli', '3 Muslim', 'Tahun 3', '180412-01-5102', 'Al-Quran', '1', '5'],
    ['Ahmad Muaz bin Khairul Anuar', '5 At-Tirmizi', 'Tahun 5', '160920-01-5103', 'Al-Quran', '30', '582'],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [
    { wch: 36 },
    { wch: 18 },
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Templat Murid');
  XLSX.writeFile(workbook, 'templat-import-murid-etasmiq.xlsx');
}
