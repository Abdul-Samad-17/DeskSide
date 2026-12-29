import { NextResponse } from "next/server";
import { getSession, getVaultToken } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/legacy-server";
import { decryptVaultValue } from "@/lib/encryption";

export async function GET() {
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

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("vault_items")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET /api/vault/get database error:", error.message);
      return NextResponse.json({ error: "Failed to query vault items" }, { status: 500 });
    }

    // Decrypt encrypted_value using corresponding encryption_iv for each row
    const decryptedItems = (data || []).map((item) => {
      let plaintext = "";
      try {
        if (item.encrypted_value && item.encryption_iv) {
          plaintext = decryptVaultValue(item.encrypted_value, item.encryption_iv);
        }
      } catch (decErr) {
        console.error(`Failed to decrypt vault item ${item.id}:`, decErr);
      }

      return {
        id: item.id,
        item_key: item.item_key,
        value: plaintext,
        notes: item.notes || "",
        created_at: item.created_at,
        updated_at: item.updated_at,
      };
    });

    return NextResponse.json({ data: decryptedItems });
  } catch (err) {
    console.error("GET /api/vault/get exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
