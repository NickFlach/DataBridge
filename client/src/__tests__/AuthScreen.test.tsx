import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, beforeAll, afterAll } from 'vitest';
import AuthScreen from '../components/AuthScreen';
import { server } from '../mocks/server';

// Disable MSW for these tests
beforeAll(() => {
  server.close();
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

// Create a fetch mock
const mockFetch = vi.fn();

// Override global fetch
global.fetch = mockFetch;

describe('AuthScreen', () => {
  beforeEach(() => {
    // Reset mocks and state
    vi.clearAllMocks();
    mockLocation.href = '';
    
    // Default successful response
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ 
        username: 'admin', 
        id: 1, 
        role: 'Administrator' 
      })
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
    // Create a spy to track navigation changes
    const hrefSpy = vi.spyOn(mockLocation, 'href', 'set');
    
    render(<AuthScreen />);
    
    const input = screen.getByPlaceholderText(/ENTER ACCESS CODE/i);
    fireEvent.change(input, { target: { value: 'ADMIN123' } });
    
    const button = screen.getByRole('button', { name: /AUTHENTICATE/i });
    fireEvent.click(button);
    
    // Check fetch was called with right params
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accessCode: 'ADMIN123' }),
      credentials: 'include',
    });
    
    // Wait for navigation
    await waitFor(() => {
      expect(hrefSpy).toHaveBeenCalledWith('/');
    });
  });

  it('shows an error message when login fails', async () => {
    // Override with error response
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ message: 'Invalid access code' })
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