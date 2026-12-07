import { describe, it, expect } from 'vitest';
import {
  checkFacilityCollision,
  createFacilityReservation,
  INITIAL_FACILITY_BOOKINGS,
  FacilityReservation,
} from '../resource-booking';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';

describe('Campus Shared Facilities & Special Lab Resource Booking Engine', () => {
  it('detects period collisions when a facility is already reserved', () => {
    // fac-01 is booked on 2024-11-29 for Period 3
    const isColliding = checkFacilityCollision(
      INITIAL_FACILITY_BOOKINGS,
      'fac-01',
      '2024-11-29',
      3
    );
    expect(isColliding).toBe(true);

    // Period 4 is completely free
    const isFree = checkFacilityCollision(
      INITIAL_FACILITY_BOOKINGS,
      'fac-01',
      '2024-11-29',
      4
    );
    expect(isFree).toBe(false);
  });

  it('successfully reserves an open facility slot without collisions', () => {
    const newReservation: FacilityReservation = {
      id: 'res-new-01',
      facilityId: 'fac-03',
      facilityName: 'Senior Computer Science Lab 1',
      date: '2024-11-29',
      periodNo: 2,
      teacherId: 'tch-04',
      teacherName: 'Ms. Clara D’Souza',
      classGrade: 11,
      section: 'B',
      sessionPurpose: 'Python Pandas Data Science Hands-on',
      status: 'CONFIRMED',
    };

    const { success, updatedBookings } = createFacilityReservation(
      INITIAL_FACILITY_BOOKINGS,
      newReservation
    );

    expect(success).toBe(true);
    expect(updatedBookings.length).toBe(INITIAL_FACILITY_BOOKINGS.length + 1);
  });

  it('rejects double-booking and returns descriptive collision error message', () => {
    // Try booking fac-01 on 2024-11-29 for Period 3 (already taken by Dr. R. Ramanujan)
    const collidingReservation: FacilityReservation = {
      id: 'res-fail',
      facilityId: 'fac-01',
      facilityName: 'Atal Tinkering Lab (ATL)',
      date: '2024-11-29',
      periodNo: 3,
      teacherId: 'tch-03',
      teacherName: 'Dr. V. K. Saxena',
      classGrade: 11,
      section: 'A',
      sessionPurpose: 'Chemistry Sensor Calibration',
      status: 'CONFIRMED',
    };

    const { success, errorMessage } = createFacilityReservation(
      INITIAL_FACILITY_BOOKINGS,
      collidingReservation
    );

    expect(success).toBe(false);
    expect(errorMessage).toContain('Facility already reserved for Period 3');
  });

  it('persists facility bookings and enforces collision blocks across Teacher and Admin desks', async () => {
    const ok = await repository.bookFacilitySlot(MOCK_TENANT.id, {
      facilityId: 'fac-02',
      facilityName: 'Robotics & AI Studio',
      date: '2024-11-29',
      periodNo: 6,
      teacherId: 'emp-002',
      teacherName: 'Priya Nair',
      classGrade: 10,
      section: 'A',
      sessionPurpose: 'Robotics Sensor Workshop',
    });
    expect(ok.allowed).toBe(true);

    const dup = await repository.bookFacilitySlot(MOCK_TENANT.id, {
      facilityId: 'fac-02',
      facilityName: 'Robotics & AI Studio',
      date: '2024-11-29',
      periodNo: 6,
      teacherId: 'emp-003',
      teacherName: 'Rajeshwar Sharma',
      classGrade: 10,
      section: 'B',
      sessionPurpose: 'Duplicate slot test',
    });
    expect(dup.allowed).toBe(false);
  });
});
