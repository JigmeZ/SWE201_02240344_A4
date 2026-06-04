import { supabase } from './supabase';

const USER_ID = process.env.EXPO_PUBLIC_USER_ID || 'device-001';

// Save push token to Supabase
export async function registerToken(token) {
  const { error } = await supabase
    .from('push_tokens')
    .upsert({ user_id: USER_ID, token }, { onConflict: 'user_id' });

  if (error) throw error;
}

// Fetch all tasks for this user
export async function fetchTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', USER_ID)
    .order('due_time', { ascending: true });

  if (error) throw error;
  return data;
}

// Create a new task
export async function createTask(task) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({ ...task, user_id: USER_ID })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Update a task (e.g. save notification_id or toggle)
export async function updateTask(id, updates) {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Delete a task
export async function deleteTask(id) {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id);

  if (error) throw error;
}