import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://tnpzibxbwoertwcpuvdy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRucHppYnhid29lcnR3Y3B1dmR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk0MTIyNTAsImV4cCI6MjA3NDk4ODI1MH0.KA4i1tAMe4A8pXQKHrKdWUH_fi8QHkp7hIV_Mu_ksGY';

export const supabase = createClient(supabaseUrl, supabaseKey);