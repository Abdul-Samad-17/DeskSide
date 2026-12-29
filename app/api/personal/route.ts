import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/legacy-server";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("personal_info")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("GET /api/personal error:", error.message);
      return NextResponse.json({ error: "Database query failed" }, { status: 500 });
    }

    return NextResponse.json({ data: data || null });
  } catch (err) {
    console.error("GET /api/personal exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { full_name, emails, phone_numbers, address, id } = body;

    const supabase = getSupabaseServerClient();

    const payload = {
      full_name: full_name || "",
      emails: Array.isArray(emails) ? emails : [],
      phone_numbers: Array.isArray(phone_numbers) ? phone_numbers : [],
      address: address || "",
      updated_at: new Date().toISOString(),
    };

    let result;
    if (id) {
      // Update existing
      result = await supabase
        .from("personal_info")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
    } else {
      // Insert first row
      result = await supabase
        .from("personal_info")
        .insert([payload])
        .select()
        .single();
    }

    if (result.error) {
      console.error("POST /api/personal error:", result.error.message);
      return NextResponse.json({ error: "Failed to save personal info" }, { status: 500 });
    }

    return NextResponse.json({ data: result.data });
  } catch (err) {
    console.error("POST /api/personal exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
