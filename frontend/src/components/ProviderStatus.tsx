"use client";
/**
 * ProviderStatus — runtime debug panel showing which providers are active.
 * Visible only in development OR when user expands it in production.
 */
import { useState, useEffect } from "react";
import { getHealth } from "@/lib/api";

interface StatusDot {
  label: string;
  ok: boolean;
  note?: string;
}

export default function ProviderStatus() {
  const [expanded, setExpanded] = useState(false);
  const [dots, setDots] = useState<StatusDot[]>([]);
  const [provider, setProvider] = useState("");
  const [appEnv, setAppEnv] = useState("");

  useEffect(() => {
    getHealth()
      .then((h) => {
        setProvider(h.provider);
        setAppEnv(h.app_env);
        setDots([
          {
            label: "Google routing key",
            ok: h.google_key_configured,
            note: h.google_key_configured ? "GOOGLE_MAPS_API_KEY set" : "Set in backend/.env",
          },
          {
            label: "Apple MapKit",
            ok: h.apple_mapkit_configured || !!process.env.NEXT_PUBLIC_APPLE_MAPKIT_TOKEN,
            note: h.apple_mapkit_configured
              ? "Backend can generate JWT"
              : process.env.NEXT_PUBLIC_APPLE_MAPKIT_TOKEN
              ? "Static token in frontend env"
              : "Set NEXT_PUBLIC_APPLE_MAPKIT_TOKEN or APPLE_MAPS_* backend vars",
          },
          {
            label: "Google Places key",
            ok: !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
            note: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
              ? "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY set"
              : "Set in frontend/.env.local for autocomplete",
          },
        ]);
      })
      .catch(() => {});
  }, []);

  const allOk = dots.every((d) => d.ok);

  return (
    <div className="text-xs">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-300 transition-colors"
        title="Provider status"
      >
        <span
          className={`w-2 h-2 rounded-full ${
            allOk ? "bg-eco-400" : "bg-yellow-400 animate-pulse"
          }`}
        />
        <span>{provider || "…"} provider</span>
        {appEnv && (
          <span
            className={`ml-1 px-1.5 py-0 rounded-full border text-xs ${
              appEnv === "production"
                ? "border-red-700/50 text-red-400 bg-red-900/20"
                : "border-gray-700 text-gray-500"
            }`}
          >
            {appEnv}
          </span>
        )}
        <span className="text-gray-700">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && dots.length > 0 && (
        <div className="mt-2 space-y-1.5 bg-gray-900 border border-gray-800 rounded-xl p-3">
          {dots.map((d) => (
            <div key={d.label} className="flex items-start gap-2">
              <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${d.ok ? "bg-eco-400" : "bg-yellow-400"}`} />
              <div>
                <span className="text-gray-300">{d.label}</span>
                {d.note && <p className="text-gray-600 text-xs">{d.note}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
