import { NextResponse } from "next/server";
import { sendWelcomeEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!user.email) {
      return NextResponse.json({ error: "User has no email" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("username, welcome_email_sent")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
    }
    if (profile?.welcome_email_sent) {
      return NextResponse.json({ ok: true, alreadySent: true });
    }

    const result = await sendWelcomeEmail(
      user.email,
      profile?.username || "Jugador"
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Failed to send welcome email" },
        { status: 502 }
      );
    }

    await admin
      .from("profiles")
      .update({ welcome_email_sent: true })
      .eq("id", user.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      { status: 500 }
    );
  }
}
