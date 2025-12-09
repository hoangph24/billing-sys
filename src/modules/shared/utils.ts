import { randomUUID } from 'crypto';

const MONEY_FACTOR = 100; // cents

export const roundMoney = (value: number): number =>
  Math.round((value + Number.EPSILON) * MONEY_FACTOR) / MONEY_FACTOR;

// Ensures value is finite and non-negative (allowing zero).
export const assertAmount = (value: number, field: string) => {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    throw new Error(`${field} must be a finite number`);
  }
  if (value < 0) {
    throw new Error(`${field} must be zero or positive`);
  }
};

// Ensures value is strictly positive.
export const assertPositive = (value: number, field: string) => {
  if (value <= 0) {
    throw new Error(`${field} must be greater than zero`);
  }
};

// Uses existing id when provided; otherwise generates a UUID.
export const ensureId = (existingId?: string): string =>
  existingId && existingId.trim().length > 0 ? existingId : randomUUID();

