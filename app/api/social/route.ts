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
      .from("social_links")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET /api/social error:", error.message);
      return NextResponse.json({ error: "Database query failed" }, { status: 500 });
    }

    return NextResponse.json({ data: data || [] });
  } catch (err) {
    console.error("GET /api/social exception:", err);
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
    const { platform, url_or_handle } = body;

    if (!platform || typeof platform !== "string") {
      return NextResponse.json({ error: "Platform name is required" }, { status: 400 });
    }

    if (!url_or_handle || typeof url_or_handle !== "string") {
      return NextResponse.json({ error: "URL or handle is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const payload = {
      platform,
      url_or_handle,
    };

    const { data, error } = await supabase
      .from("social_links")
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error("POST /api/social error:", error.message);
      return NextResponse.json({ error: "Failed to add social link" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error("POST /api/social exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { id, platform, url_or_handle } = body;

    if (!id) {
      return NextResponse.json({ error: "Record ID is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const payload = {
      platform,
      url_or_handle,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("social_links")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("PUT /api/social error:", error.message);
      return NextResponse.json({ error: "Failed to update social link" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error("PUT /api/social exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) {
      return NextResponse.json({ error: "Record ID is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { error } = await supabase
      .from("social_links")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("DELETE /api/social error:", error.message);
      return NextResponse.json({ error: "Failed to delete social link" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/social exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
