import { describe, expect, it } from 'vitest';
import {
  filterCommands,
  getCommandsForRole,
  GLOBAL_COMMANDS,
  PARENT_COMMANDS,
  STUDENT_COMMANDS,
  TEACHER_COMMANDS,
} from '@/components/layout/command-palette';

describe('Role-Aware Command Palette Navigation', () => {
  it('returns portal-scoped commands without leaking admin routes to teachers, parents, or students', () => {
    const teacher = getCommandsForRole('teacher');
    expect(teacher).toEqual(TEACHER_COMMANDS);
    expect(teacher.every((c) => c.href.startsWith('/portal/teacher'))).toBe(true);

    const parent = getCommandsForRole('parent');
    expect(parent).toEqual(PARENT_COMMANDS);
    expect(parent.every((c) => c.href.startsWith('/portal/parent'))).toBe(true);

    const student = getCommandsForRole('student');
    expect(student).toEqual(STUDENT_COMMANDS);
    expect(student.every((c) => c.href.startsWith('/portal/student'))).toBe(true);

    expect(getCommandsForRole('school_admin')).toEqual(GLOBAL_COMMANDS);
  });

  it('filters role commands cleanly by keyword', () => {
    const parentBus = filterCommands('gps', PARENT_COMMANDS);
    expect(parentBus.some((c) => c.href === '/portal/parent/transport')).toBe(true);

    const teacherMarks = filterCommands('marks', TEACHER_COMMANDS);
    expect(teacherMarks.some((c) => c.href === '/portal/teacher/marks')).toBe(true);

    const studentCbt = filterCommands('cbt', STUDENT_COMMANDS);
    expect(studentCbt.some((c) => c.href === '/portal/student/homework')).toBe(true);
  });
});
