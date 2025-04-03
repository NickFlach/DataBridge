import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../mocks/server';
import AuthScreen from '../components/AuthScreen';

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
    // Reset location.href between tests
    mockLocation.href = '';
    
    // Set up default success response
    server.use(
      http.post('/api/auth/login', () => {
        return HttpResponse.json({ 
          username: 'admin', 
          id: 1, 
          role: 'Administrator' 
        });
      })
    );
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
    const navigateSpy = vi.spyOn(mockLocation, 'href', 'set');
    
    render(<AuthScreen />);
    
    const input = screen.getByPlaceholderText(/ENTER ACCESS CODE/i);
    fireEvent.change(input, { target: { value: 'ADMIN123' } });
    
    const button = screen.getByRole('button', { name: /AUTHENTICATE/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      // We check if navigation was attempted
      expect(navigateSpy).toHaveBeenCalledWith('/');
    });
  });

  it('shows an error message when login fails', async () => {
    // Override the default handler to return an error
    server.use(
      http.post('/api/auth/login', () => {
        return HttpResponse.json(
          { message: 'Invalid access code' },
          { status: 401 }
        );
      })
    );
    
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