"use client";

import * as React from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

export const isTurnstileEnabled = TURNSTILE_SITE_KEY.length > 0;

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  resetSignal?: number;
}

export function TurnstileWidget({
  onSuccess,
  onExpire,
  onError,
  resetSignal = 0,
}: TurnstileWidgetProps) {
  const ref = React.useRef<TurnstileInstance | null>(null);

  React.useEffect(() => {
    if (resetSignal > 0) {
      ref.current?.reset();
    }
  }, [resetSignal]);

  if (!isTurnstileEnabled) {
    return null;
  }

  return (
    <div className="flex justify-center pt-1">
      <Turnstile
        ref={ref}
        siteKey={TURNSTILE_SITE_KEY}
        onSuccess={onSuccess}
        onExpire={() => onExpire?.()}
        onError={() => onError?.()}
        options={{
          theme: "dark",
          size: "flexible",
        }}
      />
    </div>
  );
}
