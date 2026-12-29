import { LocateFixed, Maximize, TrafficCone, Navigation2 } from 'lucide-react';

/**
 * Floating map control buttons (zoom handled natively by Google Map gesture,
 * but we expose current-location, fullscreen, and traffic toggles).
 */
export default function MapControls({ onLocate, onFullscreen, onTraffic, hasTraffic = true }) {
  const btn =
    'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-slate-600 shadow-soft backdrop-blur transition-colors hover:bg-white hover:text-primary dark:border-white/10 dark:bg-dark-card/90 dark:text-slate-300 dark:hover:text-white';

  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
      {hasTraffic && (
        <button type="button" className={btn} title="Toggle traffic layer" onClick={onTraffic}>
          <TrafficCone size={16} />
        </button>
      )}
      <button type="button" className={btn} title="Go to my location" onClick={onLocate}>
        <LocateFixed size={16} />
      </button>
      <button type="button" className={btn} title="Fullscreen" onClick={onFullscreen}>
        <Maximize size={16} />
      </button>
    </div>
  );
}

export function CompassBadge({ heading = 0 }) {
  return (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-primary shadow-soft backdrop-blur dark:border-white/10 dark:bg-dark-card/90"
      title="Heading"
    >
      <Navigation2
        size={16}
        style={{ transform: `rotate(${heading}deg)`, transition: 'transform 0.3s' }}
      />
    </div>
  );
}
