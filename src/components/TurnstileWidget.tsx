import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string; theme: "auto"; size: "flexible"; callback: (token: string) => void;
    "expired-callback": () => void; "error-callback": () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }

let scriptPromise: Promise<TurnstileApi> | undefined;
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error("Verification could not load"));
      script.onerror = () => reject(new Error("Verification could not load"));
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export function TurnstileWidget({ onToken, resetKey = 0 }: { onToken: (token: string | null) => void; resetKey?: number }) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;
  const widget = useRef<string>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    void loadTurnstile().then(api => {
      if (disposed || !container.current) return;
      widget.current = api.render(container.current, {
        sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY || "0x4AAAAAAGb0y1ArLtYG4ZbZ",
        theme: "auto", size: "flexible",
        callback: token => { setError(null); callback.current(token); },
        "expired-callback": () => callback.current(null),
        "error-callback": () => { callback.current(null); setError("Verification failed, please try again"); },
      });
    }).catch(() => { if (!disposed) setError("Verification could not load. Please reload this page."); });
    return () => {
      disposed = true;
      if (widget.current !== undefined) window.turnstile?.remove(widget.current);
      widget.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (widget.current !== undefined) window.turnstile?.reset(widget.current);
    callback.current(null);
  }, [resetKey]);

  return <div className="w-full min-w-0 space-y-2">
    <div ref={container} className="w-full min-h-16" />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}