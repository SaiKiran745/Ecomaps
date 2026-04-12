export default function AboutPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-bold text-white mb-2">How EcoTraffic works</h1>
      <p className="text-gray-400 mb-10">Architecture, providers, scoring model, and limitations</p>

      <section className="space-y-8">

        {/* Architecture */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-4">Hybrid provider architecture</h2>
          <div className="space-y-3 text-sm">
            {[
              {
                layer: "Map rendering",
                provider: "Apple MapKit JS",
                note: "Official Apple web map SDK — renders tiles, overlays, and route polylines in the browser.",
                color: "text-blue-300",
              },
              {
                layer: "Place search",
                provider: "Google Places Autocomplete",
                note: "Real-time address suggestions as you type. Powered by Google. Required attribution shown.",
                color: "text-blue-300",
              },
              {
                layer: "Route computation",
                provider: "Google Routes API v2",
                note: "Traffic-aware alternatives, encoded polylines, duration vs free-flow delta, eco-route labels.",
                color: "text-blue-300",
              },
              {
                layer: "Emissions scoring",
                provider: "EcoTraffic heuristic engine",
                note: "Vehicle-aware estimate based on distance, congestion ratio, and idle penalty.",
                color: "text-eco-300",
              },
            ].map((row) => (
              <div key={row.layer} className="flex gap-4 items-start">
                <span className="text-gray-500 text-xs w-28 shrink-0 mt-0.5">{row.layer}</span>
                <div>
                  <p className={`font-medium ${row.color}`}>{row.provider}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{row.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-3">Attribution & compliance</h2>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex gap-2">
              <span className="text-blue-400 shrink-0">▸</span>
              <span>
                <strong>Apple MapKit JS</strong> — used through the official Apple CDN. All map tiles
                and UI are Apple's. No consumer app scraping or embedding.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-400 shrink-0">▸</span>
              <span>
                <strong>Google Places</strong> — "Powered by Google" shown inside every autocomplete
                dropdown as required by Google's Terms of Service.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-400 shrink-0">▸</span>
              <span>
                <strong>Route data</strong> — sourced from Google Routes API. Polylines rendered as
                overlays on the Apple map.
              </span>
            </li>
          </ul>
        </div>

        {/* Vehicle scoring */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-3">Vehicle-aware emissions scoring</h2>
          <p className="text-gray-400 text-sm mb-4">
            The emissions estimate uses a different base factor per vehicle/powertrain:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-800 text-gray-500">
                  <th className="py-2 pr-4">Vehicle / mode</th>
                  <th className="py-2 pr-4">Base factor</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="text-gray-300 divide-y divide-gray-800">
                {[
                  ["Petrol (gasoline)", "120 g/km", "Average passenger car"],
                  ["Diesel", "130 g/km", "Slightly higher CO₂, higher NOx"],
                  ["Hybrid", "75 g/km", "Combined petrol+electric"],
                  ["Electric", "0 g/km", "Zero direct tailpipe emissions"],
                  ["Motorcycle / scooter", "80 g/km", "2-wheeler petrol"],
                  ["Transit", "68 g/km/pax", "Average bus/rail per passenger"],
                  ["Walk / Bicycle", "0 g/km", "No motorised emissions"],
                ].map(([v, f, n]) => (
                  <tr key={v}>
                    <td className="py-2 pr-4 font-medium">{v}</td>
                    <td className="py-2 pr-4 text-eco-400">{f}</td>
                    <td className="py-2 text-gray-500">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-yellow-500 bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-3">
            These are heuristic estimates for <em>relative route comparison</em>, not absolute emissions
            reporting. Actual values depend on vehicle age, load, driving style, and ambient conditions.
          </p>
        </div>

        {/* Scoring model */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-3">Scoring model</h2>
          <div className="space-y-3">
            {[
              { name: "ETA Score", weight: "40%", desc: "Lower travel time = higher score. Normalised across candidate routes." },
              { name: "Congestion Score", weight: "35%", desc: "(traffic duration − free-flow duration) / free-flow. Peak-hour heuristic when traffic data absent." },
              { name: "Emissions Score", weight: "25%", desc: "distance × vehicle base factor × congestion multiplier × idle penalty. Zero for EVs and non-motorised modes." },
            ].map((s) => (
              <div key={s.name} className="flex gap-4 items-start">
                <span className="text-blue-500 font-bold text-sm w-12 shrink-0">{s.weight}</span>
                <div>
                  <p className="text-white text-sm font-medium">{s.name}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real vs mocked */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-3">What is real vs mocked</h2>
          <ul className="text-sm space-y-2 text-gray-300">
            {[
              ["✓ Google Routes API",       "Real — requires GOOGLE_MAPS_API_KEY in backend/.env"],
              ["✓ Google Places search",    "Real — requires NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in frontend/.env.local"],
              ["✓ Apple MapKit JS map",     "Real — requires NEXT_PUBLIC_APPLE_MAPKIT_TOKEN or backend APPLE_MAPS_* vars"],
              ["✓ Vehicle-aware scoring",   "Real — heuristic engine, not a trained ML model"],
              ["✓ Route polylines",         "Real Google encoded polylines rendered on Apple map"],
              ["~ Mock/demo mode",          "Available in development only; never default in production"],
              ["○ Apple Maps Server API",   "Stub — planned for routing alternative to Google"],
              ["○ ML emissions model",      "Heuristic in v2; scaffold in ml/"],
              ["○ Route history",           "SQLAlchemy scaffolded; no tables created yet"],
            ].map(([feat, desc]) => (
              <li key={feat} className="flex gap-3">
                <span className={`shrink-0 ${feat.startsWith("✓") ? "text-eco-400" : feat.startsWith("~") ? "text-yellow-400" : "text-gray-600"}`}>
                  {feat.slice(0, 1)}
                </span>
                <div>
                  <span className="font-medium">{feat.slice(2)}</span>
                  <span className="text-gray-500 text-xs ml-2">{desc}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Known limitations */}
        <div className="card">
          <h2 className="text-lg font-semibold text-blue-400 mb-3">Known limitations</h2>
          <ul className="text-sm space-y-2 text-gray-400">
            <li>· Electric vehicle scores reflect zero <em>direct</em> tailpipe emissions. Grid electricity CO₂ is excluded.</li>
            <li>· Route alternatives may be fewer for WALK, BICYCLE, and TRANSIT modes.</li>
            <li>· The eco-route label comes from Google — not all regions/modes support it.</li>
            <li>· MapKit JS token must be a valid JWT signed with an Apple Developer EC key (ES256).</li>
            <li>· Navigation mode re-queries Google every 60 s — subject to API quota.</li>
            <li>· Transit routing does not include fare data in v2.</li>
          </ul>
        </div>

      </section>
    </main>
  );
}
