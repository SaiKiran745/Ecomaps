"use client";
import { RouteResult, SortMode } from "@/lib/types";
import clsx from "clsx";

interface Props {
  route: RouteResult;
  rank: number;
  isSelected: boolean;
  sortMode: SortMode;
  onClick: () => void;
}

const LABEL_COLORS: Record<string, string> = {
  Fastest:       "bg-blue-900/50 text-blue-300 border-blue-700/40",
  Cleanest:      "bg-eco-900/50 text-eco-300 border-eco-700/40",
  "Best Balanced": "bg-purple-900/50 text-purple-300 border-purple-700/40",
  Alternative:   "bg-gray-800 text-gray-400 border-gray-700",
};

const ROUTE_COLORS = ["#007AFF", "#34C759", "#FF9500"];   // Apple palette

const EMISSION_ICONS: Record<string, string> = {
  GASOLINE: "⛽", DIESEL: "🔵", HYBRID: "🔋", ELECTRIC: "⚡", NONE: "", TWO_WHEELER: "🏍",
};

function ScoreBar({ label, value, color, tooltip }: {
  label: string; value: number; color: string; tooltip: string;
}) {
  const pct = Math.round(value * 100);
  return (
    <div title={tooltip}>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>{label}</span>
        <span className="font-medium text-gray-200">{pct}%</span>
      </div>
      <div className="score-bar-track">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export default function RouteCard({ route, rank, isSelected, sortMode, onClick }: Props) {
  const routeColor = ROUTE_COLORS[(rank - 1) % ROUTE_COLORS.length];
  const emissionIcon = EMISSION_ICONS[route.vehicle_emission_type] ?? "";

  return (
    <button
      onClick={onClick}
      className={clsx(
        "w-full text-left rounded-2xl border p-4 transition-all duration-200 cursor-pointer",
        isSelected
          ? "border-blue-600/60 bg-gray-900 shadow-lg shadow-blue-900/20"
          : "border-gray-800 bg-gray-900/60 hover:border-gray-700 hover:bg-gray-900"
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: routeColor }} />
          <span className="text-white font-semibold text-sm">
            {route.id.replace("_", " ").toUpperCase()}
          </span>
          {route.is_eco_route && (
            <span className="text-xs bg-eco-900/50 text-eco-300 border border-eco-700/40 rounded-full px-1.5 py-0.5">
              eco
            </span>
          )}
        </div>
        <span className={clsx(
          "text-xs border rounded-full px-2 py-0.5 font-medium shrink-0",
          LABEL_COLORS[route.recommendation_label] ?? LABEL_COLORS.Alternative
        )}>
          {route.recommendation_label}
        </span>
      </div>

      {/* Key metrics — miles primary */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-gray-800/60 rounded-xl p-2.5 text-center">
          <p className="text-white font-bold text-base">{Math.round(route.eta_minutes)}m</p>
          <p className="text-gray-500 text-xs mt-0.5">ETA</p>
        </div>
        <div className="bg-gray-800/60 rounded-xl p-2.5 text-center">
          <p className="text-white font-bold text-base">{route.distance_miles.toFixed(1)}</p>
          <p className="text-gray-500 text-xs mt-0.5">mi</p>
        </div>
        <div className="bg-gray-800/60 rounded-xl p-2.5 text-center">
          <p className="text-white font-bold text-base">{Math.round(route.overall_score * 100)}</p>
          <p className="text-gray-500 text-xs mt-0.5">score</p>
        </div>
      </div>

      {/* Emission type badge */}
      {emissionIcon && (
        <div className="flex items-center gap-1 mb-3">
          <span className="text-xs text-gray-600">vehicle:</span>
          <span className="text-xs text-gray-400">
            {emissionIcon} {route.vehicle_emission_type.charAt(0) + route.vehicle_emission_type.slice(1).toLowerCase()}
          </span>
          {route.vehicle_emission_type === "ELECTRIC" && (
            <span className="text-xs text-eco-400 ml-1">— zero direct emissions</span>
          )}
        </div>
      )}

      {/* Score bars */}
      <div className="space-y-2 mb-3">
        <ScoreBar label="Congestion" value={1 - route.congestion_score} color="#FF9500"
          tooltip={`${(route.congestion_score * 100).toFixed(0)}% slower than free flow`} />
        <ScoreBar label="Est. emissions" value={1 - route.emissions_score} color="#34C759"
          tooltip={
            route.vehicle_emission_type === "ELECTRIC"
              ? "Electric — zero direct tailpipe emissions"
              : "Heuristic estimate — lower is cleaner"
          } />
        <ScoreBar label="Overall" value={route.overall_score} color="#007AFF"
          tooltip="Weighted: 40% ETA + 35% congestion + 25% emissions" />
      </div>

      {/* Explanation bullets (selected only) */}
      {isSelected && route.explanation.length > 0 && (
        <ul className="mt-3 border-t border-gray-800 pt-3 space-y-1">
          {route.explanation.map((line, i) => (
            <li key={i} className="text-xs text-gray-400 flex gap-1.5">
              <span className="text-blue-500 shrink-0">·</span>
              {line}
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}
