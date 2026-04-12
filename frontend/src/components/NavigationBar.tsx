"use client";
/**
 * NavigationBar — sticky bar shown in navigation mode.
 * Displays live ETA, remaining distance, and a reroute indicator.
 */
import { RouteResult } from "@/lib/types";
import { GeoPosition } from "@/hooks/useGeolocation";

interface Props {
  route: RouteResult;
  userLocation: GeoPosition;
  rerouting: boolean;
  onStopNav: () => void;
}

export default function NavigationBar({ route, userLocation, rerouting, onStopNav }: Props) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-950/95 backdrop-blur-md border-t border-gray-800 px-4 py-3 safe-area-inset-bottom">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* ETA block */}
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-bold text-white">{Math.round(route.eta_minutes)}</span>
          <span className="text-gray-400 text-sm">min</span>
          <span className="text-gray-600 mx-1">·</span>
          <span className="text-lg font-semibold text-gray-200">{route.distance_miles.toFixed(1)}</span>
          <span className="text-gray-400 text-sm">mi</span>
        </div>

        {/* Route label */}
        <div className="text-center hidden sm:block">
          <p className="text-xs text-gray-500">via {route.id.replace("_", " ").toUpperCase()}</p>
          <p className="text-xs font-medium text-eco-400">{route.recommendation_label}</p>
        </div>

        {/* Status + stop */}
        <div className="flex items-center gap-3">
          {rerouting ? (
            <span className="text-xs text-yellow-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              Rerouting…
            </span>
          ) : (
            <span className="text-xs text-eco-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-eco-400 animate-pulse" />
              Live
            </span>
          )}
          <button
            onClick={onStopNav}
            className="bg-red-700 hover:bg-red-600 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            End
          </button>
        </div>
      </div>

      {/* Location accuracy */}
      <p className="text-center text-xs text-gray-700 mt-1">
        GPS ±{Math.round(userLocation.accuracy)}m
      </p>
    </div>
  );
}
