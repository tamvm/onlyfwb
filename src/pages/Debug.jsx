import React, { useState, useEffect } from 'react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';

export default function Debug() {
  const [status, setStatus] = useState('Testing...');
  const [tests, setTests] = useState([]);

  const addTest = (name, success, message) => {
    setTests(prev => [...prev, { name, success, message }]);
  };

  const runTests = async () => {
    setTests([]);
    setStatus('Running tests...');

    try {
      // Test 1: Environment variables
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      const appMode = import.meta.env.VITE_APP_MODE;

      addTest('Environment Variables',
        !!(supabaseUrl && supabaseKey),
        `Mode: ${appMode}, URL: ${supabaseUrl ? 'Set' : 'Missing'}, Key: ${supabaseKey ? 'Set' : 'Missing'}`
      );

      if (!supabaseUrl || !supabaseKey) {
        setStatus('Environment variables missing');
        return;
      }

      // Test 2: Supabase connection
      try {
        const { data, error } = await supabase.auth.getSession();
        addTest('Supabase Connection', !error, error ? error.message : 'Connected successfully');
      } catch (error) {
        addTest('Supabase Connection', false, `Connection failed: ${error.message}`);
        setStatus('Supabase connection failed');
        return;
      }

      // Test 3: Database tables
      try {
        const { data, error } = await supabase.from('profiles').select('count').limit(1);
        addTest('Profiles Table', !error, error ? error.message : 'Table exists');
      } catch (error) {
        addTest('Profiles Table', false, `Table check failed: ${error.message}`);
      }

      try {
        const { data, error } = await supabase.from('agencies').select('count').limit(1);
        addTest('Agencies Table', !error, error ? error.message : 'Table exists');
      } catch (error) {
        addTest('Agencies Table', false, `Table check failed: ${error.message}`);
      }

      // Test 4: Try creating a test user
      try {
        const { data, error } = await supabase.auth.signUp({
          email: `test-${Date.now()}@example.com`,
          password: 'testpassword123'
        });
        addTest('User Creation', !error, error ? error.message : 'User creation works');
      } catch (error) {
        addTest('User Creation', false, `Failed: ${error.message}`);
      }

      setStatus('Tests completed');
    } catch (error) {
      addTest('General Error', false, error.message);
      setStatus(`Error: ${error.message}`);
    }
  };

  useEffect(() => {
    runTests();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">ONLYFWB Portal - Debug Mode</h1>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Status: {status}</h2>
          <Button onClick={runTests} className="mb-4">
            Re-run Tests
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Test Results</h2>
          <div className="space-y-3">
            {tests.map((test, index) => (
              <div key={index} className={`p-3 rounded border-l-4 ${
                test.success ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'
              }`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{test.name}</h3>
                  <span className={`text-sm font-bold ${
                    test.success ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {test.success ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{test.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h2 className="text-xl font-semibold mb-4">Setup Instructions</h2>
          <div className="text-sm space-y-2">
            <p><strong>1. Check your .env file</strong> - Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set</p>
            <p><strong>2. Create Supabase project</strong> - Go to supabase.com and create a new project</p>
            <p><strong>3. Run database schema</strong> - Copy supabase-schema.sql to your SQL Editor in Supabase</p>
            <p><strong>4. Update environment variables</strong> - Add your project URL and anon key to .env</p>
          </div>
        </div>
      </div>
    </div>
  );
}