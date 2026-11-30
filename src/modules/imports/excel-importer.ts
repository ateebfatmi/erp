import ExcelJS from 'exceljs';

export type ImportDomain = 'students' | 'staff' | 'fees';

export interface PreFlightCellError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface PreFlightRow<T = any> {
  rowNumber: number;
  data: T;
  status: 'valid' | 'invalid' | 'warning';
  errors: PreFlightCellError[];
}

export interface PreFlightSummary<T = any> {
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

// 2. Pre-Flight Row Validators
export function validateStudentImportRows(rawRows: any[]): PreFlightSummary<StudentImportData> {
  const seenAdmissionNos = new Set<string>();
  const seenPhones = new Map<string, string[]>(); // phone -> student names (sibling tracking)
  const rows: PreFlightRow<StudentImportData>[] = [];

  rawRows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const errors: PreFlightCellError[] = [];

    const admNo = String(r.admission_number || r['Admission Number *'] || r.admissionNumber || '').trim();
    const fullName = String(r.full_name || r['Full Name *'] || r.fullName || '').trim();
    const className = String(r.class_name || r['Class *'] || r.className || '').trim();
    const sectionName = String(r.section_name || r['Section *'] || r.sectionName || '').trim();
    const dob = String(r.dob || r['Date of Birth (YYYY-MM-DD) *'] || r.dateOfBirth || '').trim();
    const genderRaw = String(r.gender || r['Gender *'] || 'male').toLowerCase().trim();
    const guardianName = String(r.guardian_name || r['Guardian Name *'] || r.guardianName || '').trim();
    const guardianPhone = String(r.guardian_phone || r['Guardian Phone (10 Digits) *'] || r.guardianPhone || '').trim();
    const category = (r.category || r['Student Category'] || 'General') as any;
    const house = r.house || r['House'] || '';
    const busRoute = r.bus_route || r['Bus Route'] || '';

    // Required checks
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

    // Date format check
    if (!dob) {
      errors.push({ field: 'dob', message: 'Date of birth is required', severity: 'error' });
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) && isNaN(Date.parse(dob))) {
      errors.push({ field: 'dob', message: 'Date format must be YYYY-MM-DD (e.g. 2012-04-15)', severity: 'error' });
    }

    // Gender check
    const validGenders = ['male', 'female', 'other'];
    const gender = (validGenders.includes(genderRaw) ? genderRaw : 'other') as 'male' | 'female' | 'other';
    if (!validGenders.includes(genderRaw) && genderRaw !== '') {
      errors.push({ field: 'gender', message: `Gender must be male, female, or other (got "${genderRaw}")`, severity: 'error' });
    }

    // Guardian Phone check (10 digits starting with 6-9 in India)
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

  const validCount = rows.filter((r) => r.status === 'valid').length;
  const invalidCount = rows.filter((r) => r.status === 'invalid').length;
  const warningCount = rows.filter((r) => r.status === 'warning').length;

  return {
    domain: 'students',
    totalRows: rows.length,
    validCount,
    invalidCount,
    warningCount,
    rows,
  };
}

export function validateStaffImportRows(rawRows: any[]): PreFlightSummary<StaffImportData> {
  const seenCodes = new Set<string>();
  const seenEmails = new Set<string>();
  const rows: PreFlightRow<StaffImportData>[] = [];

  rawRows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const errors: PreFlightCellError[] = [];

    const empCode = String(r.employee_code || r['Employee Code *'] || r.empCode || '').trim();
    const fullName = String(r.full_name || r['Full Name *'] || r.fullName || '').trim();
    const designation = String(r.designation || r['Designation *'] || '').trim();
    const department = String(r.department || r['Department *'] || '').trim();
    const email = String(r.email || r['Official Email *'] || '').trim();
    const phone = String(r.phone || r['Mobile Number *'] || '').trim();
    const joiningDate = String(r.joining_date || r['Joining Date (YYYY-MM-DD) *'] || '').trim();
    const basicSalary = Number(r.basic_salary || r['Basic Monthly Salary *'] || 0);
    const epfUan = String(r.epf_uan || r['EPF UAN (12 Digits)'] || '').trim();
    const esiNumber = String(r.esi_number || r['ESI Number (17 Digits)'] || '').trim();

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

// 3. Multi-Sheet Excel Template Generator using ExcelJS
export async function generateExcelWorkbookBuffer(domain: ImportDomain): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'VidyaOS Enterprise ERP';
  workbook.lastModifiedBy = 'VidyaOS System';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Color Palette
  const PRIMARY_HEADER_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E40AF' }, // Dark Blue #1e40af
  };

  const INSTRUCTIONS_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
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

    // Sample Rows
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
      guardian_phone: '9876543210', // Sibling sharing phone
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

  // Style Header Row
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
    fgColor: { argb: 'FF475569' }, // Slate 600
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
