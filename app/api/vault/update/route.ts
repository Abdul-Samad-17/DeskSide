import { NextResponse } from "next/server";
import { getSession, getVaultToken } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/legacy-server";
import { encryptVaultValue } from "@/lib/encryption";

export async function POST(req: Request) {
  try {
    // 1. Require site-level session first
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Require short-lived 10-minute vault token
    const vaultToken = await getVaultToken();
    if (!vaultToken || !vaultToken.vaultUnlocked) {
      return NextResponse.json(
        { error: "Vault token expired or missing", vaultExpired: true },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { id, item_key, value, notes, action } = body;

    const supabase = getSupabaseServerClient();

    // Handle Delete Operation
    if (action === "delete") {
      if (!id) {
        return NextResponse.json({ error: "Item ID required for deletion" }, { status: 400 });
      }
      const { error: delError } = await supabase
        .from("vault_items")
        .delete()
        .eq("id", id);

      if (delError) {
        console.error("POST /api/vault/update delete error:", delError.message);
        return NextResponse.json({ error: "Failed to delete vault item" }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    // Handle Create / Update Operation
    if (!item_key || typeof item_key !== "string") {
      return NextResponse.json({ error: "Item key/name is required" }, { status: 400 });
    }

    const plaintextValue = typeof value === "string" ? value : "";

    // Encrypt plaintext value generating fresh random IV
    const { encryptedValue, iv } = encryptVaultValue(plaintextValue);

    const payload = {
      item_key,
      encrypted_value: encryptedValue,
      encryption_iv: iv,
      notes: notes || "",
      updated_at: new Date().toISOString(),
    };

    let result;
    if (id) {
      result = await supabase
        .from("vault_items")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("vault_items")
        .insert([payload])
        .select()
        .single();
    }

    if (result.error) {
      console.error("POST /api/vault/update error:", result.error.message);
      return NextResponse.json({ error: "Failed to save vault item" }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: result.data.id });
  } catch (err) {
    console.error("POST /api/vault/update exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
