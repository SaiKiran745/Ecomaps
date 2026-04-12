"use client";

import { useEffect, useState, Suspense, useRef, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { compareRoutes, getDemoRoutes } from "@/lib/api";
import { RouteCompareResponse, RouteResult, SortMode, TravelMode, VehicleEmissionType } from "@/lib/types";
import MapView from "@/components/MapView";
import RouteCard from "@/components/RouteCard";
import RouteToggle from "@/components/RouteToggle";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import VehicleSelector from "@/components/VehicleSelector";
import NavigationBar from "@/components/NavigationBar";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useGeolocation } from "@/hooks/useGeolocation";

const REROUTE_INTERVAL_MS = 60_000;  // refresh when in live nav mode

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const origin = searchParams.get("origin") || "";
  const destination = searchParams.get("destination") || "";
  const isDemo = searchParams.get("demo") === "true";
  const initialMode = (searchParams.get("mode") as TravelMode) || "DRIVE";
  const initialEmission = (searchParams.get("emission") as VehicleEmissionType) || "GASOLINE";

  const [data, setData] = useState<RouteCompareResponse | null>(null);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>("balanced");
  const [selectedRouteId, setSelectedRouteId] = useState<string>("");
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [travelMode, setTravelMode] = useState<TravelMode>(initialMode);
  const [emissionType, setEmissionType] = useState<VehicleEmissionType>(initialEmission);

  // Navigation mode
  const [navMode, setNavMode] = useState(false);
  const [rerouting, setRerouting] = useState(false);
  const rerouteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geo = useGeolocation({ watch: navMode, enableHighAccuracy: true });

  const load = useCallback(async (originOverride?: string) => {
    setLoading(true);
    setError("");
    try {
      const result = isDemo
        ? await getDemoRoutes()
        : await compareRoutes(originOverride ?? origin, destination, {
            travelMode,
            vehicleEmissionType: emissionType,
          });
      setData(result);
      if (result.routes.length > 0) setSelectedRouteId(result.routes[0].id);
    } catch (e: any) {
      setError(e.message || "Failed to load routes");
    } finally {
      setLoading(false);
      setRerouting(false);
    }
  }, [isDemo, origin, destination, travelMode, emissionType]);

  // Initial load
  useEffect(() => {
    if (isDemo || (origin && destination)) {
      load();
    } else {
      router.push("/");
    }
  }, []);

  // Reload when vehicle/mode changes
  useEffect(() => {
    if (!data) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelMode, emissionType]);

  // Auto-reroute in nav mode every REROUTE_INTERVAL_MS
  useEffect(() => {
    if (!navMode || !geo.position) return;
    const tick = () => {
      setRerouting(true);
      const locStr = `${geo.position!.lat.toFixed(6)},${geo.position!.lng.toFixed(6)}`;
      load(locStr);
    };
    rerouteTimer.current = setInterval(tick, REROUTE_INTERVAL_MS);
    return () => { if (rerouteTimer.current) clearInterval(rerouteTimer.current); };
  }, [navMode, geo.position, load]);

  function startNav() {
    geo.request();
    setNavMode(true);
  }

  function stopNav() {
    setNavMode(false);
    if (rerouteTimer.current) clearInterval(rerouteTimer.current);
  }

  function sortedRoutes(routes: RouteResult[]): RouteResult[] {
    const copy = [...routes];
    if (sortMode === "fastest") return copy.sort((a, b) => a.eta_minutes - b.eta_minutes);
    if (sortMode === "cleanest") return copy.sort((a, b) => a.emissions_score - b.emissions_score);
    return copy.sort((a, b) => b.overall_score - a.overall_score);
  }

  if (loading && !data) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <LoadingSpinner />
        <p className="mt-4 text-gray-400 text-sm">Fetching routes and scoring…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-4">
        <p className="text-red-400 font-medium text-center max-w-md">{error}</p>
        <button className="btn-secondary" onClick={() => router.push("/")}>← New search</button>
      </div>
    );
  }

  if (!data) return null;

  const displayRoutes = sortedRoutes(data.routes);
  const selectedRoute = data.routes.find((r) => r.id === selectedRouteId) || data.routes[0];

  return (
    <main className={`max-w-7xl mx-auto px-4 py-8 ${navMode ? "pb-28" : ""}`}>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <button onClick={() => router.push("/")} className="text-sm text-gray-500 hover:text-blue-400 transition-colors mb-1">
            ← New search
          </button>
          <h1 className="text-xl font-bold text-white">
            {data.origin} → {data.destination}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {/* Provider badge */}
            <span className={`text-xs rounded-full px-2 py-0.5 border font-medium ${
              data.provider === "google"
                ? "bg-blue-900/40 text-blue-300 border-blue-700/40"
                : "bg-yellow-900/40 text-yellow-400 border-yellow-700/40"
            }`}>
              {data.provider === "google" ? "Google Routes" : "Mock / Demo"}
            </span>

            {data.is_mock && !data.google_key_configured && (
              <span title="Set GOOGLE_MAPS_API_KEY in backend/.env"
                className="text-xs bg-gray-800 text-gray-400 border border-gray-700 rounded-full px-2 py-0.5 cursor-help">
                no backend key
              </span>
            )}

            {data.fallback_reason && (
              <span title={data.fallback_reason}
                className="text-xs bg-yellow-900/30 text-yellow-500 border border-yellow-700/30 rounded-full px-2 py-0.5 cursor-help max-w-xs truncate">
                fallback: {data.fallback_reason.substring(0, 60)}
              </span>
            )}

            {/* Live nav indicator */}
            {navMode && (
              <span className="text-xs bg-eco-900/40 text-eco-400 border border-eco-700/40 rounded-full px-2 py-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-eco-400 animate-pulse" />
                Live navigation
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <RouteToggle mode={sortMode} onChange={setSortMode} />
          <div className="flex items-center gap-2">
            {!navMode ? (
              <button
                onClick={startNav}
                className="btn-secondary text-xs flex items-center gap-1.5"
                title="Start live navigation with current location"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-eco-400" />
                Navigate
              </button>
            ) : (
              <button onClick={stopNav} className="btn-secondary text-xs text-red-400 border-red-700/50">
                Stop nav
              </button>
            )}
            <button className="btn-secondary text-xs" onClick={() => setShowAnalytics((p) => !p)}>
              {showAnalytics ? "Hide" : "Show"} analytics
            </button>
          </div>
        </div>
      </div>

      {/* Vehicle selector strip (quick-change in results) */}
      <div className="mb-4">
        <VehicleSelector
          travelMode={travelMode}
          emissionType={emissionType}
          onTravelModeChange={setTravelMode}
          onEmissionTypeChange={setEmissionType}
          compact
        />
      </div>

      {/* Loading overlay when rerouting */}
      {loading && data && (
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
          <LoadingSpinner size="sm" />
          {rerouting ? "Rerouting…" : "Updating routes…"}
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Map */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <div className="rounded-2xl overflow-hidden border border-gray-800 h-[420px] lg:h-[520px]">
            <MapView
              routes={data.routes}
              selectedRouteId={selectedRouteId}
              userLocation={geo.position ?? undefined}
            />
          </div>
        </div>

        {/* Route cards */}
        <div className="lg:col-span-2 order-1 lg:order-2 flex flex-col gap-3">
          {displayRoutes.map((route, i) => (
            <RouteCard
              key={route.id}
              route={route}
              rank={i + 1}
              isSelected={route.id === selectedRouteId}
              sortMode={sortMode}
              onClick={() => setSelectedRouteId(route.id)}
            />
          ))}
        </div>
      </div>

      {/* Analytics panel */}
      {showAnalytics && (
        <div className="mt-8">
          <AnalyticsPanel routes={data.routes} weights={data.score_weights} />
        </div>
      )}

      {/* Navigation bar (fixed bottom) */}
      {navMode && selectedRoute && geo.position && (
        <NavigationBar
          route={selectedRoute}
          userLocation={geo.position}
          rerouting={rerouting}
          onStopNav={stopNav}
        />
      )}
    </main>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[80vh] flex items-center justify-center">
        <LoadingSpinner />
      </div>
    }>
      <ResultsContent />
    </Suspense>
  );
}
