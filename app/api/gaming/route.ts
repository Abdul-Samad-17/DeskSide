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
      .from("game_accounts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET /api/gaming error:", error.message);
      return NextResponse.json({ error: "Database query failed" }, { status: 500 });
    }

    return NextResponse.json({ data: data || [] });
  } catch (err) {
    console.error("GET /api/gaming exception:", err);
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
    const { game_name, character_id, in_game_name, server_region, notes } = body;

    if (!game_name || typeof game_name !== "string") {
      return NextResponse.json({ error: "Game name is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const payload = {
      game_name,
      character_id: character_id || "",
      in_game_name: in_game_name || "",
      server_region: server_region || "",
      notes: notes || "",
    };

    const { data, error } = await supabase
      .from("game_accounts")
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error("POST /api/gaming error:", error.message);
      return NextResponse.json({ error: "Failed to add game account" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error("POST /api/gaming exception:", err);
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
    const { id, game_name, character_id, in_game_name, server_region, notes } = body;

    if (!id) {
      return NextResponse.json({ error: "Record ID is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const payload = {
      game_name,
      character_id: character_id || "",
      in_game_name: in_game_name || "",
      server_region: server_region || "",
      notes: notes || "",
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("game_accounts")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("PUT /api/gaming error:", error.message);
      return NextResponse.json({ error: "Failed to update game account" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error("PUT /api/gaming exception:", err);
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
      .from("game_accounts")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("DELETE /api/gaming error:", error.message);
      return NextResponse.json({ error: "Failed to delete game account" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/gaming exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
