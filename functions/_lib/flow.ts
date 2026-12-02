import type { PagesEnv } from "./env";

export const FLOW_SUPPORTER_PLAN_ID = "supporter_5000_clp";
export const FLOW_SUPPORTER_AMOUNT_CLP = 5000;
export const FLOW_SUPPORTER_CALLBACK_URL = "https://bald.dog/api/flow/callback/";
export const FLOW_SUPPORTER_RETURN_URL = "https://bald.dog/api/flow/register-return/";
export const FLOW_SUPPORTER_PAYMENT_RETURN_URL =
  "https://bald.dog/api/flow/payment-return/";

export interface FlowConfig {
  apiUrl: string;
  apiKey: string;
  apiSecret: string;
}

export function getFlowConfig(env: PagesEnv): FlowConfig {
  const apiUrl = env.FLOW_API_URL || "https://sandbox.flow.cl/api";
  const apiKey = env.FLOW_API_KEY || "";
  const apiSecret = env.FLOW_API_SECRET || "";
  if (!apiKey || !apiSecret) {
    throw new Error("Missing FLOW_API_KEY or FLOW_API_SECRET environment variables");
  }
  return { apiUrl: apiUrl.replace(/\/+$/, ""), apiKey, apiSecret };
}

export async function signFlowParams(
  params: Record<string, string | number | boolean | undefined>,
  apiSecret: string
): Promise<string> {
  const keys = Object.keys(params)
    .filter((k) => k !== "s" && params[k] !== undefined)
    .sort();
  const toSign = keys.map((k) => `${k}${params[k]}`).join("");

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(apiSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(toSign));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function flowRequest<T>(
  method: "GET" | "POST",
  endpoint: string,
  params: Record<string, string | number | boolean | undefined>,
  config: FlowConfig
): Promise<T> {
  const allParams: Record<string, string | number | boolean | undefined> = {
    apiKey: config.apiKey,
    ...params,
  };
  const s = await signFlowParams(allParams, config.apiSecret);
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(allParams)) {
    if (v !== undefined) search.append(k, String(v));
  }
  search.append("s", s);

  const url =
    method === "GET"
      ? `${config.apiUrl}${endpoint}?${search.toString()}`
      : `${config.apiUrl}${endpoint}`;

  const res = await fetch(url, {
    method,
    headers:
      method === "POST"
        ? { "Content-Type": "application/x-www-form-urlencoded" }
        : undefined,
    body: method === "POST" ? search.toString() : undefined,
  });

  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Flow API invalid JSON (${res.status}): ${text.slice(0, 200)}`);
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "message" in data
        ? String((data as { message: unknown }).message)
        : text.slice(0, 200);
    throw new Error(`Flow API error ${res.status} on ${endpoint}: ${msg}`);
  }

  return data as T;
}

export interface FlowCustomerResponse {
  customerId: string;
  email: string;
  name: string;
  pay_mode: string;
  creditCardType: string | null;
  last4CardDigits: string | null;
  externalId: string;
  status: number;
}

export interface FlowRegisterResponse {
  url: string;
  token: string;
}

export interface FlowRegisterStatusResponse {
  status: number;
  customerId: string;
  creditCardType: string | null;
  last4CardDigits: string | null;
}

export interface FlowSubscriptionResponse {
  subscriptionId: string;
  planId: string;
  customerId: string;
  status: number;
  morose: number;
  period_start: string | null;
  period_end: string | null;
  next_invoice_date: string | null;
  cancel_at_period_end: number;
  invoices?: Array<{
    id: number;
    amount: string | number;
    currency: string;
    status: number;
    due_date?: string;
  }>;
}

export interface FlowPaymentStatusResponse {
  flowOrder: number;
  status: number;
  amount: number;
  currency: string;
  paymentData?: {
    date?: string;
  };
}

export interface FlowPaymentCreateResponse {
  url: string;
  token: string;
  flowOrder: number;
}

export async function registerFlowCard(
  env: PagesEnv,
  customerId: string,
  urlReturn: string = FLOW_SUPPORTER_RETURN_URL
): Promise<FlowRegisterResponse> {
  return flowRequest<FlowRegisterResponse>(
    "POST",
    "/customer/register",
    { customerId, url_return: urlReturn },
    getFlowConfig(env)
  );
}

export async function unregisterFlowCard(
  env: PagesEnv,
  customerId: string
): Promise<FlowCustomerResponse> {
  return flowRequest<FlowCustomerResponse>(
    "POST",
    "/customer/unRegister",
    { customerId },
    getFlowConfig(env)
  );
}

export async function getFlowRegisterStatus(
  env: PagesEnv,
  token: string
): Promise<FlowRegisterStatusResponse> {
  return flowRequest<FlowRegisterStatusResponse>(
    "GET",
    "/customer/getRegisterStatus",
    { token },
    getFlowConfig(env)
  );
}

export async function createFlowSubscription(
  env: PagesEnv,
  customerId: string,
  planId: string = FLOW_SUPPORTER_PLAN_ID
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "POST",
    "/subscription/create",
    { planId, customerId },
    getFlowConfig(env)
  );
}

export async function getFlowSubscription(
  env: PagesEnv,
  subscriptionId: string
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "GET",
    "/subscription/get",
    { subscriptionId },
    getFlowConfig(env)
  );
}

export async function cancelFlowSubscription(
  env: PagesEnv,
  subscriptionId: string,
  atPeriodEnd = true
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "POST",
    "/subscription/cancel",
    { subscriptionId, at_period_end: atPeriodEnd ? 1 : 0 },
    getFlowConfig(env)
  );
}

export async function getFlowPaymentStatus(
  env: PagesEnv,
  token: string
): Promise<FlowPaymentStatusResponse> {
  return flowRequest<FlowPaymentStatusResponse>(
    "GET",
    "/payment/getStatus",
    { token },
    getFlowConfig(env)
  );
}

export async function createFlowPayment(
  env: PagesEnv,
  params: {
    commerceOrder: string;
    subject: string;
    amount: number;
    email: string;
    urlConfirmation?: string;
    urlReturn?: string;
  }
): Promise<FlowPaymentCreateResponse> {
  return flowRequest<FlowPaymentCreateResponse>(
    "POST",
    "/payment/create",
    {
      commerceOrder: params.commerceOrder,
      subject: params.subject,
      currency: "CLP",
      amount: params.amount,
      email: params.email,
      urlConfirmation: params.urlConfirmation ?? FLOW_SUPPORTER_CALLBACK_URL,
      urlReturn: params.urlReturn ?? FLOW_SUPPORTER_PAYMENT_RETURN_URL,
    },
    getFlowConfig(env)
  );
}

const MS_PER_DAY = 86_400_000;

export function computeAccumulatedPeriod(params: {
  currentStart: string | null;
  currentEnd: string | null;
  months: number;
  now?: Date;
}): { periodStart: string; periodEnd: string } {
  const now = params.now ?? new Date();
  const daysToAdd = Math.max(1, Math.floor(params.months)) * 30;
  const existingEnd = params.currentEnd ? new Date(params.currentEnd) : null;
  const hasActive =
    existingEnd !== null &&
    !Number.isNaN(existingEnd.getTime()) &&
    existingEnd.getTime() > now.getTime();

  const start =
    hasActive && params.currentStart ? new Date(params.currentStart) : now;
  const baseEnd = hasActive && existingEnd ? existingEnd : now;
  const nextEnd = new Date(baseEnd.getTime() + daysToAdd * MS_PER_DAY);

  return {
    periodStart: start.toISOString(),
    periodEnd: nextEnd.toISOString(),
  };
}

export function computeIsSupporterActive(
  sub: {
    status: number;
    cancel_at_period_end: boolean;
    period_end: string | null;
  },
  now: Date = new Date()
): boolean {
  if (Number(sub.status) !== 1) return false;
  if (sub.cancel_at_period_end && sub.period_end) {
    const end = new Date(sub.period_end);
    if (!Number.isNaN(end.getTime()) && end.getTime() <= now.getTime()) {
      return false;
    }
  }
  return true;
}
