"use client";
import Script from "next/script";

/** Loads MapKit JS and fires a 'mapkitscript_loaded' browser event when ready. */
export default function MapKitScript() {
  return (
    <Script
      src="https://cdn.apple-mapkit.com/mk/5.x.x.x/mapkit.js"
      crossOrigin="anonymous"
      strategy="afterInteractive"
      onLoad={() => {
        window.dispatchEvent(new Event("mapkitscript_loaded"));
      }}
    />
  );
}
