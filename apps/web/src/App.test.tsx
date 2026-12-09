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
        if (url.includes('/pets')) {
          return new Response(
            JSON.stringify({
              items: [
                {
                  id: '11111111-1111-4111-8111-111111111111',
                  name: 'Poppy',
                  type: 'dog',
                  breed: 'Indie',
                  ageMonths: 4,
                  gender: 'female',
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

  it('renders HomePage headline and How it works timeline', async () => {
    renderWithRoute('/');
    expect(screen.getByText(/Adopt\./i)).toBeInTheDocument();
    expect(screen.getByText(/Don't Buy\./i)).toBeInTheDocument();
    expect(screen.getByText(/How it works/i)).toBeInTheDocument();
    expect(await screen.findByText('Poppy')).toBeInTheDocument();
  });

  it('shows inline error for invalid Indian mobile number on LoginPage', async () => {
    const user = userEvent.setup();
    renderWithRoute('/login');

    const input = screen.getByLabelText(/Indian Mobile Number/i);
    await user.type(input, '12345');
    await user.click(screen.getByRole('button', { name: /Send OTP/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /10-digit Indian mobile number/i,
      );
    });
  });

  it('renders Safety Guide page with free-adoption rules', () => {
    renderWithRoute('/safety');
    expect(screen.getByText(/PawsConnect Safety Guide/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Never pay any “fee” upfront/i),
    ).toBeInTheDocument();
  });
});
