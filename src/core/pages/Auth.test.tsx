import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Auth from './Auth';

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@/core/systems/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    signIn: mocks.signIn,
    loading: false,
    user: null,
    isAuthorized: false,
    currentCompany: null,
    companyReady: false,
  }),
}));

vi.mock('@/core/ui/hooks/useToast', () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock('@/core/lib/supabase', () => ({
  supabase: {
    auth: { signUp: vi.fn() },
    functions: { invoke: vi.fn() },
    from: vi.fn(),
  },
}));

describe('Auth login', () => {
  beforeEach(() => {
    mocks.signIn.mockReset();
    mocks.toast.mockReset();
    localStorage.clear();
  });

  it('submits values populated directly in the form by a password manager', async () => {
    mocks.signIn.mockResolvedValue({ error: null });
    render(
      <MemoryRouter initialEntries={['/auth/moveis']}>
        <Auth />
      </MemoryRouter>,
    );

    const emailInput = screen.getByLabelText('E-mail', { selector: '#login-email' });
    const passwordInput = screen.getByLabelText('Senha', { selector: '#login-password' });
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;

    valueSetter?.call(emailInput, 'vendedora@exemplo.com');
    valueSetter?.call(passwordInput, 'senha-autopreenchida');
    fireEvent.submit(emailInput.closest('form') as HTMLFormElement);

    await waitFor(() => {
      expect(mocks.signIn).toHaveBeenCalledWith('vendedora@exemplo.com', 'senha-autopreenchida');
    });
    expect(localStorage.getItem('selected_company')).toBe('MOVEIS');
  });

  it('shows an accessible inline error when authentication fails', async () => {
    mocks.signIn.mockResolvedValue({ error: new Error('[AUTH] signIn timeout (15000ms)') });
    render(
      <MemoryRouter initialEntries={['/auth/moveis']}>
        <Auth />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('E-mail', { selector: '#login-email' }), {
      target: { value: 'vendedora@exemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha', { selector: '#login-password' }), {
      target: { value: 'senha' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('servidor demorou para responder');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });
});
