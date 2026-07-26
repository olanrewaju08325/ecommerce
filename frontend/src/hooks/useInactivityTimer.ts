import { useEffect, useRef } from 'react';

export function useInactivityTimer(timeoutMinutes: number = 30) {
  const timeoutId = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleActivity = () => {
      if (timeoutId.current) {
        clearTimeout(timeoutId.current);
      }
      
      timeoutId.current = setTimeout(() => {
        // Log out user
        localStorage.removeItem("admin_token");
        // Clear cookie if possible, though HttpOnly cookies are cleared by backend.
        // Redirect to login
        window.location.href = "/admin/login?reason=timeout";
      }, timeoutMinutes * 60 * 1000);
    };

    // Listen for these events
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Start timer on mount
    handleActivity();

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
      if (timeoutId.current) {
        clearTimeout(timeoutId.current);
      }
    };
  }, [timeoutMinutes]);
}
