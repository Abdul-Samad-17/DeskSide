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
      .from("professional_info")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("GET /api/professional error:", error.message);
      return NextResponse.json({ error: "Database query failed" }, { status: 500 });
    }

    return NextResponse.json({ data: data || null });
  } catch (err) {
    console.error("GET /api/professional exception:", err);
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
    const {
      id,
      cv_file_url,
      profile_photo_url,
      linkedin_url,
      github_url,
      portfolio_url,
      other_links,
    } = body;

    const supabase = getSupabaseServerClient();

    const payload = {
      cv_file_url: cv_file_url || "",
      profile_photo_url: profile_photo_url || "",
      linkedin_url: linkedin_url || "",
      github_url: github_url || "",
      portfolio_url: portfolio_url || "",
      other_links: typeof other_links === "object" ? other_links : {},
      updated_at: new Date().toISOString(),
    };

    let result;
    if (id) {
      result = await supabase
        .from("professional_info")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("professional_info")
        .insert([payload])
        .select()
        .single();
    }

    if (result.error) {
      console.error("POST /api/professional error:", result.error.message);
      return NextResponse.json({ error: "Failed to save professional info" }, { status: 500 });
    }

    return NextResponse.json({ data: result.data });
  } catch (err) {
    console.error("POST /api/professional exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
