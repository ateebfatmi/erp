import { describe, it, expect } from 'vitest';
import {
  createStoreReservation,
  markOrderCollected,
  INITIAL_STORE_CATALOG,
  INITIAL_STORE_ORDERS,
} from '../school-store';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';

describe('Campus Bookstore & Uniform Kit Engine', () => {
  it('should create a valid student kit reservation, calculate totals, and decrement catalog stock', () => {
    const initialStock = INITIAL_STORE_CATALOG[0].availableStock; // 120
    const { order, updatedCatalog } = createStoreReservation({
      admissionNo: 'ADM-2024-001',
      studentName: 'Aarav Mehta',
      gradeClass: 'Class 10',
      requestedItems: [
        { itemId: 'kit-txt-10', quantity: 2 },
      ],
      catalog: INITIAL_STORE_CATALOG,
    });

    expect(order.id).toContain('ORD-STORE-');
    expect(order.totalAmount).toBe(3450 * 2);
    expect(order.fulfillmentStatus).toBe('READY_FOR_PICKUP');

    const updatedItem = updatedCatalog.find((i) => i.id === 'kit-txt-10');
    expect(updatedItem?.availableStock).toBe(initialStock - 2);
  });

  it('should throw an error when requested quantity exceeds available inventory', () => {
    expect(() =>
      createStoreReservation({
        admissionNo: 'ADM-2024-001',
        studentName: 'Aarav Mehta',
        gradeClass: 'Class 10',
        requestedItems: [
          { itemId: 'kit-uni-blazer', quantity: 100 }, // only 45 available
        ],
        catalog: INITIAL_STORE_CATALOG,
      })
    ).toThrowError(/Insufficient stock/);
  });

  it('should mark a reserved kit order as collected at the counter', () => {
    const updated = markOrderCollected(INITIAL_STORE_ORDERS, 'ORD-STORE-88195');
    const order = updated.find((o) => o.id === 'ORD-STORE-88195');
    expect(order?.fulfillmentStatus).toBe('COLLECTED');
  });

  it('persists store kit reservations, stock decrement, and counter pickup fulfillment in repository', async () => {
    const before = await repository.getStoreState(MOCK_TENANT.id);
    const initialQty = before.catalog.find((i) => i.id === 'kit-txt-10')?.availableStock || 0;

    const reserved = await repository.reserveStoreItems(MOCK_TENANT.id, {
      admissionNo: 'DPGA/2021/1045',
      studentName: 'Rohan Mehra',
      gradeClass: 'Class 10A',
      requestedItems: [{ itemId: 'kit-txt-10', quantity: 1 }],
    });

    expect(reserved.catalog.find((i) => i.id === 'kit-txt-10')?.availableStock).toBe(
      initialQty - 1
    );
    expect(reserved.orders.some((o) => o.id === reserved.order.id)).toBe(true);

    const collected = await repository.collectStoreOrder(MOCK_TENANT.id, reserved.order.id);
    expect(collected.orders.find((o) => o.id === reserved.order.id)?.fulfillmentStatus).toBe(
      'COLLECTED'
    );
  });
});
