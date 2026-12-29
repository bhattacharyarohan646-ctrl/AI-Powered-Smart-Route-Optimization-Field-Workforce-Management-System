# RouteMind AI — Live GPS Tracking + Google Maps + Real-Time Sync Build Plan

## Foundation
- [x] `src/constants/gps.js` — GPS/map/geofence/traffic constants
- [x] `.env.example` — document VITE_GOOGLE_MAPS_API_KEY + Firebase env vars

## Google Maps Integration
- [x] `src/services/maps/loader.js` — Maps JS API script loader (env-key protected)
- [x] `src/services/maps/geocoding.js` — geocode/reverse-geocode helpers
- [x] `src/services/maps/directions.js` — DirectionsService + polyline decode

## Location Services
- [x] `src/services/location/locationService.js` — browser geolocation + mock simulator
- [x] `src/services/location/geoHelpers.js` — movement projection, speed/heading helpers

## GPS Tracking & Firebase Sync
- [x] `src/services/tracking/firebaseTracking.js` — real Firestore writes + onSnapshot listeners
- [x] `src/services/tracking/service.js` — tracking facade (mock+live, offline buffer, validation)
- [x] `src/services/tracking/geofence.js` — enter/exit detection
- [x] `src/services/tracking/deviation.js` — distance-off-route detection
- [x] `src/services/tracking/traffic.js` — traffic-aware ETA + reroute suggestion

## Reusable Hooks
- [x] `src/hooks/useLivePosition.js` — subscribe to own live position
- [x] `src/hooks/useBroadcastLocation.js` — broadcast position to Firestore/live
- [x] `src/hooks/useDriverLocations.js` — subscribe to all driver positions
- [x] `src/hooks/useLiveRoute.js` — subscribe to delivery route updates
- [x] `src/hooks/index.js` — export new hooks

## Reusable Map Components
- [x] `src/components/maps/GoogleMap.jsx` — base map (controls, traffic, satellite, dark/light)
- [x] `src/components/maps/MapControls.jsx` — zoom/fullscreen/current location buttons
- [x] `src/components/maps/DriverMarker.jsx` — driver marker w/ heading + status
- [x] `src/components/maps/Marker.jsx` — generic marker (warehouse/customer/stop)
- [x] `src/components/maps/RoutePolyline.jsx` — optimized/completed/remaining route lines
- [x] `src/components/maps/MockMapOverlay.jsx` — HTML mock overlay
- [x] `src/components/maps/LiveMap.jsx` — smart Google/mock map switch

## Page Integration (preserve existing design)
- [x] `src/pages/admin/Dashboard.jsx` — live fleet map card (LiveMap + useDriverLocations + warehouse)
- [x] `src/pages/admin/Drivers.jsx` — driver live location map
- [x] `src/pages/driver/LiveGPS.jsx` — live map + GPS broadcasting + status + geofence zones
- [x] `src/pages/driver/Navigation.jsx` — live map + remaining route + nav + deviation detection
- [x] `src/pages/customer/Dashboard.jsx` — live driver map + live ETA
- [x] `src/pages/customer/ETA.jsx` — live map + ETA/remaining updates

## Build Fixes
- [x] `src/services/tracking/firebaseTracking.js` — fixed import path `../../firebase/config`
- [x] `src/hooks/useBroadcastLocation.js` — fixed default `useOnline` import
- [x] `src/hooks/useLivePosition.js` — added `enabled` option + dependency

## Documentation
- [ ] `README.md` — architecture, Google Maps integration, Firebase sync flow
