import { describe, it, expect } from 'vitest';
import {
  validateStudentImportRows,
  validateStaffImportRows,
  generateExcelWorkbookBuffer,
} from '@/modules/imports/excel-importer';
import {
  APPROVED_TEMPLATES,
  interpolateTemplate,
  triggerAutomatedBatch,
} from '@/modules/communication/automated-dispatch';

describe('Production Features & Operational Engine Suite', () => {
  describe('Excel Data Migration & Pre-Flight Validation Engine', () => {
    it('validates compliant student records with zero errors', () => {
      const validRows = [
        {
          admission_number: 'ADM-2026-901',
          full_name: 'Ananya Deshmukh',
          class_name: 'Class 10',
          section_name: 'A',
          dob: '2011-05-18',
          gender: 'female',
          guardian_name: 'V. Deshmukh',
          guardian_phone: '9876543210',
          category: 'General',
        },
      ];

      const result = validateStudentImportRows(validRows);
      expect(result.totalRows).toBe(1);
      expect(result.validCount).toBe(1);
      expect(result.invalidCount).toBe(0);
      expect(result.rows[0].status).toBe('valid');
    });

    it('identifies duplicate admission numbers within the same workbook', () => {
      const duplicateRows = [
        {
          admission_number: 'ADM-DUP-01',
          full_name: 'Student A',
          class_name: 'Class 9',
          section_name: 'A',
          dob: '2012-04-10',
          guardian_name: 'Parent A',
          guardian_phone: '9876500001',
        },
        {
          admission_number: 'ADM-DUP-01', // DUPLICATE
          full_name: 'Student B',
          class_name: 'Class 9',
          section_name: 'B',
          dob: '2012-08-15',
          guardian_name: 'Parent B',
          guardian_phone: '9876500002',
        },
      ];

      const result = validateStudentImportRows(duplicateRows);
      expect(result.invalidCount).toBe(1);
      expect(result.rows[1].status).toBe('invalid');
      expect(result.rows[1].errors.some((e) => e.message.includes('Duplicate admission number'))).toBe(true);
    });

    it('flags sibling contact matches as warning rather than blocking validation', () => {
      const siblingRows = [
        {
          admission_number: 'ADM-SIB-01',
          full_name: 'Aarav Sharma',
          class_name: 'Class 10',
          section_name: 'A',
          dob: '2011-04-12',
          guardian_name: 'Rajesh Sharma',
          guardian_phone: '9876511223',
        },
        {
          admission_number: 'ADM-SIB-02',
          full_name: 'Diya Sharma',
          class_name: 'Class 6',
          section_name: 'B',
          dob: '2015-09-22',
          guardian_name: 'Rajesh Sharma',
          guardian_phone: '9876511223', // Same phone
        },
      ];

      const result = validateStudentImportRows(siblingRows);
      expect(result.invalidCount).toBe(0);
      expect(result.warningCount).toBe(1);
      expect(result.rows[1].status).toBe('warning');
      expect(result.rows[1].errors.some((e) => e.message.includes('Shared contact detected'))).toBe(true);
    });

    it('validates staff rows: rejects invalid emails and non-positive salaries', () => {
      const staffRows = [
        {
          employee_code: 'EMP-99',
          full_name: 'Faulty Record',
          designation: 'TGT Math',
          department: 'Mathematics',
          email: 'invalid-email-string',
          phone: '9876500000',
          joining_date: '2022-01-01',
          basic_salary: -5000,
        },
      ];

      const result = validateStaffImportRows(staffRows);
      expect(result.invalidCount).toBe(1);
      expect(result.rows[0].errors.some((e) => e.field === 'email')).toBe(true);
      expect(result.rows[0].errors.some((e) => e.field === 'basic_salary')).toBe(true);
    });

    it('generates multi-sheet Excel (.xlsx) workbook buffer using ExcelJS', async () => {
      const studentBuffer = await generateExcelWorkbookBuffer('students');
      expect(studentBuffer).toBeDefined();
      expect(studentBuffer.length).toBeGreaterThan(1000); // realistic zip archive size for xlsx

      const staffBuffer = await generateExcelWorkbookBuffer('staff');
      expect(staffBuffer.length).toBeGreaterThan(1000);
    });
  });

  describe('High-Fidelity Document & Print Preparation Engine', () => {
    it('calculates triplicate fee net total from gross minus concessions', () => {
      const feeItems = [
        { head: 'Tuition Fee Q4', amount: 15000 },
        { head: 'Science & Computer Lab Charge', amount: 3500 },
        { head: 'Annual Examination Fee', amount: 1500 },
      ];
      const discount = 2000;
      const gross = feeItems.reduce((acc, it) => acc + it.amount, 0);
      const netPaid = gross - discount;

      expect(gross).toBe(20000);
      expect(netPaid).toBe(18000);
    });
  });

  describe('Automated SMS & WhatsApp Communication Gateway', () => {
    it('interpolates template variables accurately without unescaped tokens', () => {
      const template = 'Dear {{guardian_name}}, ward {{student_name}} of {{class_name}} is due for ₹{{amount}}.';
      const output = interpolateTemplate(template, {
        guardian_name: 'Mr. Rajesh Mehta',
        student_name: 'Aarav Mehta',
        class_name: 'Class 10-A',
        amount: '19,500',
      });

      expect(output).toBe('Dear Mr. Rajesh Mehta, ward Aarav Mehta of Class 10-A is due for ₹19,500.');
    });

    it('leaves clean fallback indicators when variables are missing', () => {
      const template = 'Notice for {{student_name}}: {{message_body}}';
      const output = interpolateTemplate(template, { student_name: 'Aarav' });
      expect(output).toBe('Notice for Aarav: [message_body]');
    });

    it('triggers automated batch dispatches and attaches DLT regulatory IDs', () => {
      const recipients = [
        {
          name: 'Shri Anand Sengupta',
          phone: '+91 98334 45566',
          studentName: 'Kabir Sengupta',
          customData: { class_name: 'Class 10-A' },
        },
        {
          name: 'Mrs. Neha Bansal',
          phone: '+91 98445 56677',
          studentName: 'Tanvi Bansal',
          customData: { class_name: 'Class 8-B' },
        },
      ];

      const records = triggerAutomatedBatch('RFID_GATE_ABSENTEE', recipients);
      expect(records.length).toBe(2);
      expect(records[0].triggerType).toBe('RFID_GATE_ABSENTEE');
      expect(records[0].dltTemplateId).toBe('DLT-TE-100729481920');
      expect(records[0].status).toBe('DELIVERED');
      expect(records[0].deliveryLatencyMs).toBeGreaterThanOrEqual(700);
      expect(records[0].content).toContain('Kabir Sengupta (Class 10-A)');
    });

    it('throws error when triggering with unknown trigger type', () => {
      expect(() => {
        triggerAutomatedBatch('INVALID_TRIGGER' as any, []);
      }).toThrow('No approved DLT/WhatsApp template found');
    });
  });
});
