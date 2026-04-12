"use client";
/**
 * PlacesAutocomplete — Google Places autocomplete input.
 *
 * Uses @googlemaps/js-api-loader v2 functional API (setOptions + importLibrary).
 * Falls back to plain text input when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is absent.
 *
 * Attribution: "Powered by Google" shown inside the dropdown per Google's ToS.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  labelColor?: string;
  id?: string;
  disabled?: boolean;
}

let _placesLibLoaded = false;
let _placesLib: Awaited<ReturnType<typeof google.maps.importLibrary>> | null = null;

export default function PlacesAutocomplete({
  value,
  onChange,
  placeholder = "Enter a location",
  label,
  labelColor = "text-eco-500",
  id,
  disabled,
}: Props) {
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [open, setOpen] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [inputVal, setInputVal] = useState(value);
  const serviceRef = useRef<google.maps.places.AutocompleteService | null>(null);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setInputVal(value); }, [value]);

  // Load Google Maps Places library once
  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return;

    if (_placesLibLoaded && window.google?.maps?.places) {
      serviceRef.current = new google.maps.places.AutocompleteService();
      sessionTokenRef.current = new google.maps.places.AutocompleteSessionToken();
      setGoogleReady(true);
      return;
    }

    setOptions({ key: apiKey, v: "weekly" });
    importLibrary("places")
      .then((lib) => {
        _placesLib = lib;
        _placesLibLoaded = true;
        serviceRef.current = new google.maps.places.AutocompleteService();
        sessionTokenRef.current = new google.maps.places.AutocompleteSessionToken();
        setGoogleReady(true);
      })
      .catch(console.error);
  }, []);

  const fetchPredictions = useCallback(
    (input: string) => {
      if (!googleReady || !serviceRef.current || input.length < 2) {
        setSuggestions([]);
        return;
      }
      serviceRef.current.getPlacePredictions(
        { input, sessionToken: sessionTokenRef.current ?? undefined },
        (predictions, status) => {
          if (
            status === google.maps.places.PlacesServiceStatus.OK &&
            predictions
          ) {
            setSuggestions(predictions);
            setOpen(true);
          } else {
            setSuggestions([]);
          }
        }
      );
    },
    [googleReady]
  );

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    setInputVal(v);
    onChange(v);
    fetchPredictions(v);
  }

  function handleSelect(pred: google.maps.places.AutocompletePrediction) {
    const addr = pred.description;
    setInputVal(addr);
    onChange(addr);
    setSuggestions([]);
    setOpen(false);
    if (window.google?.maps?.places) {
      sessionTokenRef.current = new google.maps.places.AutocompleteSessionToken();
    }
  }

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        {label && (
          <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold ${labelColor}`}>
            {label}
          </span>
        )}
        <input
          id={id}
          type="text"
          className={`input-field ${label ? "pl-8" : ""}`}
          placeholder={placeholder}
          value={inputVal}
          onChange={handleInput}
          onFocus={() => { if (suggestions.length) setOpen(true); }}
          autoComplete="off"
          disabled={disabled}
        />
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          {suggestions.map((pred) => (
            <button
              key={pred.place_id}
              type="button"
              className="w-full text-left px-4 py-3 text-sm text-gray-200 hover:bg-gray-800 transition-colors border-b border-gray-800 last:border-b-0"
              onMouseDown={(e) => { e.preventDefault(); handleSelect(pred); }}
            >
              <span className="font-medium text-white">
                {pred.structured_formatting?.main_text ?? pred.description}
              </span>
              {pred.structured_formatting?.secondary_text && (
                <span className="block text-xs text-gray-500 mt-0.5">
                  {pred.structured_formatting.secondary_text}
                </span>
              )}
            </button>
          ))}
          {/* Required Google attribution — Google ToS §9 */}
          <div className="px-4 py-2 flex items-center justify-end gap-1.5 bg-gray-950/80">
            <span className="text-xs text-gray-600">powered by Google</span>
          </div>
        </div>
      )}
    </div>
  );
}
