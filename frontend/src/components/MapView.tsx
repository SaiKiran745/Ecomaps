"use client";
/**
 * MapView — smart map renderer.
 *
 * Priority:
 *  1. Apple MapKit JS  — when NEXT_PUBLIC_APPLE_MAPKIT_TOKEN is set
 *  2. Google Maps JS   — fallback when Google key is set (no MapKit token needed)
 *  3. Route-list card  — when neither key is present
 *
 * MapKit JS:  cdn.apple-mapkit.com — requires Apple Developer JWT
 * Google Maps: maps.googleapis.com  — same key used for Places autocomplete
 */
import { useEffect, useRef, useMemo, useState } from "react";
import { decode } from "@googlemaps/polyline-codec";
import { useMapKit } from "@/hooks/useMapKit";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
import { RouteResult } from "@/lib/types";
import LoadingSpinner from "./LoadingSpinner";

interface Props {
  routes: RouteResult[];
  selectedRouteId: string;
  userLocation?: { lat: number; lng: number } | null;
}

const ROUTE_COLORS = ["#007AFF", "#34C759", "#FF9500"];
const SEL_WEIGHT = 6;
const UNSEL_WEIGHT = 3;

// ── Helpers ───────────────────────────────────────────────────────────────────

function decodePath(encoded: string): Array<{ lat: number; lng: number }> {
  if (!encoded) return [];
  try {
    return decode(encoded, 5).map(([lat, lng]) => ({ lat, lng }));
  } catch {
    return [];
  }
}

// ── MapKit JS renderer ────────────────────────────────────────────────────────

function MapKitRenderer({ routes, selectedRouteId, userLocation }: Props) {
  const { state, error } = useMapKit();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapkit.Map | null>(null);
  const overlaysRef = useRef<mapkit.PolylineOverlay[]>([]);
  const annotationsRef = useRef<mapkit.MarkerAnnotation[]>([]);

  const decodedPaths = useMemo(
    () => (state === "ready" ? routes.map((r) => decodePath(r.polyline).map(
      ({ lat, lng }) => new window.mapkit.Coordinate(lat, lng)
    )) : []),
    [routes, state]
  );

  useEffect(() => {
    if (state !== "ready" || !containerRef.current || mapRef.current) return;
    mapRef.current = new window.mapkit.Map(containerRef.current, {
      colorScheme: window.mapkit.Map.ColorSchemes.Dark,
      mapType: window.mapkit.Map.MapTypes.Standard,
      showsCompass: window.mapkit.Map.FeatureVisibility.Hidden,
      showsZoomControl: true,
    });
    return () => { mapRef.current?.destroy(); mapRef.current = null; };
  }, [state]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || state !== "ready") return;

    if (overlaysRef.current.length) map.removeOverlays(overlaysRef.current);
    if (annotationsRef.current.length) map.removeAnnotations(annotationsRef.current);
    overlaysRef.current = [];
    annotationsRef.current = [];

    const allCoords: mapkit.Coordinate[] = [];

    const order = [...routes.keys()].sort((a, b) =>
      routes[a].id === selectedRouteId ? 1 : routes[b].id === selectedRouteId ? -1 : 0
    );

    order.forEach((i) => {
      const path = decodedPaths[i];
      if (!path?.length) return;
      const isSelected = routes[i].id === selectedRouteId;
      overlaysRef.current.push(new window.mapkit.PolylineOverlay(path, {
        style: new window.mapkit.Style({
          strokeColor: ROUTE_COLORS[i % ROUTE_COLORS.length],
          strokeOpacity: isSelected ? 1.0 : 0.3,
          lineWidth: isSelected ? SEL_WEIGHT : UNSEL_WEIGHT,
          lineCap: "round",
          lineJoin: "round",
        }),
      }));
      allCoords.push(...path);
    });
    map.addOverlays(overlaysRef.current);

    const first = decodedPaths[0];
    if (first?.length) {
      const pins = [
        new window.mapkit.MarkerAnnotation(first[0], { title: "Start", color: "#34C759", glyphText: "A" }),
        new window.mapkit.MarkerAnnotation(first[first.length - 1], { title: "End", color: "#FF3B30", glyphText: "B" }),
      ];
      if (userLocation) {
        pins.push(new window.mapkit.MarkerAnnotation(
          new window.mapkit.Coordinate(userLocation.lat, userLocation.lng),
          { title: "You", color: "#007AFF", glyphText: "◉" }
        ));
      }
      annotationsRef.current = pins;
      map.addAnnotations(pins);
    }

    if (allCoords.length) {
      const lats = allCoords.map((c) => c.latitude);
      const lngs = allCoords.map((c) => c.longitude);
      const region = new window.mapkit.BoundingRegion(
        Math.max(...lats), Math.max(...lngs),
        Math.min(...lats), Math.min(...lngs)
      ).toCoordinateRegion();
      map.setRegionAnimated(new window.mapkit.CoordinateRegion(
        region.center,
        new window.mapkit.CoordinateSpan(region.span.latitudeDelta * 1.3, region.span.longitudeDelta * 1.3)
      ));
    }
  }, [decodedPaths, selectedRouteId, state, routes, userLocation]);

  if (state === "error") {
    return <div className="w-full h-full bg-gray-900 flex items-center justify-center">
      <p className="text-red-400 text-sm px-4 text-center">MapKit error: {error}</p>
    </div>;
  }
  if (state === "idle" || state === "loading") {
    return <div className="w-full h-full bg-gray-900 flex items-center justify-center"><LoadingSpinner /></div>;
  }
  return <div ref={containerRef} className="w-full h-full" />;
}

// ── Google Maps JS renderer (fallback) ────────────────────────────────────────

function GoogleMapRenderer({ routes, selectedRouteId, userLocation }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const linesRef = useRef<google.maps.Polyline[]>([]);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [ready, setReady] = useState(false);

  const decodedPaths = useMemo(() => routes.map((r) => decodePath(r.polyline)), [routes]);

  // Load Google Maps 'maps' library
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!key) return;
    setOptions({ key, v: "weekly" });
    importLibrary("maps").then(() => setReady(true)).catch(console.error);
  }, []);

  // Create map once
  useEffect(() => {
    if (!ready || !containerRef.current || mapRef.current) return;
    mapRef.current = new google.maps.Map(containerRef.current, {
      zoom: 12,
      center: decodedPaths[0]?.[0] ?? { lat: 37.77, lng: -122.42 },
      mapTypeId: "roadmap",
      styles: [
        { elementType: "geometry", stylers: [{ color: "#0d1117" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#6b7280" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
        { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#1e3a5f" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f172a" }] },
        { featureType: "poi", stylers: [{ visibility: "off" }] },
      ],
      disableDefaultUI: true,
      zoomControl: true,
    });
  }, [ready, decodedPaths]);

  // Re-draw polylines when routes / selection change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    linesRef.current.forEach((l) => l.setMap(null));
    markersRef.current.forEach((m) => m.setMap(null));
    linesRef.current = [];
    markersRef.current = [];

    if (!decodedPaths.some((p) => p.length > 0)) return;

    const bounds = new google.maps.LatLngBounds();

    // Draw unselected first, selected on top
    const order = [...routes.keys()].sort((a, b) =>
      routes[a].id === selectedRouteId ? 1 : routes[b].id === selectedRouteId ? -1 : 0
    );

    order.forEach((i) => {
      const path = decodedPaths[i];
      if (!path.length) return;
      const isSelected = routes[i].id === selectedRouteId;
      const line = new google.maps.Polyline({
        path,
        map,
        strokeColor: ROUTE_COLORS[i % ROUTE_COLORS.length],
        strokeOpacity: isSelected ? 1.0 : 0.3,
        strokeWeight: isSelected ? SEL_WEIGHT : UNSEL_WEIGHT,
        zIndex: isSelected ? 10 : i,
      });
      linesRef.current.push(line);
      path.forEach((pt) => bounds.extend(pt));
    });

    // Start / end markers
    const first = decodedPaths[0];
    if (first?.length) {
      const mkOpts = (pos: google.maps.LatLngLiteral, label: string, color: string) =>
        new google.maps.Marker({
          position: pos, map,
          label: { text: label, color: "white", fontWeight: "bold", fontSize: "12px" },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10, fillColor: color, fillOpacity: 1,
            strokeColor: "#fff", strokeWeight: 2,
          },
        });
      markersRef.current.push(
        mkOpts(first[0], "A", "#34C759"),
        mkOpts(first[first.length - 1], "B", "#FF3B30"),
      );
    }

    if (userLocation) {
      markersRef.current.push(new google.maps.Marker({
        position: userLocation, map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8, fillColor: "#007AFF", fillOpacity: 1,
          strokeColor: "#fff", strokeWeight: 2,
        },
      }));
      bounds.extend(userLocation);
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { top: 60, right: 40, bottom: 40, left: 40 });
    }
  }, [decodedPaths, selectedRouteId, ready, routes, userLocation]);

  if (!ready) {
    return <div className="w-full h-full bg-gray-900 flex items-center justify-center"><LoadingSpinner /></div>;
  }
  return <div ref={containerRef} className="w-full h-full" />;
}

// ── Route-list placeholder (no keys configured) ───────────────────────────────

function NoMapPlaceholder({ routes }: Pick<Props, "routes">) {
  return (
    <div className="w-full h-full bg-gray-900 flex flex-col items-center justify-center gap-4 p-6">
      <div className="text-center max-w-sm">
        <p className="text-sm font-semibold text-gray-300 mb-1">Map unavailable</p>
        <p className="text-xs text-gray-500">
          Set{" "}
          <code className="bg-gray-800 px-1 rounded text-blue-400">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>
          {" "}or{" "}
          <code className="bg-gray-800 px-1 rounded text-blue-400">NEXT_PUBLIC_APPLE_MAPKIT_TOKEN</code>
          {" "}in <code className="bg-gray-800 px-1 rounded">frontend/.env.local</code>.
        </p>
      </div>
      <div className="space-y-2 w-full max-w-xs">
        {routes.map((r, i) => (
          <div key={r.id} className="flex items-center gap-2 text-xs text-gray-400">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ROUTE_COLORS[i % ROUTE_COLORS.length] }} />
            <span className="uppercase font-medium">{r.id.replace("_", " ")}</span>
            <span className="ml-auto">{Math.round(r.eta_minutes)}m · {r.distance_miles.toFixed(1)} mi</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Top-level router ──────────────────────────────────────────────────────────

export default function MapView(props: Props) {
  const hasMapKitToken = !!process.env.NEXT_PUBLIC_APPLE_MAPKIT_TOKEN;
  const hasGoogleKey   = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (hasMapKitToken) return <MapKitRenderer {...props} />;
  if (hasGoogleKey)   return <GoogleMapRenderer {...props} />;
  return <NoMapPlaceholder routes={props.routes} />;
}
