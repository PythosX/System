import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AIOrb } from '@/components/system/AIOrb';
import { AuthProvider } from '@/hooks/useAuth';
import { AuthPage } from '@/features/auth/AuthPage';
import { App } from '@/app/App';

describe('AIOrb', () => {
  it('renders all four states and handles click', () => {
    const onClick = vi.fn();
    const { rerender } = render(<AIOrb state="idle" onClick={onClick} />);
    const btn = screen.getByRole('button', { name: /toggle ai companion/i });
    expect(btn).toHaveAttribute('data-orb-state', 'idle');

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<AIOrb state="listening" />);
    expect(screen.getByRole('button')).toHaveAttribute('data-orb-state', 'listening');

    rerender(<AIOrb state="thinking" />);
    expect(screen.getByRole('button')).toHaveAttribute('data-orb-state', 'thinking');

    rerender(<AIOrb state="responding" />);
    expect(screen.getByRole('button')).toHaveAttribute('data-orb-state', 'responding');
  });
});

describe('AuthPage', () => {
  it('shows Supabase configuration notice and allows switching to sign-up', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <MemoryRouter>
            <AuthPage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText(/Supabase Not Configured/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore in Local Demo Mode/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));
    expect(screen.getByLabelText(/Display Name/i)).toBeInTheDocument();
  });
});

describe('App Demo Mode Flow', () => {
  it('enters Demo Mode and displays the Dashboard with real demo records', async () => {
    render(<App />);
    const demoBtn = await screen.findByRole('button', { name: /Explore in Local Demo Mode/i });
    fireEvent.click(demoBtn);

    expect(await screen.findByText(/Welcome back, Demo Operator/i)).toBeInTheDocument();
    expect(screen.getByText(/^Demo Mode$/i)).toBeInTheDocument();
  });
});
