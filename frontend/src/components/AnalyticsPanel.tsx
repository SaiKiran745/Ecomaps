"use client";
import { RouteResult } from "@/lib/types";

interface Props {
  routes: RouteResult[];
  weights: { eta: number; congestion: number; emissions: number };
}

const ROUTE_COLORS = ["#007AFF", "#34C759", "#FF9500"];

function CompareBar({ routes, getValue, label, unit = "", invert = false }: {
  routes: RouteResult[];
  getValue: (r: RouteResult) => number;
  label: string;
  unit?: string;
  invert?: boolean;
}) {
  const values = routes.map(getValue);
  const maxVal = Math.max(...values);
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 mb-2">{label}</p>
      <div className="space-y-2">
        {routes.map((r, i) => {
          const val = getValue(r);
          const pct = maxVal > 0 ? (val / maxVal) * 100 : 0;
          const barPct = invert ? 100 - pct + 10 : pct;
          return (
            <div key={r.id} className="flex items-center gap-3">
              <span className="text-xs text-gray-500 w-16 shrink-0 uppercase">
                {r.id.replace("_", " ")}
              </span>
              <div className="flex-1 bg-gray-800 rounded-full h-2 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(barPct, 100)}%`, backgroundColor: ROUTE_COLORS[i % ROUTE_COLORS.length] }} />
              </div>
              <span className="text-xs text-gray-300 w-16 text-right shrink-0">
                {val.toFixed(val < 10 ? 1 : 0)}{unit}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AnalyticsPanel({ routes, weights }: Props) {
  const totalWeight = weights.eta + weights.congestion + weights.emissions;
  const vehicle = routes[0]?.vehicle_emission_type ?? "GASOLINE";
  const mode = routes[0]?.travel_mode ?? "DRIVE";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="card md:col-span-2">
        <h3 className="text-sm font-semibold text-white mb-5">Route comparison</h3>
        <div className="space-y-6">
          <CompareBar routes={routes} getValue={(r) => r.eta_minutes}
            label="Travel time — lower is better" unit=" min" invert />
          <CompareBar routes={routes} getValue={(r) => r.distance_miles}
            label="Distance — lower is better" unit=" mi" invert />
          <CompareBar routes={routes} getValue={(r) => r.congestion_score * 100}
            label="Congestion ratio % — lower is better" unit="%" invert />
          <CompareBar routes={routes} getValue={(r) => r.estimated_emissions_g ?? 0}
            label="Est. emissions g CO₂ — lower is better" unit=" g" invert />
          <CompareBar routes={routes} getValue={(r) => r.overall_score * 100}
            label="Overall score — higher is better" unit="%" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-4">Score weights</h3>
          <div className="space-y-3">
            {[
              { label: "ETA",        value: weights.eta,        color: "#007AFF" },
              { label: "Congestion", value: weights.congestion, color: "#FF9500" },
              { label: "Emissions",  value: weights.emissions,  color: "#34C759" },
            ].map((w) => (
              <div key={w.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">{w.label}</span>
                  <span className="text-gray-200 font-medium">{Math.round((w.value / totalWeight) * 100)}%</span>
                </div>
                <div className="score-bar-track">
                  <div className="h-full rounded-full"
                    style={{ width: `${(w.value / totalWeight) * 100}%`, backgroundColor: w.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-3">Vehicle profile</h3>
          <dl className="text-xs space-y-1">
            <div className="flex justify-between">
              <dt className="text-gray-500">Mode</dt>
              <dd className="text-gray-200">{mode.charAt(0) + mode.slice(1).toLowerCase().replace("_", "-")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Powertrain</dt>
              <dd className="text-gray-200">
                {vehicle === "NONE" ? "N/A" : vehicle.charAt(0) + vehicle.slice(1).toLowerCase()}
              </dd>
            </div>
          </dl>
          <ul className="mt-3 space-y-1 text-xs text-gray-400 border-t border-gray-800 pt-3">
            {vehicle === "ELECTRIC" ? (
              <li>· Zero direct tailpipe emissions scored</li>
            ) : vehicle === "HYBRID" ? (
              <li>· Base: ~75 g CO₂/km (hybrid factor)</li>
            ) : vehicle === "DIESEL" ? (
              <li>· Base: ~130 g CO₂/km (diesel factor)</li>
            ) : mode === "WALK" || mode === "BICYCLE" ? (
              <li>· Zero motorised emissions</li>
            ) : (
              <li>· Base: ~120 g CO₂/km (gasoline factor)</li>
            )}
            <li>· Congestion adds up to +50% emissions</li>
            <li>· Idle penalty: 10 g/min in traffic</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
