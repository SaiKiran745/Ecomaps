"use client";
import { TravelMode, VehicleEmissionType } from "@/lib/types";
import clsx from "clsx";

interface Props {
  travelMode: TravelMode;
  emissionType: VehicleEmissionType;
  onTravelModeChange: (mode: TravelMode) => void;
  onEmissionTypeChange: (type: VehicleEmissionType) => void;
  compact?: boolean;
}

const MODES: { value: TravelMode; icon: string; label: string }[] = [
  { value: "DRIVE",       icon: "🚗", label: "Drive" },
  { value: "TWO_WHEELER", icon: "🏍",  label: "Moto" },
  { value: "BICYCLE",     icon: "🚲", label: "Bike" },
  { value: "WALK",        icon: "🚶", label: "Walk" },
  { value: "TRANSIT",     icon: "🚌", label: "Transit" },
];

const EMISSION_TYPES: { value: VehicleEmissionType; icon: string; label: string; color: string }[] = [
  { value: "GASOLINE", icon: "⛽", label: "Petrol",   color: "text-orange-400" },
  { value: "DIESEL",   icon: "🔵", label: "Diesel",   color: "text-blue-400" },
  { value: "HYBRID",   icon: "🔋", label: "Hybrid",   color: "text-yellow-400" },
  { value: "ELECTRIC", icon: "⚡", label: "Electric", color: "text-eco-400" },
];

const MOTORISED_MODES: TravelMode[] = ["DRIVE", "TWO_WHEELER"];

export default function VehicleSelector({
  travelMode,
  emissionType,
  onTravelModeChange,
  onEmissionTypeChange,
  compact = false,
}: Props) {
  const showEmission = MOTORISED_MODES.includes(travelMode);

  return (
    <div className="space-y-2">
      {/* Travel mode row */}
      <div className={clsx("flex gap-1", compact ? "flex-wrap" : "")}>
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => {
              onTravelModeChange(m.value);
              if (!MOTORISED_MODES.includes(m.value)) onEmissionTypeChange("NONE");
              else if (emissionType === "NONE") onEmissionTypeChange("GASOLINE");
            }}
            title={m.label}
            className={clsx(
              "flex-1 flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl text-xs font-medium transition-all",
              travelMode === m.value
                ? "bg-blue-900/60 border border-blue-600/60 text-blue-200"
                : "bg-gray-800 border border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-200"
            )}
          >
            <span className="text-base leading-none">{m.icon}</span>
            {!compact && <span>{m.label}</span>}
          </button>
        ))}
      </div>

      {/* Emission type row — only for motorised modes */}
      {showEmission && (
        <div className="flex gap-1">
          {EMISSION_TYPES.map((e) => (
            <button
              key={e.value}
              type="button"
              onClick={() => onEmissionTypeChange(e.value)}
              title={e.label}
              className={clsx(
                "flex-1 flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-lg text-xs font-medium transition-all",
                emissionType === e.value
                  ? "bg-eco-900/60 border border-eco-600/60 text-eco-200"
                  : "bg-gray-800 border border-gray-700 text-gray-400 hover:border-gray-600"
              )}
            >
              <span className="text-sm leading-none">{e.icon}</span>
              {!compact && <span className={emissionType === e.value ? "text-eco-300" : ""}>{e.label}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
