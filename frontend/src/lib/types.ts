// ── Vehicle / mode enums ────────────────────────────────────────────────────

export type TravelMode = "DRIVE" | "TWO_WHEELER" | "BICYCLE" | "WALK" | "TRANSIT";

export type VehicleEmissionType = "GASOLINE" | "DIESEL" | "HYBRID" | "ELECTRIC" | "NONE";

export interface VehicleConfig {
  travelMode: TravelMode;
  emissionType: VehicleEmissionType;
}

// ── Route data ───────────────────────────────────────────────────────────────

export interface RouteResult {
  id: string;
  provider: string;
  travel_mode: string;
  eta_minutes: number;
  distance_km: number;
  distance_miles: number;
  congestion_score: number;    // 0=none, 1=severe
  emissions_score: number;     // 0=cleanest, 1=most polluting (normalised)
  overall_score: number;       // 0=worst, 1=best
  recommendation_label: "Fastest" | "Cleanest" | "Best Balanced" | "Alternative";
  polyline: string;
  explanation: string[];
  is_eco_route: boolean;
  vehicle_emission_type: string;
  free_flow_minutes?: number;
  estimated_emissions_g?: number;
  congestion_delay_pct?: number;
}

export interface RouteCompareResponse {
  origin: string;
  destination: string;
  provider: string;
  is_mock: boolean;
  travel_mode: string;
  vehicle_emission_type: string;
  fallback_reason?: string;
  google_key_configured: boolean;
  routes: RouteResult[];
  score_weights: {
    eta: number;
    congestion: number;
    emissions: number;
  };
}

// ── Search ───────────────────────────────────────────────────────────────────

export type SortMode = "fastest" | "cleanest" | "balanced";

export interface SearchParams {
  origin: string;
  destination: string;
  travelMode: TravelMode;
  vehicleEmissionType: VehicleEmissionType;
}

// ── Provider status ──────────────────────────────────────────────────────────

export interface ProviderStatus {
  googleKeyConfigured: boolean;
  appleMapkitConfigured: boolean;
  appleMapkitTokenPresent: boolean;
  appEnv: string;
  activeProvider: string;
}
