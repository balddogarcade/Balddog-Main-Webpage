export interface SupporterProfileFields {
  is_supporter: boolean;
  supporter_since: string | null;
}

export interface FlowCustomerRecord {
  id: string;
  user_id: string;
  flow_customer_id: string;
  email: string;
  pay_mode: "manual" | "automatic" | string;
  credit_card_type: string | null;
  last4_card_digits: string | null;
  register_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface FlowSubscriptionRecord {
  id: string;
  user_id: string;
  flow_subscription_id: string;
  flow_plan_id: string;
  flow_customer_id: string;
  status: number;
  morose: number;
  amount: number;
  currency: string;
  period_start: string | null;
  period_end: string | null;
  next_invoice_date: string | null;
  cancel_at_period_end: boolean;
  thank_you_email_sent: boolean;
  created_at: string;
  updated_at: string;
}

export interface FlowInvoiceTransactionRecord {
  id: string;
  subscription_id: string | null;
  user_id: string;
  flow_invoice_id: number | null;
  flow_order: number | null;
  amount: number;
  currency: string;
  status: number;
  paid_at: string | null;
  created_at: string;
}
