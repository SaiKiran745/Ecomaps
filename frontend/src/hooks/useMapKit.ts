"use client";
import { useState, useEffect, useCallback } from "react";
import { getMapKitToken } from "@/lib/api";

type MapKitState = "idle" | "loading" | "ready" | "error" | "no-token";

let _initialized = false;   // guard: mapkit.init() must only be called once

export function useMapKit() {
  const [state, setState] = useState<MapKitState>("idle");
  const [error, setError] = useState<string>("");

  const init = useCallback(async () => {
    if (_initialized) { setState("ready"); return; }
    if (!window.mapkit) { setState("error"); setError("MapKit JS script not loaded"); return; }

    setState("loading");
    const staticToken = process.env.NEXT_PUBLIC_APPLE_MAPKIT_TOKEN;
    try {
      if (staticToken) {
        window.mapkit.init({ authorizationCallback: (done) => done(staticToken) });
      } else {
        const token = await getMapKitToken();
        window.mapkit.init({ authorizationCallback: (done) => done(token) });
      }
      _initialized = true;
      setState("ready");
    } catch (err: any) {
      setState(!staticToken ? "no-token" : "error");
      setError(err.message ?? "MapKit initialisation failed");
    }
  }, []);

  useEffect(() => {
    // If the script is already loaded (fast connection / cached), init immediately
    if (window.mapkit) {
      init();
      return;
    }
    // Otherwise wait for the 'mapkitscript_loaded' event dispatched by layout.tsx
    const handler = () => init();
    window.addEventListener("mapkitscript_loaded", handler);
    return () => window.removeEventListener("mapkitscript_loaded", handler);
  }, [init]);

  return { state, error, isReady: state === "ready" };
}
