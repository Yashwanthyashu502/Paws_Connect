import type {
  AdminReportAction,
  AgeRange,
  ApiErrorBody,
  CreatePetInput,
  CreateReportInput,
  CreateVisitRequestInput,
  DecideVisitRequestInput,
  PetGender,
  PetStatus,
  PetType,
  SupportedCity,
  UpdatePetInput,
  UpdatePetStatusInput,
  UpdateProfileInput,
} from '@pawsconnect/shared';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export function resolvePhotoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  if (url.startsWith('/uploads/') && API_BASE.startsWith('http')) {
    const origin = API_BASE.replace(/\/api\/v1\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
}

export function formatPetTypeLabel(type: string): string {
  if (!type) return 'Pet';
  return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
}

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  city: string | null;
  role: 'user' | 'admin';
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface PetPhoto {
  id: string;
  url: string;
  position: number;
}

export interface PetSummary {
  id: string;
  name: string;
  type: PetType;
  breed: string | null;
  ageMonths: number;
  gender: PetGender;
  city: string;
  area: string | null;
  status: PetStatus;
  firstPhotoUrl: string | null;
  createdAt: string;
}

export interface PetDetail extends PetSummary {
  vaccinated: 'yes' | 'no' | 'partially' | 'unknown';
  neutered: 'yes' | 'no' | 'unknown';
  temperament: string[];
  reason: string;
  adoptedAt: string | null;
  listedDaysAgo: number;
  ownerFirstName: string;
  photos: PetPhoto[];
  isOwner: boolean;
  hasPendingRequest: boolean;
}

export interface MyPetItem extends PetDetail {
  pendingRequestCount: number;
  approvedRequestCount: number;
}

export interface PetVisitRequest {
  id: string;
  petId: string;
  requesterFirstName: string;
  requesterCity: string | null;
  homeType: string;
  hasOtherPets: boolean;
  otherPetsNote: string | null;
  experience: string;
  message: string;
  status: 'pending' | 'approved' | 'declined' | 'cancelled';
  decidedAt: string | null;
  createdAt: string;
}

export interface MyVisitRequest {
  id: string;
  petId: string;
  petName: string;
  petType: PetType;
  petCity: string;
  petArea: string | null;
  petStatus: PetStatus;
  petFirstPhotoUrl: string | null;
  ownerFirstName: string;
  homeType: string;
  hasOtherPets: boolean;
  otherPetsNote: string | null;
  experience: string;
  message: string;
  status: 'pending' | 'approved' | 'declined' | 'cancelled';
  decidedAt: string | null;
  createdAt: string;
}

export interface ApprovedContact {
  phone: string;
  firstName: string;
  whatsappUrl: string;
}

export interface AdminReport {
  id: string;
  petId: string;
  petName: string;
  petType: PetType;
  petCity: string;
  petArea: string | null;
  petStatus: PetStatus;
  petRemovedReason: string | null;
  petFirstPhotoUrl: string | null;
  ownerFirstName: string;
  reporterFirstName: string;
  reason: string;
  details: string | null;
  createdAt: string;
}

export interface AdminMetrics {
  activeListings: number;
  visitRequestsTotal: number;
  visitRequestsApproved: number;
  petsAdopted: number;
  openReports: number;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!res.ok) {
    const errBody = data as ApiErrorBody | null;
    throw new ApiClientError(
      errBody?.error?.code ?? 'REQUEST_FAILED',
      errBody?.error?.message ?? 'Something went wrong. Please try again.',
      res.status,
    );
  }

  return data as T;
}

export const api = {
  requestOtp: (email: string) =>
    apiRequest<{ message: string; expiresInSeconds: number }>(
      '/auth/otp/request',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    ),

  verifyOtp: (email: string, code: string) =>
    apiRequest<{ user: AuthUser; needsOnboarding: boolean }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    }),

  logout: () =>
    apiRequest<{ ok: true }>('/auth/logout', { method: 'POST' }),

  getMe: () => apiRequest<{ user: AuthUser }>('/me'),

  updateMe: (input: UpdateProfileInput) =>
    apiRequest<{ user: AuthUser }>('/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  deleteMe: () => apiRequest<{ ok: true }>('/me', { method: 'DELETE' }),

  browsePets: (params: {
    city?: SupportedCity;
    type?: PetType;
    age?: AgeRange;
    page?: number;
  }) => {
    const search = new URLSearchParams();
    if (params.city) search.set('city', params.city);
    if (params.type) search.set('type', params.type);
    if (params.age) search.set('age', params.age);
    if (params.page) search.set('page', String(params.page));
    const qs = search.toString();
    return apiRequest<{
      items: PetSummary[];
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    }>(`/pets${qs ? `?${qs}` : ''}`);
  },

  getPet: (id: string) => apiRequest<PetDetail>(`/pets/${id}`),

  getMyPets: () => apiRequest<{ items: MyPetItem[] }>('/me/pets'),

  createPet: (input: CreatePetInput) =>
    apiRequest<PetDetail>('/pets', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updatePet: (id: string, input: UpdatePetInput) =>
    apiRequest<PetDetail>(`/pets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  updatePetStatus: (id: string, input: UpdatePetStatusInput) =>
    apiRequest<PetDetail>(`/pets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  uploadPetPhotos: (id: string, files: File[]) => {
    const formData = new FormData();
    files.forEach((f) => formData.append('photos', f));
    return apiRequest<{ photos: PetPhoto[] }>(`/pets/${id}/photos`, {
      method: 'POST',
      body: formData,
    });
  },

  reorderPetPhotos: (id: string, photoIds: string[]) =>
    apiRequest<{ photos: PetPhoto[] }>(`/pets/${id}/photos/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ photoIds }),
    }),

  deletePetPhoto: (id: string, photoId: string) =>
    apiRequest<{ photos: PetPhoto[] }>(`/pets/${id}/photos/${photoId}`, {
      method: 'DELETE',
    }),

  createVisitRequest: (petId: string, input: CreateVisitRequestInput) =>
    apiRequest<MyVisitRequest>(`/pets/${petId}/visit-requests`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getPetVisitRequests: (petId: string) =>
    apiRequest<{ items: PetVisitRequest[] }>(`/pets/${petId}/visit-requests`),

  getMyVisitRequests: () =>
    apiRequest<{ items: MyVisitRequest[] }>('/me/visit-requests'),

  decideVisitRequest: (id: string, input: DecideVisitRequestInput) =>
    apiRequest<{ id: string; status: string; decidedAt: string | null }>(
      `/visit-requests/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    ),

  getApprovedContact: (id: string) =>
    apiRequest<ApprovedContact>(`/visit-requests/${id}/contact`),

  reportPet: (petId: string, input: CreateReportInput) =>
    apiRequest<{ id: string; autoHidden: boolean }>(`/pets/${petId}/reports`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getAdminReports: () =>
    apiRequest<{ reports: AdminReport[]; metrics: AdminMetrics }>(
      '/admin/reports',
    ),

  resolveAdminReport: (id: string, action: AdminReportAction) =>
    apiRequest<{ ok: true; action: AdminReportAction }>(
      `/admin/reports/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      },
    ),
};
