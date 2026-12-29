# RouteMind AI — Enterprise AI Decision Engine Build Plan

## Constants & Data Layer
- [x] `src/services/ai/constants.js` — AI weights, alert thresholds, notification templates, vehicle types, report schemas
- [x] `src/constants/optimization.js` — add expanded delivery priorities (express/scheduled/emergency) [non-destructive additions]
- [x] `src/services/mockData.js` — add mockVehicles, mockPerformanceData, mockFleetState (live-state seed)

## Core AI Services (`src/services/ai/`)
- [x] `driverPerformance.js` — Driver Performance Engine (on-time/late, avg time, distance, fuel, attendance, rating → score)
- [x] `workforceAnalytics.js` — most efficient/fastest, most deliveries, idle/busy, daily/week/monthly productivity
- [x] `predictiveAlerts.js` — likely-late, traffic, inactivity, idle, deviation, GPS loss, long-stop → corrective actions
- [x] `notificationEngine.js` — role-targeted automatic notification templates
- [x] `taskScheduler.js` — fair workload-balancing delivery assignment
- [x] `vehicleManager.js` — vehicle records + AI vehicle recommendation
- [x] `reportGenerator.js` — report builders + CSV/JSON/PDF/Excel export helpers
- [x] `insights.js` — AI recommendations, route efficiency, fuel/time savings, utilization, optimization score
- [x] `decisionEngine.js` — orchestrator consuming live-state → action snapshot
- [x] `index.js` — facade re-exporting all AI services

## Integration
- [x] `src/services/index.js` — register `aiService` + expose new data accessors
- [x] `src/hooks/useAIEngine.js` — new React hook wrapping the decision engine
- [x] `src/hooks/index.js` — export the new hook
- [x] `src/hooks/query.js` — add `useVehicles`, `usePerformanceData`, `useFleetState` query hooks

## Verification
- [x] Build (`npm run build`) passes — `dist/` generated successfully

