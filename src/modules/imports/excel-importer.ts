import ExcelJS from 'exceljs';
import Papa from 'papaparse';

export type ImportDomain = 'students' | 'staff' | 'fees';
export type RawImportRow = Record<string, unknown>;

export interface PreFlightCellError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface PreFlightRow<T = StudentImportData | StaffImportData | FeeOpeningBalanceData> {
  rowNumber: number;
  data: T;
  status: 'valid' | 'invalid' | 'warning';
  errors: PreFlightCellError[];
}

export interface PreFlightSummary<T = StudentImportData | StaffImportData | FeeOpeningBalanceData> {
  domain: ImportDomain;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  warningCount: number;
  rows: PreFlightRow<T>[];
}

// 1. Data Schemas
export interface StudentImportData {
  admission_number: string;
  full_name: string;
  class_name: string;
  section_name: string;
  dob: string;
  gender: 'male' | 'female' | 'other';
  guardian_name: string;
  guardian_phone: string;
  category?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  house?: string;
  bus_route?: string;
}

export interface StaffImportData {
  employee_code: string;
  full_name: string;
  designation: string;
  department: string;
  email: string;
  phone: string;
  joining_date: string;
  basic_salary: number;
  epf_uan?: string;
  esi_number?: string;
}

export interface FeeOpeningBalanceData {
  admission_number: string;
  student_name: string;
  class_name: string;
  fee_head: string;
  arrears_amount: number;
  advance_balance: number;
  due_date: string;
}

function readStringField(row: RawImportRow, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      if (val instanceof Date && !isNaN(val.getTime())) {
        return val.toISOString().slice(0, 10);
      }
      if (typeof val === 'object' && val !== null && 'text' in val) {
        return String((val as { text: unknown }).text).trim();
      }
      return String(val).trim();
    }
  }
  return fallback;
}

function readNumberField(row: RawImportRow, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      const cleaned = String(val).replace(/[₹,\s]/g, '');
      const num = Number(cleaned);
      return num;
    }
  }
  return fallback;
}

// 2. Pre-Flight Row Validators
export function validateStudentImportRows(rawRows: RawImportRow[]): PreFlightSummary<StudentImportData> {
  const seenAdmissionNos = new Set<string>();
  const seenPhones = new Map<string, string[]>(); // phone -> student names (sibling tracking)
  const rows: PreFlightRow<StudentImportData>[] = [];

  rawRows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const errors: PreFlightCellError[] = [];

    const admNo = readStringField(r, ['admission_number', 'Admission Number *', 'Admission Number', 'admissionNumber']);
    const fullName = readStringField(r, ['full_name', 'Full Name *', 'Full Name', 'fullName']);
    const className = readStringField(r, ['class_name', 'Class *', 'Class', 'className']);
    const sectionName = readStringField(r, ['section_name', 'Section *', 'Section', 'sectionName']);
    const dob = readStringField(r, ['dob', 'Date of Birth (YYYY-MM-DD) *', 'Date of Birth *', 'Date of Birth', 'dateOfBirth']);
    const genderRaw = readStringField(r, ['gender', 'Gender *', 'Gender'], 'male').toLowerCase();
    const guardianName = readStringField(r, ['guardian_name', 'Guardian Name *', 'Guardian Name', 'guardianName']);
    const guardianPhone = readStringField(r, ['guardian_phone', 'Guardian Phone (10 Digits) *', 'Guardian Phone *', 'Guardian Phone', 'guardianPhone']);
    const categoryRaw = readStringField(r, ['category', 'Student Category'], 'General');
    const validCategories = ['General', 'OBC', 'SC', 'ST', 'EWS'] as const;
    const category = (validCategories.includes(categoryRaw as (typeof validCategories)[number])
      ? categoryRaw
      : 'General') as StudentImportData['category'];
    const house = readStringField(r, ['house', 'House']);
    const busRoute = readStringField(r, ['bus_route', 'Bus Route']);

    if (!admNo) {
      errors.push({ field: 'admission_number', message: 'Admission number is required', severity: 'error' });
    } else if (seenAdmissionNos.has(admNo)) {
      errors.push({ field: 'admission_number', message: `Duplicate admission number "${admNo}" in workbook`, severity: 'error' });
    } else {
      seenAdmissionNos.add(admNo);
    }

    if (!fullName) {
      errors.push({ field: 'full_name', message: 'Student full name is required', severity: 'error' });
    }

    if (!className) {
      errors.push({ field: 'class_name', message: 'Class name is required', severity: 'error' });
    }

    if (!sectionName) {
      errors.push({ field: 'section_name', message: 'Section name is required', severity: 'error' });
    }

    if (!dob) {
      errors.push({ field: 'dob', message: 'Date of birth is required', severity: 'error' });
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) && isNaN(Date.parse(dob))) {
      errors.push({ field: 'dob', message: 'Date format must be YYYY-MM-DD (e.g. 2012-04-15)', severity: 'error' });
    }

    const validGenders = ['male', 'female', 'other'] as const;
    const gender = (validGenders.includes(genderRaw as (typeof validGenders)[number])
      ? genderRaw
      : 'other') as 'male' | 'female' | 'other';
    if (!validGenders.includes(genderRaw as (typeof validGenders)[number]) && genderRaw !== '') {
      errors.push({ field: 'gender', message: `Gender must be male, female, or other (got "${genderRaw}")`, severity: 'error' });
    }

    if (!guardianPhone) {
      errors.push({ field: 'guardian_phone', message: 'Guardian mobile number is required', severity: 'error' });
    } else {
      const cleanPhone = guardianPhone.replace(/\D/g, '');
      if (cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
        errors.push({ field: 'guardian_phone', message: 'Phone must be a valid 10-digit number starting with 6-9', severity: 'error' });
      } else {
        if (!seenPhones.has(cleanPhone)) {
          seenPhones.set(cleanPhone, []);
        }
        seenPhones.get(cleanPhone)!.push(fullName || admNo);
        if (seenPhones.get(cleanPhone)!.length > 1) {
          errors.push({
            field: 'guardian_phone',
            message: `Shared contact detected with ${seenPhones.get(cleanPhone)![0]} (Sibling match confirmed)`,
            severity: 'warning',
          });
        }
      }
    }

    const hasErrors = errors.some((e) => e.severity === 'error');
    const hasWarnings = errors.some((e) => e.severity === 'warning');

    rows.push({
      rowNumber: rowNum,
      data: {
        admission_number: admNo,
        full_name: fullName,
        class_name: className,
        section_name: sectionName,
        dob,
        gender,
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        category,
        house,
        bus_route: busRoute,
      },
      status: hasErrors ? 'invalid' : hasWarnings ? 'warning' : 'valid',
      errors,
    });
  });

  return {
    domain: 'students',
    totalRows: rows.length,
    validCount: rows.filter((r) => r.status === 'valid').length,
    invalidCount: rows.filter((r) => r.status === 'invalid').length,
    warningCount: rows.filter((r) => r.status === 'warning').length,
    rows,
  };
}

export function validateStaffImportRows(rawRows: RawImportRow[]): PreFlightSummary<StaffImportData> {
  const seenCodes = new Set<string>();
  const seenEmails = new Set<string>();
  const rows: PreFlightRow<StaffImportData>[] = [];

  rawRows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const errors: PreFlightCellError[] = [];

    const empCode = readStringField(r, ['employee_code', 'Employee Code *', 'Employee Code', 'empCode']);
    const fullName = readStringField(r, ['full_name', 'Full Name *', 'Full Name', 'fullName']);
    const designation = readStringField(r, ['designation', 'Designation *', 'Designation']);
    const department = readStringField(r, ['department', 'Department *', 'Department']);
    const email = readStringField(r, ['email', 'Official Email *', 'Official Email']);
    const phone = readStringField(r, ['phone', 'Mobile Number *', 'Mobile Number']);
    const joiningDate = readStringField(r, ['joining_date', 'Joining Date (YYYY-MM-DD) *', 'Joining Date *', 'Joining Date']);
    const basicSalary = readNumberField(r, ['basic_salary', 'Basic Monthly Salary *', 'Basic Monthly Salary'], 0);
    const epfUan = readStringField(r, ['epf_uan', 'EPF UAN (12 Digits)', 'EPF UAN']);
    const esiNumber = readStringField(r, ['esi_number', 'ESI Number (17 Digits)', 'ESI Number']);

    if (!empCode) {
      errors.push({ field: 'employee_code', message: 'Employee Code is mandatory', severity: 'error' });
    } else if (seenCodes.has(empCode)) {
      errors.push({ field: 'employee_code', message: `Duplicate employee code "${empCode}"`, severity: 'error' });
    } else {
      seenCodes.add(empCode);
    }

    if (!fullName) errors.push({ field: 'full_name', message: 'Staff name is mandatory', severity: 'error' });
    if (!designation) errors.push({ field: 'designation', message: 'Designation is mandatory', severity: 'error' });
    if (!department) errors.push({ field: 'department', message: 'Department is mandatory', severity: 'error' });

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push({ field: 'email', message: 'Valid official email address is required', severity: 'error' });
    } else if (seenEmails.has(email)) {
      errors.push({ field: 'email', message: `Duplicate email "${email}" in file`, severity: 'error' });
    } else {
      seenEmails.add(email);
    }

    if (basicSalary <= 0 || isNaN(basicSalary)) {
      errors.push({ field: 'basic_salary', message: 'Basic salary must be a positive number', severity: 'error' });
    }

    if (epfUan && epfUan.length !== 12) {
      errors.push({ field: 'epf_uan', message: 'EPF UAN must be exactly 12 digits', severity: 'warning' });
    }

    const hasErrors = errors.some((e) => e.severity === 'error');
    const hasWarnings = errors.some((e) => e.severity === 'warning');

    rows.push({
      rowNumber: rowNum,
      data: {
        employee_code: empCode,
        full_name: fullName,
        designation,
        department,
        email,
        phone,
        joining_date: joiningDate,
        basic_salary: basicSalary,
        epf_uan: epfUan,
        esi_number: esiNumber,
      },
      status: hasErrors ? 'invalid' : hasWarnings ? 'warning' : 'valid',
      errors,
    });
  });

  return {
    domain: 'staff',
    totalRows: rows.length,
    validCount: rows.filter((r) => r.status === 'valid').length,
    invalidCount: rows.filter((r) => r.status === 'invalid').length,
    warningCount: rows.filter((r) => r.status === 'warning').length,
    rows,
  };
}

export function validateFeeImportRows(rawRows: RawImportRow[]): PreFlightSummary<FeeOpeningBalanceData> {
  const seenKeyPairs = new Set<string>();
  const rows: PreFlightRow<FeeOpeningBalanceData>[] = [];

  rawRows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const errors: PreFlightCellError[] = [];

    const admNo = readStringField(r, ['admission_number', 'Admission Number *', 'Admission Number']);
    const studentName = readStringField(r, ['student_name', 'Student Name *', 'Student Name']);
    const className = readStringField(r, ['class_name', 'Class *', 'Class']);
    const feeHead = readStringField(r, ['fee_head', 'Fee Head *', 'Fee Head']);
    const arrearsAmount = readNumberField(r, ['arrears_amount', 'Previous Arrears Balance (₹)', 'Previous Arrears Balance'], 0);
    const advanceBalance = readNumberField(r, ['advance_balance', 'Advance Credit Balance (₹)', 'Advance Credit Balance'], 0);
    const dueDate = readStringField(r, ['due_date', 'Due Date (YYYY-MM-DD) *', 'Due Date *', 'Due Date']);

    if (!admNo) {
      errors.push({ field: 'admission_number', message: 'Admission Number is mandatory', severity: 'error' });
    }
    if (!studentName) {
      errors.push({ field: 'student_name', message: 'Student Name is mandatory', severity: 'error' });
    }
    if (!className) {
      errors.push({ field: 'class_name', message: 'Class is mandatory', severity: 'error' });
    }
    if (!feeHead) {
      errors.push({ field: 'fee_head', message: 'Fee Head is mandatory', severity: 'error' });
    } else if (admNo) {
      const pairKey = `${admNo.toLowerCase()}::${feeHead.toLowerCase()}`;
      if (seenKeyPairs.has(pairKey)) {
        errors.push({
          field: 'fee_head',
          message: `Duplicate ledger head "${feeHead}" for student ${admNo}`,
          severity: 'warning',
        });
      }
      seenKeyPairs.add(pairKey);
    }

    if (isNaN(arrearsAmount) || arrearsAmount < 0) {
      errors.push({ field: 'arrears_amount', message: 'Arrears balance cannot be negative', severity: 'error' });
    }
    if (isNaN(advanceBalance) || advanceBalance < 0) {
      errors.push({ field: 'advance_balance', message: 'Advance credit balance cannot be negative', severity: 'error' });
    }
    if (arrearsAmount === 0 && advanceBalance === 0) {
      errors.push({
        field: 'arrears_amount',
        message: 'Both arrears and advance balances are ₹0 — zero-impact ledger entry',
        severity: 'warning',
      });
    }
    if (!dueDate || (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) && isNaN(Date.parse(dueDate)))) {
      errors.push({ field: 'due_date', message: 'Valid Due Date (YYYY-MM-DD) is required', severity: 'error' });
    }

    const hasErrors = errors.some((e) => e.severity === 'error');
    const hasWarnings = errors.some((e) => e.severity === 'warning');

    rows.push({
      rowNumber: rowNum,
      data: {
        admission_number: admNo,
        student_name: studentName,
        class_name: className,
        fee_head: feeHead,
        arrears_amount: isNaN(arrearsAmount) ? 0 : arrearsAmount,
        advance_balance: isNaN(advanceBalance) ? 0 : advanceBalance,
        due_date: dueDate,
      },
      status: hasErrors ? 'invalid' : hasWarnings ? 'warning' : 'valid',
      errors,
    });
  });

  return {
    domain: 'fees',
    totalRows: rows.length,
    validCount: rows.filter((r) => r.status === 'valid').length,
    invalidCount: rows.filter((r) => r.status === 'invalid').length,
    warningCount: rows.filter((r) => r.status === 'warning').length,
    rows,
  };
}

/**
 * Parses an uploaded .xlsx, .xls, or .csv File object into normalized row objects
 */
export async function parseImportFile(file: File): Promise<{ sheetName: string; rows: RawImportRow[] }> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const parsed = Papa.parse<RawImportRow>(text, {
      header: true,
      skipEmptyLines: true,
    });
    return {
      sheetName: 'CSV Import',
      rows: parsed.data || [],
    };
  }

  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  // Prefer explicit 'Data Template' sheet or first sheet that isn't Instructions / Reference Masters
  const worksheet =
    workbook.getWorksheet('Data Template') ||
    workbook.worksheets.find((ws) => !/instruction|master/i.test(ws.name)) ||
    workbook.worksheets[0];

  if (!worksheet) {
    throw new Error('No readable worksheet found in uploaded workbook');
  }

  const headers: string[] = [];
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = String(cell.text || cell.value || `Column_${colNumber}`).trim();
  });

  const rows: RawImportRow[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return; // skip header row

    const record: RawImportRow = {};
    let hasAnyValue = false;

    headers.forEach((headerName, colIndex) => {
      if (!headerName) return;
      const cell = row.getCell(colIndex);
      const val = cell.value;

      if (val !== null && val !== undefined && String(val).trim() !== '') {
        hasAnyValue = true;
        if (val instanceof Date && !isNaN(val.getTime())) {
          record[headerName] = val.toISOString().slice(0, 10);
        } else if (typeof val === 'object' && 'result' in val) {
          record[headerName] = (val as { result: unknown }).result;
        } else if (typeof val === 'object' && 'text' in val) {
          record[headerName] = (val as { text: unknown }).text;
        } else {
          record[headerName] = val;
        }
      }
    });

    if (hasAnyValue) {
      rows.push(record);
    }
  });

  return {
    sheetName: worksheet.name,
    rows,
  };
}

// 3. Multi-Sheet Excel Template Generator using ExcelJS
export async function generateExcelWorkbookBuffer(domain: ImportDomain): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'VidyaOS Enterprise ERP';
  workbook.lastModifiedBy = 'VidyaOS System';
  workbook.created = new Date();
  workbook.modified = new Date();

  const PRIMARY_HEADER_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E40AF' },
  };

  // Sheet 1: Instructions
  const instructSheet = workbook.addWorksheet('Instructions');
  instructSheet.columns = [
    { header: 'Item', key: 'item', width: 25 },
    { header: 'Rule / Description', key: 'desc', width: 70 },
  ];

  instructSheet.addRow({ item: 'Document Title', desc: `Official VidyaOS Bulk Data Upload Template — ${domain.toUpperCase()}` });
  instructSheet.addRow({ item: 'File Format', desc: 'Save as .xlsx or upload as .csv. Do not change or remove header column names.' });
  instructSheet.addRow({ item: 'Mandatory Columns', desc: 'Columns with an asterisk (*) are strictly required. Missing values will fail pre-flight validation.' });
  instructSheet.addRow({ item: 'Date Format', desc: 'Strictly format dates as YYYY-MM-DD (e.g. 2012-05-24). Standard Excel date cells are also accepted.' });
  instructSheet.addRow({ item: 'Duplicate Policy', desc: 'Unique keys (Admission Number, Employee Code, Email) will warn or block if duplicated.' });
  instructSheet.addRow({ item: 'Sibling Detection', desc: 'When the same parent mobile number appears on multiple rows, siblings are automatically linked.' });

  instructSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  instructSheet.getRow(1).fill = PRIMARY_HEADER_FILL;

  // Sheet 2: Data Entry Template
  const dataSheet = workbook.addWorksheet('Data Template');

  if (domain === 'students') {
    dataSheet.columns = [
      { header: 'Admission Number *', key: 'admission_number', width: 22 },
      { header: 'Full Name *', key: 'full_name', width: 26 },
      { header: 'Class *', key: 'class_name', width: 15 },
      { header: 'Section *', key: 'section_name', width: 12 },
      { header: 'Date of Birth (YYYY-MM-DD) *', key: 'dob', width: 26 },
      { header: 'Gender *', key: 'gender', width: 14 },
      { header: 'Guardian Name *', key: 'guardian_name', width: 24 },
      { header: 'Guardian Phone (10 Digits) *', key: 'guardian_phone', width: 26 },
      { header: 'Student Category', key: 'category', width: 18 },
      { header: 'House', key: 'house', width: 16 },
      { header: 'Bus Route', key: 'bus_route', width: 18 },
    ];

    dataSheet.addRow({
      admission_number: 'ADM-2026-001',
      full_name: 'Aarav Sharma',
      class_name: 'Class 10',
      section_name: 'A',
      dob: '2011-04-12',
      gender: 'male',
      guardian_name: 'Rajesh Sharma',
      guardian_phone: '9876543210',
      category: 'General',
      house: 'Tagore',
      bus_route: 'Route 4 (Vasant Vihar)',
    });

    dataSheet.addRow({
      admission_number: 'ADM-2026-002',
      full_name: 'Diya Sharma',
      class_name: 'Class 6',
      section_name: 'B',
      dob: '2015-08-20',
      gender: 'female',
      guardian_name: 'Rajesh Sharma',
      guardian_phone: '9876543210',
      category: 'General',
      house: 'Tagore',
      bus_route: 'Route 4 (Vasant Vihar)',
    });

    dataSheet.addRow({
      admission_number: 'ADM-2026-003',
      full_name: 'Rohit Kumar Verma',
      class_name: 'Class 9',
      section_name: 'A',
      dob: '2012-01-15',
      gender: 'male',
      guardian_name: 'Suresh Verma',
      guardian_phone: '9812345678',
      category: 'EWS',
      house: 'Shivaji',
      bus_route: 'Route 2 (Dwarka)',
    });
  } else if (domain === 'staff') {
    dataSheet.columns = [
      { header: 'Employee Code *', key: 'employee_code', width: 18 },
      { header: 'Full Name *', key: 'full_name', width: 24 },
      { header: 'Designation *', key: 'designation', width: 24 },
      { header: 'Department *', key: 'department', width: 20 },
      { header: 'Official Email *', key: 'email', width: 28 },
      { header: 'Mobile Number *', key: 'phone', width: 18 },
      { header: 'Joining Date (YYYY-MM-DD) *', key: 'joining_date', width: 26 },
      { header: 'Basic Monthly Salary *', key: 'basic_salary', width: 22 },
      { header: 'EPF UAN (12 Digits)', key: 'epf_uan', width: 22 },
      { header: 'ESI Number (17 Digits)', key: 'esi_number', width: 24 },
    ];

    dataSheet.addRow({
      employee_code: 'EMP-014',
      full_name: 'Dr. Debashis Mukherjee',
      designation: 'PGT Chemistry',
      department: 'Science',
      email: 'debashis.m@vidyaos.edu.in',
      phone: '9876501234',
      joining_date: '2020-07-01',
      basic_salary: 68000,
      epf_uan: '100987654321',
      esi_number: '31009876543210001',
    });
  } else {
    dataSheet.columns = [
      { header: 'Admission Number *', key: 'admission_number', width: 22 },
      { header: 'Student Name *', key: 'student_name', width: 24 },
      { header: 'Class *', key: 'class_name', width: 16 },
      { header: 'Fee Head *', key: 'fee_head', width: 22 },
      { header: 'Previous Arrears Balance (₹)', key: 'arrears_amount', width: 26 },
      { header: 'Advance Credit Balance (₹)', key: 'advance_balance', width: 26 },
      { header: 'Due Date (YYYY-MM-DD) *', key: 'due_date', width: 26 },
    ];

    dataSheet.addRow({
      admission_number: 'ADM-2022-0492',
      student_name: 'Aarav Mehta',
      class_name: 'Class 10-A',
      fee_head: 'Tuition Fee Q4',
      arrears_amount: 14500,
      advance_balance: 0,
      due_date: '2027-01-15',
    });
  }

  dataSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  dataSheet.getRow(1).fill = PRIMARY_HEADER_FILL;

  // Sheet 3: Masters Lookups
  const mastersSheet = workbook.addWorksheet('Reference Masters');
  mastersSheet.columns = [
    { header: 'Class Name', key: 'class', width: 18 },
    { header: 'Sections', key: 'section', width: 14 },
    { header: 'House System', key: 'house', width: 18 },
    { header: 'Categories', key: 'category', width: 18 },
  ];

  const classes = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
  const sections = ['A', 'B', 'C', 'D'];
  const houses = ['Tagore', 'Shivaji', 'Ashoka', 'Raman'];
  const categories = ['General', 'OBC', 'SC', 'ST', 'EWS'];

  const maxRows = Math.max(classes.length, sections.length, houses.length, categories.length);
  for (let i = 0; i < maxRows; i++) {
    mastersSheet.addRow({
      class: classes[i] || '',
      section: sections[i] || '',
      house: houses[i] || '',
      category: categories[i] || '',
    });
  }

  mastersSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  mastersSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF475569' },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
