import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { AuthProvider } from './lib/auth';

function renderWithRoute(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('PawsConnect Web', () => {
  beforeEach(() => {
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/me')) {
          return new Response(
            JSON.stringify({
              error: { code: 'UNAUTHORIZED', message: 'Not logged in' },
            }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/pets/11111111-1111-4111-8111-111111111111')) {
          return new Response(
            JSON.stringify({
              id: '11111111-1111-4111-8111-111111111111',
              name: 'Poppy',
              type: 'dog',
              breed: 'Husky',
              ageMonths: 3,
              gender: 'male',
              vaccinated: 'yes',
              neutered: 'no',
              temperament: ['friendly'],
              reason: 'Looking for a loving home in Mangaluru.',
              city: 'Mangaluru',
              area: 'Kadri',
              status: 'available',
              adoptedAt: null,
              createdAt: new Date().toISOString(),
              listedDaysAgo: 1,
              ownerFirstName: 'Yashwanth',
              photos: [],
              isOwner: false,
              hasPendingRequest: false,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/pets')) {
          return new Response(
            JSON.stringify({
              items: [
                {
                  id: '11111111-1111-4111-8111-111111111111',
                  name: 'Poppy',
                  type: 'dog',
                  breed: 'Husky',
                  ageMonths: 3,
                  gender: 'male',
                  city: 'Mangaluru',
                  area: 'Kadri',
                  status: 'available',
                  firstPhotoUrl: null,
                  createdAt: new Date().toISOString(),
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
              totalPages: 1,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({}), { status: 200 });
      }),
    );
  });

  it('renders HomePage headline, How it works, and capitalized pet card tag', async () => {
    renderWithRoute('/');
    expect(screen.getByText(/Adopt\./i)).toBeInTheDocument();
    expect(screen.getByText(/Don't Buy\./i)).toBeInTheDocument();
    expect(screen.getByText(/How it works/i)).toBeInTheDocument();
    expect(await screen.findByText('Poppy')).toBeInTheDocument();
    expect(screen.getByText('Dog')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('sets per-page document title and consistent Request a visit CTA on PetDetailPage', async () => {
    renderWithRoute('/pets/11111111-1111-4111-8111-111111111111');
    expect(
      await screen.findByRole('button', { name: /Request a visit/i }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Poppy, Husky for adoption | PawsConnect');
  });

  it('shows inline error for invalid email address on LoginPage', async () => {
    const user = userEvent.setup();
    renderWithRoute('/login');

    const input = screen.getByLabelText(/Email Address/i);
    await user.type(input, 'not-an-email');
    await user.click(
      screen.getByRole('button', { name: /Send Verification Code/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /valid email address/i,
      );
    });
  });

  it('renders Safety Guide page with updated copy', () => {
    renderWithRoute('/safety');
    expect(screen.getByText(/PawsConnect Safety Guide/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Phone numbers are shared only after a visit request is approved/i,
      ),
    ).toBeInTheDocument();
  });
});
