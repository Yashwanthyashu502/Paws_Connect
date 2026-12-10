import { describe, expect, it } from 'vitest';
import {
  CreatePetSchema,
  CreateReportSchema,
  CreateVisitRequestSchema,
  PRICE_BLOCK_MESSAGE,
  RequestOtpSchema,
  containsPricePattern,
  formatPetAge,
  normalizeIndianPhone,
} from './index';

describe('normalizeIndianPhone', () => {
  it('accepts 10-digit Indian mobile numbers and formats E.164', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('+919876543210');
  });

  it('rejects invalid numbers', () => {
    expect(normalizeIndianPhone('1234567890')).toBeNull();
    expect(normalizeIndianPhone('98765')).toBeNull();
  });
});

describe('RequestOtpSchema', () => {
  it('normalizes valid email', () => {
    const parsed = RequestOtpSchema.parse({ email: '  Yashu@Example.com ' });
    expect(parsed.email).toBe('yashu@example.com');
  });

  it('rejects invalid email', () => {
    expect(() => RequestOtpSchema.parse({ email: 'not-an-email' })).toThrow();
  });
});

describe('containsPricePattern & CreatePetSchema', () => {
  it('blocks price patterns in reason', () => {
    expect(containsPricePattern('Asking ₹2000 for vaccination')).toBe(true);
    expect(containsPricePattern('Rs. 500 only')).toBe(true);
    expect(containsPricePattern('2500/- for food')).toBe(true);
    expect(containsPricePattern('Adoption fee price is low')).toBe(true);
    expect(containsPricePattern('Moving to another apartment next month')).toBe(
      false,
    );
  });

  it('rejects pet listing containing price with PRD message', () => {
    const res = CreatePetSchema.safeParse({
      name: 'Bruno',
      type: 'dog',
      ageMonths: 6,
      gender: 'male',
      vaccinated: 'yes',
      neutered: 'no',
      reason: 'Need Rs. 1500 to cover puppy shots before rehoming.',
      city: 'Mangaluru',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(PRICE_BLOCK_MESSAGE);
    }
  });
});

describe('CreateVisitRequestSchema & CreateReportSchema', () => {
  it('requires otherPetsNote when hasOtherPets is true', () => {
    const res = CreateVisitRequestSchema.safeParse({
      homeType: 'apartment',
      hasOtherPets: true,
      experience: 'some',
      message: 'We have a calm home and would love to meet Bruno soon.',
    });
    expect(res.success).toBe(false);
  });

  it('requires details when report reason is other', () => {
    const res = CreateReportSchema.safeParse({ reason: 'other' });
    expect(res.success).toBe(false);
  });
});

describe('formatPetAge', () => {
  it('formats months and years cleanly', () => {
    expect(formatPetAge(0)).toBe('Under 1 month');
    expect(formatPetAge(6)).toBe('6 months');
    expect(formatPetAge(14)).toBe('1 yr 2 mos');
    expect(formatPetAge(24)).toBe('2 yrs');
  });
});
