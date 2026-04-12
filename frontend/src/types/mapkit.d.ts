/**
 * Minimal TypeScript declarations for Apple MapKit JS (cdn.apple-mapkit.com).
 * These cover the subset used by EcoTraffic. For the full API reference, see:
 * https://developer.apple.com/documentation/mapkitjs
 */
declare namespace mapkit {
  interface InitOptions {
    authorizationCallback: (done: (token: string) => void) => void;
    language?: string;
  }

  function init(options: InitOptions): void;

  // ── Geometry ──────────────────────────────────────────────────────────────
  class Coordinate {
    constructor(latitude: number, longitude: number);
    latitude: number;
    longitude: number;
  }

  class CoordinateSpan {
    constructor(latitudeDelta: number, longitudeDelta: number);
    latitudeDelta: number;
    longitudeDelta: number;
  }

  class CoordinateRegion {
    constructor(center: Coordinate, span: CoordinateSpan);
    center: Coordinate;
    span: CoordinateSpan;
  }

  class BoundingRegion {
    constructor(north: number, east: number, south: number, west: number);
    toCoordinateRegion(): CoordinateRegion;
  }

  class Padding {
    constructor(topOrInsets: number, right?: number, bottom?: number, left?: number);
  }

  // ── Styling ───────────────────────────────────────────────────────────────
  class Style {
    constructor(properties?: {
      lineWidth?: number;
      strokeColor?: string;
      strokeOpacity?: number;
      fillColor?: string;
      fillOpacity?: number;
      lineDash?: number[];
      lineCap?: "butt" | "round" | "square";
      lineJoin?: "miter" | "round" | "bevel";
    });
    strokeColor: string;
    lineWidth: number;
  }

  // ── Overlays ──────────────────────────────────────────────────────────────
  class PolylineOverlay {
    constructor(points: Coordinate[], options?: { style?: Style; data?: object });
    style: Style;
    data: object;
  }

  // ── Annotations ───────────────────────────────────────────────────────────
  class Annotation {
    constructor(coordinate: Coordinate, factory: (coord: Coordinate, opts: object) => HTMLElement, options?: object);
  }

  class MarkerAnnotation {
    constructor(
      coordinate: Coordinate,
      options?: {
        title?: string;
        subtitle?: string;
        color?: string;
        glyphText?: string;
        glyphColor?: string;
        selected?: boolean;
      }
    );
    coordinate: Coordinate;
    title: string;
  }

  class ImageAnnotation {
    constructor(coordinate: Coordinate, options?: { url?: { 1: string }; size?: { width: number; height: number } });
  }

  // ── Map ───────────────────────────────────────────────────────────────────
  interface MapConstructorOptions {
    colorScheme?: string;
    mapType?: string;
    showsCompass?: string;
    showsZoomControl?: boolean;
    showsMapTypeControl?: boolean;
    showsUserLocation?: boolean;
    tracksUserLocation?: boolean;
    showsUserLocationControl?: boolean;
    padding?: Padding;
  }

  class Map {
    constructor(parent: HTMLElement | string, options?: MapConstructorOptions);

    region: CoordinateRegion;
    center: Coordinate;
    zoom: number;
    colorScheme: string;

    addOverlay(overlay: PolylineOverlay): void;
    addOverlays(overlays: PolylineOverlay[]): void;
    removeOverlay(overlay: PolylineOverlay): void;
    removeOverlays(overlays: PolylineOverlay[]): void;

    addAnnotation(annotation: MarkerAnnotation | ImageAnnotation): void;
    addAnnotations(annotations: Array<MarkerAnnotation | ImageAnnotation>): void;
    removeAnnotation(annotation: MarkerAnnotation | ImageAnnotation): void;
    removeAnnotations(annotations: Array<MarkerAnnotation | ImageAnnotation>): void;

    showItems(
      items: Array<PolylineOverlay | MarkerAnnotation | ImageAnnotation>,
      options?: { animate?: boolean; padding?: Padding }
    ): CoordinateRegion;

    setRegionAnimated(region: CoordinateRegion, animate?: boolean): void;
    setCenterAnimated(center: Coordinate, animate?: boolean): void;

    destroy(): void;

    static ColorSchemes: { Light: string; Dark: string };
    static MapTypes: { Standard: string; Satellite: string; Hybrid: string; MutedStandard: string };
    static FeatureVisibility: { Visible: string; Hidden: string; Adaptive: string };
  }
}

interface Window {
  mapkit: typeof mapkit;
}
