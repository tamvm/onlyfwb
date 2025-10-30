import React, { useEffect, useState } from 'react';
import { supabase } from '@/api/supabaseClient';
import Login from '@/pages/Login';

export default function AuthWrapper({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      try {
        console.log('AuthWrapper: Getting session...');
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('AuthWrapper: Session error:', error);
          throw error;
        }
        console.log('AuthWrapper: Session result:', session ? 'User logged in' : 'No user');
        setUser(session?.user ?? null);
        setLoading(false);
      } catch (error) {
        console.error('AuthWrapper: Failed to get session:', error);
        setLoading(false);
        throw error;
      }
    };

    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('AuthWrapper: Auth state changed:', event, session ? 'User present' : 'No user');
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return children;
}