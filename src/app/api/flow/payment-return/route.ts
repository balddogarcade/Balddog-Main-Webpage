import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { creditSupporterPaymentFromToken } from "@/lib/flow-sync";

async function handlePaymentReturn(req: NextRequest) {
  const token =
    req.nextUrl.searchParams.get("token") ||
    (req.method === "POST"
      ? String((await req.formData()).get("token") ?? "")
      : "");

  if (!token) {
    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=error", req.url)
    );
  }

  try {
    const admin = createAdminClient();
    const { status } = await creditSupporterPaymentFromToken(admin, token);

    if (status === 2) {
      return NextResponse.redirect(
        new URL("/profile?tab=supporter&flow_status=paid", req.url)
      );
    }
    if (status === 3 || status === 4) {
      return NextResponse.redirect(
        new URL("/profile?tab=supporter&flow_status=cancelled", req.url)
      );
    }
    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=pending", req.url)
    );
  } catch {
    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=error", req.url)
    );
  }
}

export async function GET(req: NextRequest) {
  return handlePaymentReturn(req);
}

export async function POST(req: NextRequest) {
  return handlePaymentReturn(req);
}
