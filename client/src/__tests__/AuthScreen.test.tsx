import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import AuthScreen from '../components/AuthScreen';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Set window origin for absolute URLs
Object.defineProperty(window, 'origin', {
  value: 'http://localhost:3000',
  writable: true,
});

// Mock window.location
const mockLocation = {
  href: '',
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true,
});

// Mock the toast
vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

describe('AuthScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocation.href = '';
    
    // Setup default mock for fetch
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ username: 'admin', id: 1, role: 'Administrator' }),
    });
  });

  it('renders the login form', () => {
    render(<AuthScreen />);
    
    // Check that key elements are present
    expect(screen.getByText(/ESCO AUTOMATION/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/ENTER ACCESS CODE/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /AUTHENTICATE/i })).toBeInTheDocument();
  });

  it('handles access code input', () => {
    render(<AuthScreen />);
    
    const input = screen.getByPlaceholderText(/ENTER ACCESS CODE/i);
    fireEvent.change(input, { target: { value: 'ADMIN123' } });
    
    expect(input).toHaveValue('ADMIN123');
  });

  it('submits the form with access code', async () => {
    render(<AuthScreen />);
    
    const input = screen.getByPlaceholderText(/ENTER ACCESS CODE/i);
    fireEvent.change(input, { target: { value: 'ADMIN123' } });
    
    const button = screen.getByRole('button', { name: /AUTHENTICATE/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accessCode: 'ADMIN123' }),
        credentials: 'include',
      });
      expect(mockLocation.href).toBe('/');
    });
  });

  it('shows an error message when login fails', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ message: 'Invalid access code' }),
    });
    
    render(<AuthScreen />);
    
    const input = screen.getByPlaceholderText(/ENTER ACCESS CODE/i);
    fireEvent.change(input, { target: { value: 'WRONG_CODE' } });
    
    const button = screen.getByRole('button', { name: /AUTHENTICATE/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText(/Invalid access code/i)).toBeInTheDocument();
    });
  });
});