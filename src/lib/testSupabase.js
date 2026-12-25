// Test file to verify Supabase connection and structure
import { supabase } from './supabaseClient';

export async function testSupabaseConnection() {
  try {
    // Test 1: Check if we can connect to Supabase
    const { data, error } = await supabase
      .from('polls')
      .select('*')
      .limit(1);

    if (error) {
      console.error('Supabase connection test failed:', error.message);
      return { success: false, error: error.message };
    }

    console.log('Supabase connection successful');
    console.log('Sample data:', data);

    return { success: true, data };
  } catch (err) {
    console.error('Unexpected error in Supabase test:', err);
    return { success: false, error: err.message };
  }
}

export async function getPollsFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('polls')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch polls: ${error.message}`);
    }

    return data;
  } catch (err) {
    console.error('Error fetching polls from Supabase:', err);
    throw err;
  }
}