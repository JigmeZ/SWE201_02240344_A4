// Simple Node script to validate Supabase connection and insert/select from 'tasks' table
// Usage: node scripts/test_supabase.js

require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY",
  );
  process.exit(1);
}

// Ensure URL does not include /rest/v1
const normalizedUrl = url.replace(/\/rest\/v1\/?$/, "");

const supabase = createClient(normalizedUrl, key);

async function test() {
  try {
    console.log("Using Supabase URL:", normalizedUrl);
    const { data, error } = await supabase.from("tasks").select("*").limit(1);
    if (error) {
      console.error("Select error:", error);
    } else {
      console.log("Select OK, sample rows:", data);
    }

    // Try insert (non-destructive) — insert a test row then delete it
    const now = new Date().toISOString();
    const testRow = {
      title: "TEST_ROW from sanity script",
      description: "temp",
      due_time: now,
      notifications_enabled: false,
      user_id: process.env.EXPO_PUBLIC_USER_ID || "device-001",
    };

    const insertRes = await supabase
      .from("tasks")
      .insert(testRow)
      .select()
      .single();
    if (insertRes.error) {
      console.error("Insert error:", insertRes.error);
    } else {
      console.log("Insert OK, id:", insertRes.data.id);
      // cleanup
      const del = await supabase
        .from("tasks")
        .delete()
        .eq("id", insertRes.data.id);
      if (del.error) console.error("Cleanup delete error:", del.error);
      else console.log("Cleanup delete OK");
    }
  } catch (e) {
    console.error("Unexpected error:", e.message || e);
  }
}

test();
