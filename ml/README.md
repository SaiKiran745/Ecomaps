# EcoTraffic ML

## v1 Status
v1 uses a **heuristic scoring engine** in `backend/app/scoring/`. No training required.

## Future: Trained Model

To replace heuristics with a learned model, you'll need:

### Training data schema
```json
{
  "route_id": "...",
  "distance_km": 13.2,
  "duration_min": 24,
  "free_flow_min": 18,
  "congestion_ratio": 0.33,
  "time_of_day": 8,
  "day_of_week": 1,
  "measured_emissions_g": 1850,   // from on-board diagnostics (OBD) or fleet GPS
  "speed_profile": [45, 20, 0, 5, 30, ...]  // km/h per 30-second bucket
}
```

### Steps
1. Collect route data with paired OBD/PEMS measurements
2. Train a regression model: `f(distance, congestion, speed_profile) → emissions_g`
3. Replace `estimate_emissions_g()` in `backend/app/scoring/emissions.py` with model inference
4. Export model as `.joblib` and load at startup

### Run heuristic prototype
```bash
python ml/scripts/scoring_heuristic.py
```
