"use client";

import { useState } from "react";

interface Props {
  onSearch: (origin: string, destination: string) => void;
  loading?: boolean;
  defaultOrigin?: string;
  defaultDestination?: string;
}

export default function SearchForm({
  onSearch,
  loading,
  defaultOrigin = "",
  defaultDestination = "",
}: Props) {
  const [origin, setOrigin] = useState(defaultOrigin);
  const [destination, setDestination] = useState(defaultDestination);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (origin.trim() && destination.trim()) {
      onSearch(origin.trim(), destination.trim());
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-eco-500 text-sm font-bold">A</span>
        <input
          type="text"
          className="input-field pl-8"
          placeholder="Origin (e.g. San Francisco, CA)"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          required
          autoComplete="off"
        />
      </div>

      {/* Swap button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => { setOrigin(destination); setDestination(origin); }}
          className="text-gray-500 hover:text-eco-400 transition-colors text-xs"
          title="Swap origin and destination"
        >
          ⇅ swap
        </button>
      </div>

      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-red-400 text-sm font-bold">B</span>
        <input
          type="text"
          className="input-field pl-8"
          placeholder="Destination (e.g. Oakland, CA)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          required
          autoComplete="off"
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
  );
}
