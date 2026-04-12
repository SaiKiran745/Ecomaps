import { RouteCompareResponse, TravelMode, VehicleEmissionType } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface CompareOptions {
  travelMode?: TravelMode;
  vehicleEmissionType?: VehicleEmissionType;
  departureTime?: string;
}

export async function compareRoutes(
  origin: string,
  destination: string,
  options: CompareOptions = {}
): Promise<RouteCompareResponse> {
  const res = await fetch(`${API_URL}/api/routes/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      origin,
      destination,
      travel_mode: options.travelMode ?? "DRIVE",
      vehicle_emission_type: options.vehicleEmissionType ?? "GASOLINE",
      departure_time: options.departureTime,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const detail = err.detail;
    throw new Error(
      typeof detail === "object"
        ? detail.reason ?? detail.error ?? `API error ${res.status}`
        : detail ?? `API error ${res.status}`
    );
  }

  return res.json();
}

export async function getDemoRoutes(): Promise<RouteCompareResponse> {
  const res = await fetch(`${API_URL}/api/demo`);
  if (!res.ok) throw new Error("Failed to load demo routes");
  return res.json();
}

export async function getHealth() {
  const res = await fetch(`${API_URL}/api/health`);
  if (!res.ok) throw new Error("Health check failed");
  return res.json() as Promise<{
    status: string;
    provider: string;
    google_key_configured: boolean;
    apple_mapkit_configured: boolean;
    app_env: string;
    version: string;
  }>;
}

/** Fetch a fresh MapKit JS JWT from the backend (used when static token not set). */
export async function getMapKitToken(): Promise<string> {
  const res = await fetch(`${API_URL}/api/mapkit-token`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail?.error ?? "MapKit token fetch failed");
  }
  return res.text();
}
