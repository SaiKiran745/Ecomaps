"use client";
import { useState, useEffect, useCallback, useRef } from "react";

export interface GeoPosition {
  lat: number;
  lng: number;
  accuracy: number;
  heading?: number;
}

interface UseGeolocationOptions {
  watch?: boolean;          // continuously update (nav mode)
  enableHighAccuracy?: boolean;
}

export function useGeolocation(options: UseGeolocationOptions = {}) {
  const { watch = false, enableHighAccuracy = true } = options;
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const watchIdRef = useRef<number | null>(null);

  const onSuccess = useCallback((pos: GeolocationPosition) => {
    setPosition({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      heading: pos.coords.heading ?? undefined,
    });
    setError("");
    setLoading(false);
  }, []);

  const onError = useCallback((err: GeolocationPositionError) => {
    setError(err.message);
    setLoading(false);
  }, []);

  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported by this browser");
      return;
    }
    setLoading(true);
    setError("");

    if (watch) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = navigator.geolocation.watchPosition(onSuccess, onError, {
        enableHighAccuracy,
        maximumAge: 5000,
        timeout: 10000,
      });
    } else {
      navigator.geolocation.getCurrentPosition(onSuccess, onError, {
        enableHighAccuracy,
        maximumAge: 10000,
        timeout: 10000,
      });
    }
  }, [watch, enableHighAccuracy, onSuccess, onError]);

  // Stop watching when hook unmounts or watch=false
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return { position, error, loading, request };
}
