import { z } from 'zod';
import {
  ADMIN_REPORT_ACTIONS,
  AGE_RANGES,
  HOME_TYPES,
  NEUTERED_OPTIONS,
  PET_EXPERIENCES,
  PET_GENDERS,
  PET_STATUSES,
  PET_TYPES,
  REPORT_REASONS,
  SUPPORTED_CITIES,
  TEMPERAMENT_TAGS,
  VACCINATED_OPTIONS,
} from './enums';
import {
  PRICE_BLOCK_MESSAGE,
  containsPricePattern,
  normalizeIndianPhone,
} from './price-filter';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export const IndianPhoneSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const normalized = normalizeIndianPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid 10-digit Indian mobile number (+91).',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(255, 'Email must be 255 characters or fewer.');

export const RequestOtpSchema = z.object({
  email: EmailSchema,
});

export const VerifyOtpSchema = z.object({
  email: EmailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit OTP code.'),
});

export const CitySchema = z.enum(SUPPORTED_CITIES);

export const UpdateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(60, 'Name must be 60 characters or fewer.'),
  city: CitySchema,
  phone: IndianPhoneSchema,
});

const NoPriceReasonSchema = z
  .string()
  .trim()
  .min(10, 'Reason must be at least 10 characters.')
  .max(500, 'Reason must be 500 characters or fewer.')
  .refine((val) => !containsPricePattern(val), {
    message: PRICE_BLOCK_MESSAGE,
  });

export const CreatePetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Pet name is required.')
    .max(40, 'Pet name must be 40 characters or fewer.'),
  type: z.enum(PET_TYPES),
  breed: z
    .string()
    .trim()
    .max(40, 'Breed must be 40 characters or fewer.')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  ageMonths: z.coerce
    .number()
    .int('Age must be a whole number of months.')
    .min(0, 'Age cannot be negative.')
    .max(300, 'Age cannot exceed 300 months.'),
  gender: z.enum(PET_GENDERS),
  vaccinated: z.enum(VACCINATED_OPTIONS),
  neutered: z.enum(NEUTERED_OPTIONS),
  temperament: z.array(z.enum(TEMPERAMENT_TAGS)).max(6).default([]),
  reason: NoPriceReasonSchema,
  city: CitySchema.optional(),
  area: z
    .string()
    .trim()
    .max(60, 'Area must be 60 characters or fewer.')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export const UpdatePetSchema = CreatePetSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: 'Provide at least one field to update.' },
);

export const UpdatePetStatusSchema = z.object({
  status: z.enum(PET_STATUSES),
  adoptedRequestId: z.string().uuid().optional(),
});

export const BrowsePetsQuerySchema = z.object({
  city: CitySchema.optional(),
  type: z.enum(PET_TYPES).optional(),
  age: z.enum(AGE_RANGES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const CreateVisitRequestSchema = z
  .object({
    homeType: z.enum(HOME_TYPES),
    hasOtherPets: z.boolean(),
    otherPetsNote: z
      .string()
      .trim()
      .max(100, 'Note must be 100 characters or fewer.')
      .optional()
      .or(z.literal(''))
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    experience: z.enum(PET_EXPERIENCES),
    message: z
      .string()
      .trim()
      .min(20, 'Message must be at least 20 characters.')
      .max(500, 'Message must be 500 characters or fewer.'),
  })
  .superRefine((data, ctx) => {
    if (data.hasOtherPets && !data.otherPetsNote) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['otherPetsNote'],
        message: 'Please mention which other pets you have.',
      });
    }
  });

export const DecideVisitRequestSchema = z.object({
  action: z.enum(['approve', 'decline', 'cancel']),
});

export const CreateReportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS),
    details: z
      .string()
      .trim()
      .max(300, 'Details must be 300 characters or fewer.')
      .optional()
      .or(z.literal(''))
      .transform((v) => (v && v.length > 0 ? v : undefined)),
  })
  .superRefine((data, ctx) => {
    if (data.reason === 'other' && !data.details) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['details'],
        message: 'Please provide details when selecting "Other".',
      });
    }
  });

export const ResolveReportSchema = z.object({
  action: z.enum(ADMIN_REPORT_ACTIONS),
});

export type RequestOtpInput = z.infer<typeof RequestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof VerifyOtpSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type CreatePetInput = z.infer<typeof CreatePetSchema>;
export type UpdatePetInput = z.infer<typeof UpdatePetSchema>;
export type UpdatePetStatusInput = z.infer<typeof UpdatePetStatusSchema>;
export type BrowsePetsQuery = z.infer<typeof BrowsePetsQuerySchema>;
export type CreateVisitRequestInput = z.infer<typeof CreateVisitRequestSchema>;
export type DecideVisitRequestInput = z.infer<typeof DecideVisitRequestSchema>;
export type CreateReportInput = z.infer<typeof CreateReportSchema>;
export type ResolveReportInput = z.infer<typeof ResolveReportSchema>;
