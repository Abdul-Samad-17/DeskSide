"use client";

import Script from "next/script";
import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

type TurnstileOptions = {
  sitekey: string;
  theme: "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileOptions) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

export interface TurnstileWidgetHandle {
  reset: () => void;
}

interface TurnstileWidgetProps {
  onTokenChange: (token: string | null) => void;
}

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const TurnstileWidget = forwardRef<
  TurnstileWidgetHandle,
  TurnstileWidgetProps
>(function TurnstileWidget({ onTokenChange }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [widgetError, setWidgetError] = useState("");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useImperativeHandle(ref, () => ({
    reset() {
      onTokenChange(null);
      if (widgetIdRef.current) {
        window.turnstile?.reset(widgetIdRef.current);
      }
    },
  }));

  const renderWidget = () => {
    if (!siteKey) {
      setWidgetError("The security check is not configured.");
      return;
    }

    if (!containerRef.current || !window.turnstile || widgetIdRef.current) {
      return;
    }

    try {
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: "dark",
        callback: (token) => {
          setWidgetError("");
          onTokenChange(token);
        },
        "expired-callback": () => onTokenChange(null),
        "error-callback": () => {
          onTokenChange(null);
          setWidgetError("The security check could not be completed. Try again.");
        },
      });
    } catch {
      onTokenChange(null);
      setWidgetError("The security check could not be loaded. Try again.");
    }
  };

  const handleScriptError = () => {
    setWidgetError("The security check could not be loaded. Check your connection and try again.");
    onTokenChange(null);
  };

  return (
    <div className="space-y-2">
      {siteKey ? (
        <>
          <Script
            id="cloudflare-turnstile"
            src={TURNSTILE_SCRIPT_URL}
            strategy="afterInteractive"
            onReady={renderWidget}
            onError={handleScriptError}
          />
          <div ref={containerRef} role="group" aria-label="Security check" />
        </>
      ) : (
        <p role="alert" className="text-xs text-red-200">
          The security check is not configured.
        </p>
      )}
      {widgetError ? (
        <p role="alert" className="text-xs text-red-200">
          {widgetError}
        </p>
      ) : null}
    </div>
  );
});
