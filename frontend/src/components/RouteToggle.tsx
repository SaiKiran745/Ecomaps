"use client";

import { SortMode } from "@/lib/types";
import clsx from "clsx";

interface Props {
  mode: SortMode;
  onChange: (mode: SortMode) => void;
}

const OPTIONS: { value: SortMode; label: string; icon: string }[] = [
  { value: "fastest", label: "Fastest", icon: "⚡" },
  { value: "cleanest", label: "Cleanest", icon: "🌿" },
  { value: "balanced", label: "Best Balanced", icon: "⚖️" },
];

export default function RouteToggle({ mode, onChange }: Props) {
  return (
    <div className="flex items-center bg-gray-900 border border-gray-700 rounded-xl p-1 gap-1">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={clsx(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
            mode === opt.value
              ? "bg-eco-700 text-white shadow-sm"
              : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
          )}
        >
          <span>{opt.icon}</span>
          {opt.label}
        </button>
      ))}
    </div>
  );
}
