import { useEffect, useRef } from 'react';

/**
 * Enterprise Driver Marker for Google Maps.
 * Includes heading rotation, pulsing live radar halo, and interactive InfoWindow.
 */
export default function DriverMarker({
  map,
  maps,
  position,
  heading = 0,
  status = 'online',
  name = 'Driver',
  speed = 0,
  currentTask,
  onClick,
}) {
  const markerRef = useRef(null);
  const infoWindowRef = useRef(null);

  useEffect(() => {
    if (!map || !maps || !position?.lat || !position?.lng) return;

    const colors = {
      online: '#22C55E',
      busy: '#2563EB',
      available: '#10B981',
      offline: '#94A3B8',
      emergency: '#EF4444',
      on_trip: '#3B82F6',
    };
    const bg = colors[status] || colors.online;

    // Custom HTML Marker container
    const el = document.createElement('div');
    el.style.cssText = `
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    `;

    el.innerHTML = `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;">
        <span style="position:absolute;width:38px;height:38px;border-radius:50%;background:${bg}33;animation:driver-radar 1.6s ease-out infinite;"></span>
        <div style="position:relative;width:24px;height:24px;border-radius:50%;background:${bg};border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;transform:rotate(${heading}deg);transition:transform 0.3s ease;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="3 11 22 2 13 21 11 13 3 11"/>
          </svg>
        </div>
      </div>
      <div style="margin-top:2px;background:#0F172A;color:#FFFFFF;font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,0.25);white-space:nowrap;border:1px solid rgba(255,255,255,0.15);">
        ${name}
      </div>
    `;

    let marker;
    try {
      if (maps.marker?.AdvancedMarkerElement) {
        marker = new maps.marker.AdvancedMarkerElement({
          map,
          position: { lat: position.lat, lng: position.lng },
          content: el,
          title: name,
        });
      } else {
        marker = new maps.Marker({
          map,
          position: { lat: position.lat, lng: position.lng },
          title: name,
        });
      }
    } catch {
      marker = new maps.Marker({
        map,
        position: { lat: position.lat, lng: position.lng },
        title: name,
      });
    }

    // InfoWindow setup
    const infoContent = `
      <div style="font-family:Inter,sans-serif;padding:6px 4px;min-width:160px;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
          <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${bg};"></span>
          <strong style="font-size:13px;color:#0f172a;">${name}</strong>
        </div>
        <div style="font-size:11px;color:#64748b;line-height:1.5;">
          <div>Status: <span style="font-weight:600;color:#0f172a;text-transform:capitalize;">${status}</span></div>
          ${speed > 0 ? `<div>Speed: <span style="font-weight:600;color:#0f172a;">${speed.toFixed(1)} km/h</span></div>` : ''}
          ${currentTask ? `<div>Task: <span style="font-weight:600;color:#2563eb;">${currentTask}</span></div>` : ''}
        </div>
      </div>
    `;

    const infoWindow = new maps.InfoWindow({ content: infoContent });
    infoWindowRef.current = infoWindow;

    const handleMarkerClick = () => {
      infoWindow.open({ anchor: marker, map });
      onClick?.();
    };

    if (marker.addListener) {
      marker.addListener('click', handleMarkerClick);
    } else {
      el.addEventListener('click', handleMarkerClick);
    }

    markerRef.current = marker;

    return () => {
      infoWindow?.close?.();
      marker?.setMap?.(null);
    };
  }, [map, maps, position?.lat, position?.lng, heading, status, name, speed, currentTask, onClick]);

  return null;
}
