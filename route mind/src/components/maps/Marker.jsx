import { useEffect, useRef } from 'react';

/**
 * Enterprise Google Maps Marker for Deliveries, Customers, Stops & Warehouses.
 */
export default function Marker({
  map,
  maps,
  position,
  type = 'customer',
  label = '',
  color,
  number,
  address,
  eta,
  onClick,
}) {
  const markerRef = useRef(null);
  const infoWindowRef = useRef(null);

  useEffect(() => {
    if (!map || !maps || !position?.lat || !position?.lng) return;

    const styles = {
      warehouse: { bg: '#4F46E5', icon: '🏭', text: 'Warehouse / Hub' },
      customer: { bg: '#F59E0B', icon: '📍', text: 'Customer Destination' },
      stop: { bg: '#2563EB', icon: '📦', text: 'Delivery Stop' },
      origin: { bg: '#10B981', icon: '🚀', text: 'Origin' },
    };

    const config = styles[type] || styles.customer;
    const bg = color || config.bg;

    const el = document.createElement('div');
    el.style.cssText = `
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    `;

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 6px;border-radius:9999px;background:${bg};color:#fff;font:bold 11px/1 Inter,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,0.3);border:2.5px solid #fff;">
        ${number != null ? number : config.icon}
      </div>
      ${label ? `<div style="margin-top:2px;background:#ffffff;color:#0f172a;font-size:10px;font-weight:700;padding:1px 6px;border-radius:5px;box-shadow:0 1px 4px rgba(0,0,0,0.2);border:1px solid #e2e8f0;white-space:nowrap;">${label}</div>` : ''}
    `;

    let marker;
    try {
      if (maps.marker?.AdvancedMarkerElement) {
        marker = new maps.marker.AdvancedMarkerElement({
          map,
          position: { lat: position.lat, lng: position.lng },
          content: el,
          title: label || config.text,
        });
      } else {
        marker = new maps.Marker({
          map,
          position: { lat: position.lat, lng: position.lng },
          title: label || config.text,
        });
      }
    } catch {
      marker = new maps.Marker({
        map,
        position: { lat: position.lat, lng: position.lng },
        title: label || config.text,
      });
    }

    const infoContent = `
      <div style="font-family:Inter,sans-serif;padding:6px 4px;min-width:170px;">
        <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:3px;">
          ${label || config.text}
        </div>
        ${address ? `<div style="font-size:11px;color:#64748b;margin-bottom:4px;">${address}</div>` : ''}
        ${eta ? `<div style="font-size:11px;font-weight:600;color:#2563eb;">ETA: ${eta}</div>` : ''}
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
  }, [map, maps, position?.lat, position?.lng, type, label, color, number, address, eta, onClick]);

  return null;
}
