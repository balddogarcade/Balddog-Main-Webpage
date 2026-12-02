import { redirectResponse, type PagesContext } from "../../_lib/env";
import { creditSupporterPaymentFromToken } from "../../_lib/flow-sync";
import { SupabaseRestAdmin } from "../../_lib/supabase-rest";

async function handlePaymentReturn(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  let token = url.searchParams.get("token") || "";
  if (!token && context.request.method === "POST") {
    const form = await context.request.formData().catch(() => null);
    token = form ? String(form.get("token") ?? "") : "";
  }

  if (!token) {
    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=error", url.origin).toString()
    );
  }

  try {
    const admin = new SupabaseRestAdmin(context.env);
    const { status } = await creditSupporterPaymentFromToken(
      context.env,
      admin,
      token
    );

    if (status === 2) {
      return redirectResponse(
        new URL("/profile?tab=supporter&flow_status=paid", url.origin).toString()
      );
    }
    if (status === 3 || status === 4) {
      return redirectResponse(
        new URL("/profile?tab=supporter&flow_status=cancelled", url.origin).toString()
      );
    }
    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=pending", url.origin).toString()
    );
  } catch {
    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=error", url.origin).toString()
    );
  }
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  return handlePaymentReturn(context);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  return handlePaymentReturn(context);
}
