import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/context/AuthContext';

/**
 * This component handles authentication redirection.
 * It redirects to dashboard when authenticated, and stays put if not.
 */
const AuthRedirect = () => {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Logic to redirect to dashboard when authenticated
    if (isAuthenticated && user) {
      console.log('User is authenticated, redirecting to dashboard');
      setLocation('/');
    }
  }, [isAuthenticated, user, setLocation]);

  // This component doesn't render anything
  return null;
};

export default AuthRedirect;