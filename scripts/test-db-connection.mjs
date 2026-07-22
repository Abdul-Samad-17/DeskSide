import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("❌ Error: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing from .env.local");
  process.exit(1);
}

console.log("Connecting to Supabase using SUPABASE_SERVICE_ROLE_KEY (Server-Role)...");
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function runTest() {
  try {
    // 1. Test Insert
    console.log("\n1. Inserting test record into 'personal_info'...");
    const testData = {
      full_name: "Test Database Verification",
      emails: ["test-connection@deskside.local"],
      phone_numbers: ["+1234567890"],
    };

    const { data: insertData, error: insertError } = await supabase
      .from("personal_info")
      .insert([testData])
      .select()
      .single();

    if (insertError) {
      console.error("❌ Insert Failed:", insertError.message);
      process.exit(1);
    }

    console.log("✅ Record inserted successfully! ID:", insertData.id);

    // 2. Test Select Query
    console.log("\n2. Querying inserted record from 'personal_info'...");
    const { data: readData, error: readError } = await supabase
      .from("personal_info")
      .select("*")
      .eq("id", insertData.id)
      .single();

    if (readError) {
      console.error("❌ Select Failed:", readError.message);
      process.exit(1);
    }

    console.log("✅ Record fetched successfully!");
    console.log("   Full Name:", readData.full_name);
    console.log("   Emails:", readData.emails);

    // 3. Test Cleanup
    console.log("\n3. Cleaning up test record...");
    const { error: deleteError } = await supabase
      .from("personal_info")
      .delete()
      .eq("id", insertData.id);

    if (deleteError) {
      console.error("⚠️ Cleanup Warning:", deleteError.message);
    } else {
      console.log("✅ Test record deleted cleanly!");
    }

    console.log("\n=========================================");
    console.log("🎉 SUCCESS: Live Supabase Postgres DB connected & verified using service-role key!");
    console.log("=========================================\n");
  } catch (err) {
    console.error("❌ Unexpected Error:", err);
    process.exit(1);
  }
}

runTest();
