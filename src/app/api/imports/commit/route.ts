import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import {
  FeeOpeningBalanceData,
  ImportDomain,
  StaffImportData,
  StudentImportData,
} from '@/modules/imports/excel-importer';

interface CommitPayload {
  domain: ImportDomain;
  records: Array<StudentImportData | StaffImportData | FeeOpeningBalanceData>;
}

export async function POST(request: NextRequest) {
  try {
    const authRes = await authorizeApiRequest('students:create');
    if (authRes.errorResponse) return authRes.errorResponse;
    const auth = authRes.auth;
    const body = (await request.json()) as CommitPayload;

    if (!body?.domain || !Array.isArray(body.records)) {
      return NextResponse.json({ error: 'Invalid import commit payload' }, { status: 400 });
    }

    const batchId = `BATCH-${body.domain.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    let committedCount = 0;
    let skippedCount = 0;

    if (body.domain === 'students') {
      const classes = await repository.getClasses(auth.tenantId);
      const sections = await repository.getSections(auth.tenantId);
      const campuses = await repository.getCampuses(auth.tenantId);
      const existingEnrollments = await repository.getEnrollments(auth.tenantId);
      const existingAdmNos = new Set(
        existingEnrollments.map((e) => e.student?.admission_number?.toLowerCase()).filter(Boolean)
      );

      const defaultCampusId = campuses[0]?.id || 'campus-main';

      for (const item of body.records as StudentImportData[]) {
        if (existingAdmNos.has(item.admission_number.toLowerCase())) {
          skippedCount++;
          continue;
        }
        const matchedClass =
          classes.find((c) => c.name.toLowerCase() === item.class_name.toLowerCase()) || classes[0];
        const matchedSection =
          sections.find(
            (s) =>
              (!matchedClass || s.class_id === matchedClass.id) &&
              s.name.toLowerCase().includes(item.section_name.toLowerCase())
          ) || sections[0];

        await repository.createStudentEnrollment(auth.tenantId, {
          fullName: item.full_name,
          admissionNumber: item.admission_number,
          dob: item.dob,
          gender: item.gender,
          classId: matchedClass?.id || 'class-10',
          sectionId: matchedSection?.id || 'sec-10-a',
          campusId: defaultCampusId,
        });
        existingAdmNos.add(item.admission_number.toLowerCase());
        committedCount++;
      }
    } else if (body.domain === 'staff') {
      const existingEmployees = await repository.getEmployees(auth.tenantId);
      const existingCodes = new Set(existingEmployees.map((e) => e.employee_code.toLowerCase()));

      for (const item of body.records as StaffImportData[]) {
        if (existingCodes.has(item.employee_code.toLowerCase())) {
          skippedCount++;
          continue;
        }
        await repository.createEmployee(auth.tenantId, {
          employeeCode: item.employee_code,
          fullName: item.full_name,
          designation: item.designation,
          department: item.department,
          email: item.email,
          phone: item.phone,
          joiningDate: item.joining_date,
          basicSalary: item.basic_salary,
        });
        existingCodes.add(item.employee_code.toLowerCase());
        committedCount++;
      }
    } else if (body.domain === 'fees') {
      for (const item of body.records as FeeOpeningBalanceData[]) {
        await repository.createOpeningFeeAllocation(auth.tenantId, {
          admissionNumber: item.admission_number,
          studentName: item.student_name,
          feeHead: item.fee_head,
          arrearsAmount: item.arrears_amount,
          advanceBalance: item.advance_balance,
          dueDate: item.due_date,
        });
        committedCount++;
      }
    }

    revalidatePath('/portal/admin');
    revalidatePath('/portal/admin/students');
    revalidatePath('/portal/admin/staff');
    revalidatePath('/portal/admin/fees');

    return NextResponse.json({
      success: true,
      batchId,
      domain: body.domain,
      committedCount,
      skippedCount,
      committedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to commit batch import', details: message },
      { status: 500 }
    );
  }
}
