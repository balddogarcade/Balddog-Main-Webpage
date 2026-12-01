import { createHmac } from "node:crypto";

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

export function getFlowConfig(): FlowConfig {
  const apiUrl = process.env.FLOW_API_URL || "https://sandbox.flow.cl/api";
  const apiKey = process.env.FLOW_API_KEY || "";
  const apiSecret = process.env.FLOW_API_SECRET || "";
  if (!apiKey || !apiSecret) {
    throw new Error("Missing FLOW_API_KEY or FLOW_API_SECRET environment variables");
  }
  return { apiUrl: apiUrl.replace(/\/+$/, ""), apiKey, apiSecret };
}

/**
 * Signs Flow API parameters using HMAC-SHA256.
 * Keys are sorted alphabetically, concatenated as key+value without separators,
 * and hashed with the Flow apiSecret.
 */
export function signFlowParams(
  params: Record<string, string | number | boolean | undefined>,
  apiSecret: string
): string {
  const keys = Object.keys(params)
    .filter((k) => k !== "s" && params[k] !== undefined)
    .sort();
  const toSign = keys.map((k) => `${k}${params[k]}`).join("");
  return createHmac("sha256", apiSecret).update(toSign).digest("hex");
}

async function flowRequest<T>(
  method: "GET" | "POST",
  endpoint: string,
  params: Record<string, string | number | boolean | undefined>,
  config: FlowConfig = getFlowConfig()
): Promise<T> {
  const allParams: Record<string, string | number | boolean | undefined> = {
    apiKey: config.apiKey,
    ...params,
  };
  const s = signFlowParams(allParams, config.apiSecret);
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

export async function ensureSupporterPlan(config?: FlowConfig): Promise<void> {
  try {
    await flowRequest("GET", "/plans/get", { planId: FLOW_SUPPORTER_PLAN_ID }, config);
  } catch {
    await flowRequest(
      "POST",
      "/plans/create",
      {
        planId: FLOW_SUPPORTER_PLAN_ID,
        name: "Supporter Balddog 5000 CLP",
        currency: "CLP",
        amount: FLOW_SUPPORTER_AMOUNT_CLP,
        interval: 3,
        interval_count: 1,
        periods_number: 0,
        trial_period_days: 0,
        urlCallback: FLOW_SUPPORTER_CALLBACK_URL,
      },
      config
    );
  }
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

export async function createFlowCustomer(
  params: { name: string; email: string; externalId: string },
  config?: FlowConfig
): Promise<FlowCustomerResponse> {
  return flowRequest<FlowCustomerResponse>("POST", "/customer/create", params, config);
}

export async function getFlowCustomer(
  customerId: string,
  config?: FlowConfig
): Promise<FlowCustomerResponse> {
  return flowRequest<FlowCustomerResponse>("GET", "/customer/get", { customerId }, config);
}

export interface FlowRegisterResponse {
  url: string;
  token: string;
}

export async function registerFlowCard(
  customerId: string,
  urlReturn: string = FLOW_SUPPORTER_RETURN_URL,
  config?: FlowConfig
): Promise<FlowRegisterResponse> {
  return flowRequest<FlowRegisterResponse>(
    "POST",
    "/customer/register",
    { customerId, url_return: urlReturn },
    config
  );
}

export async function unregisterFlowCard(
  customerId: string,
  config?: FlowConfig
): Promise<FlowCustomerResponse> {
  return flowRequest<FlowCustomerResponse>(
    "POST",
    "/customer/unRegister",
    { customerId },
    config
  );
}

export interface FlowRegisterStatusResponse {
  status: number;
  customerId: string;
  creditCardType: string | null;
  last4CardDigits: string | null;
}

export async function getFlowRegisterStatus(
  token: string,
  config?: FlowConfig
): Promise<FlowRegisterStatusResponse> {
  return flowRequest<FlowRegisterStatusResponse>(
    "GET",
    "/customer/getRegisterStatus",
    { token },
    config
  );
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

export async function createFlowSubscription(
  customerId: string,
  planId: string = FLOW_SUPPORTER_PLAN_ID,
  config?: FlowConfig
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "POST",
    "/subscription/create",
    { planId, customerId },
    config
  );
}

export async function getFlowSubscription(
  subscriptionId: string,
  config?: FlowConfig
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "GET",
    "/subscription/get",
    { subscriptionId },
    config
  );
}

export async function cancelFlowSubscription(
  subscriptionId: string,
  atPeriodEnd: boolean = true,
  config?: FlowConfig
): Promise<FlowSubscriptionResponse> {
  return flowRequest<FlowSubscriptionResponse>(
    "POST",
    "/subscription/cancel",
    { subscriptionId, at_period_end: atPeriodEnd ? 1 : 0 },
    config
  );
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

export async function getFlowPaymentStatus(
  token: string,
  config?: FlowConfig
): Promise<FlowPaymentStatusResponse> {
  return flowRequest<FlowPaymentStatusResponse>(
    "GET",
    "/payment/getStatus",
    { token },
    config
  );
}

export interface FlowPaymentCreateResponse {
  url: string;
  token: string;
  flowOrder: number;
}

export async function createFlowPayment(
  params: {
    commerceOrder: string;
    subject: string;
    amount: number;
    email: string;
    urlConfirmation?: string;
    urlReturn?: string;
  },
  config?: FlowConfig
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
    config
  );
}

const MS_PER_DAY = 86_400_000;

/**
 * Computes the new supporter period start/end when crediting `months` (30 days/month).
 * If the user already has an active expiration in the future, the new days are
 * accumulated on top of `currentEnd`.
 */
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
    hasActive && params.currentStart
      ? new Date(params.currentStart)
      : now;
  const baseEnd = hasActive && existingEnd ? existingEnd : now;
  const nextEnd = new Date(baseEnd.getTime() + daysToAdd * MS_PER_DAY);

  return {
    periodStart: start.toISOString(),
    periodEnd: nextEnd.toISOString(),
  };
}

/**
 * Determines whether the user should retain the supporter badge (👑).
 * - Active (status === 1) => true
 * - Canceled at period end => true until period_end
 * - Morose during Flow retries => true while status === 1
 * - Unpaid / canceled / expired => false
 */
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
