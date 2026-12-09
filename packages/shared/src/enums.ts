export const SUPPORTED_CITIES = ['Mangaluru'] as const;
export type SupportedCity = (typeof SUPPORTED_CITIES)[number];

export const PET_TYPES = ['dog', 'cat', 'bird', 'other'] as const;
export type PetType = (typeof PET_TYPES)[number];

export const PET_GENDERS = ['male', 'female', 'unknown'] as const;
export type PetGender = (typeof PET_GENDERS)[number];

export const VACCINATED_OPTIONS = ['yes', 'no', 'partially', 'unknown'] as const;
export type VaccinatedStatus = (typeof VACCINATED_OPTIONS)[number];

export const NEUTERED_OPTIONS = ['yes', 'no', 'unknown'] as const;
export type NeuteredStatus = (typeof NEUTERED_OPTIONS)[number];

export const PET_STATUSES = ['available', 'reserved', 'adopted', 'removed'] as const;
export type PetStatus = (typeof PET_STATUSES)[number];

export const REQUEST_STATUSES = ['pending', 'approved', 'declined', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const TEMPERAMENT_TAGS = [
  'friendly',
  'calm',
  'playful',
  'shy',
  'good_with_kids',
  'good_with_other_pets',
] as const;
export type TemperamentTag = (typeof TEMPERAMENT_TAGS)[number];

export const TEMPERAMENT_LABELS: Record<TemperamentTag, string> = {
  friendly: 'Friendly',
  calm: 'Calm',
  playful: 'Playful',
  shy: 'Shy',
  good_with_kids: 'Good with kids',
  good_with_other_pets: 'Good with other pets',
};

export const AGE_RANGES = ['puppy_kitten', 'young', 'adult', 'senior'] as const;
export type AgeRange = (typeof AGE_RANGES)[number];

export const AGE_RANGE_LABELS: Record<AgeRange, string> = {
  puppy_kitten: 'Puppy / Kitten (< 1 yr)',
  young: 'Young (1–3 yrs)',
  adult: 'Adult (3–8 yrs)',
  senior: 'Senior (8+ yrs)',
};

export const HOME_TYPES = ['apartment', 'independent_house', 'other'] as const;
export type HomeType = (typeof HOME_TYPES)[number];

export const PET_EXPERIENCES = ['first_time', 'some', 'experienced'] as const;
export type PetExperience = (typeof PET_EXPERIENCES)[number];

export const REPORT_REASONS = [
  'selling_money',
  'fake_spam',
  'animal_welfare',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  selling_money: 'Selling / asking for money',
  fake_spam: 'Fake or spam',
  animal_welfare: 'Animal welfare concern',
  other: 'Other',
};

export const ADMIN_REPORT_ACTIONS = [
  'dismiss',
  'remove_listing',
  'block_user',
] as const;
export type AdminReportAction = (typeof ADMIN_REPORT_ACTIONS)[number];
