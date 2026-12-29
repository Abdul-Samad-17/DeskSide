import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/legacy-server";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const fileType = formData.get("type") as string; // 'cv' or 'photo'

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const bucketName = "documents";

    // Ensure bucket exists or create it
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === bucketName);
    if (!exists) {
      await supabase.storage.createBucket(bucketName, { public: true });
    }

    const fileExt = file.name.split(".").pop();
    const fileName = `${fileType}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError.message);
      return NextResponse.json({ error: "File upload failed" }, { status: 500 });
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return NextResponse.json({
      url: publicUrlData.publicUrl,
      fileName: file.name,
    });
  } catch (err) {
    console.error("File upload exception:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
