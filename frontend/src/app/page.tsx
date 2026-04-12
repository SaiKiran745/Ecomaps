"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PlacesAutocomplete from "@/components/PlacesAutocomplete";
import VehicleSelector from "@/components/VehicleSelector";
import ProviderStatus from "@/components/ProviderStatus";
import { useGeolocation } from "@/hooks/useGeolocation";
import { TravelMode, VehicleEmissionType } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const geo = useGeolocation();

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [travelMode, setTravelMode] = useState<TravelMode>("DRIVE");
  const [emissionType, setEmissionType] = useState<VehicleEmissionType>("GASOLINE");
  const [loading, setLoading] = useState(false);

  function useCurrentLocation() {
    geo.request();
  }

  // Fill origin with current location once geo resolves
  if (geo.position && !origin.startsWith("My location")) {
    const { lat, lng } = geo.position;
    setOrigin(`My location (${lat.toFixed(5)},${lng.toFixed(5)})`);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) return;
    setLoading(true);
    const params = new URLSearchParams({
      origin: origin.trim(),
      destination: destination.trim(),
      mode: travelMode,
      emission: emissionType,
    });
    router.push(`/results?${params.toString()}`);
  }

  function handleSwap() {
    setOrigin(destination);
    setDestination(origin);
  }

  return (
    <main className="min-h-[90vh] flex flex-col items-center justify-center px-4 py-16">
      {/* Hero */}
      <div className="text-center mb-10 max-w-2xl">
        <div className="inline-flex items-center gap-2 bg-blue-900/30 border border-blue-700/40 rounded-full px-4 py-1.5 text-blue-400 text-sm mb-6">
          <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          Apple Maps · Google Routes · Vehicle-aware scoring
        </div>
        <h1 className="text-5xl font-bold text-white mb-4 leading-tight">
          Find the <span className="text-blue-400">smarter route</span>,<br />
          not just the fastest one
        </h1>
        <p className="text-gray-400 text-lg leading-relaxed">
          Compare routes by ETA, congestion, and estimated emissions — tailored to your vehicle.
        </p>
      </div>

      {/* Search card */}
      <div className="w-full max-w-lg">
        <div className="card">
          <form onSubmit={handleSearch} className="space-y-3">
            {/* Origin */}
            <div className="flex gap-2 items-start">
              <div className="flex-1">
                <PlacesAutocomplete
                  value={origin}
                  onChange={setOrigin}
                  placeholder="Origin — type or use location"
                  label="A"
                  labelColor="text-eco-500"
                />
              </div>
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={geo.loading}
                title="Use current location"
                className="mt-1 p-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl text-gray-400 hover:text-blue-400 transition-colors"
              >
                {geo.loading ? (
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
                    <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>
                  </svg>
                )}
              </button>
            </div>

            {geo.error && (
              <p className="text-xs text-yellow-500 -mt-1">{geo.error}</p>
            )}

            {/* Swap */}
            <div className="flex justify-center">
              <button type="button" onClick={handleSwap}
                className="text-gray-500 hover:text-blue-400 transition-colors text-xs">
                ⇅ swap
              </button>
            </div>

            {/* Destination */}
            <PlacesAutocomplete
              value={destination}
              onChange={setDestination}
              placeholder="Destination"
              label="B"
              labelColor="text-red-400"
            />

            {/* Vehicle selector */}
            <div className="pt-1">
              <p className="text-xs text-gray-500 mb-2">Vehicle</p>
              <VehicleSelector
                travelMode={travelMode}
                emissionType={emissionType}
                onTravelModeChange={setTravelMode}
                onEmissionTypeChange={setEmissionType}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !origin.trim() || !destination.trim()}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Searching…" : "Compare Routes"}
            </button>
          </form>
        </div>

        {/* Provider status */}
        <div className="mt-4 px-1">
          <ProviderStatus />
        </div>
      </div>

      {/* Feature pills */}
      <div className="mt-10 flex flex-wrap justify-center gap-3 max-w-xl">
        {[
          { icon: "🗺️", label: "Apple MapKit JS" },
          { icon: "🔍", label: "Google Places search" },
          { icon: "⚡", label: "ETA + miles" },
          { icon: "🌿", label: "Vehicle emissions" },
          { icon: "📡", label: "Live navigation" },
        ].map((f) => (
          <div key={f.label}
            className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-full px-4 py-1.5 text-sm text-gray-300">
            <span>{f.icon}</span>{f.label}
          </div>
        ))}
      </div>
    </main>
  );
}
