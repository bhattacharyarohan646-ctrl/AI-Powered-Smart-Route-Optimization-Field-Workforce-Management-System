import { useState, useEffect, useRef, useCallback } from 'react';
import {
  startBroadcasting,
  bufferOfflinePosition,
  syncOfflineBuffer,
  subscribeTrackedDriver,
} from '../services/tracking/service';
import useOnline from './useOnline';

/**
 * Broadcast the driver's live position continuously, with offline buffering
 * and automatic sync on reconnect.
 *
 * @param {object} config
 * @param {string} config.driverId
 * @param {{lat:number,lng:number}} [config.target] - target stop for mock movement
 * @param {object} [config.meta]
 * @param {boolean} [config.autoStart]
 * @param {number} [config.interval]
 * @returns {{ isBroadcasting, position, start, stop, isOnline }}
 */
export function useBroadcastLocation({
  driverId,
  target,
  meta,
  autoStart = false,
  interval,
} = {}) {
  const isOnline = useOnline();
  const [isBroadcasting, setIsBroadcasting] = useState(autoStart);
  const [position, setPosition] = useState(null);
  const stopRef = useRef(null);
  const lastBufferedRef = useRef(null);
  const startedRef = useRef(false);

  const start = useCallback(() => {
    if (!driverId || startedRef.current) return;
    startedRef.current = true;
    setIsBroadcasting(true);
    stopRef.current?.();

    stopRef.current = startBroadcasting({
      driverId,
      target,
      meta,
      interval,
      onPosition: (fix) => {
        // If offline, buffer for later sync instead of relying on live path.
        if (!navigator?.onLine) {
          lastBufferedRef.current = fix;
          bufferOfflinePosition(driverId, fix);
          return;
        }
        setPosition(fix);
      },
    });
  }, [driverId, target, meta, interval]);

  const stop = useCallback(() => {
    startedRef.current = false;
    setIsBroadcasting(false);
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  // Auto-sync buffered offline positions when connectivity returns.
  useEffect(() => {
    if (isOnline) {
      syncOfflineBuffer().then(() => {
        if (lastBufferedRef.current) {
          setPosition(lastBufferedRef.current);
          lastBufferedRef.current = null;
        }
      });
    }
  }, [isOnline]);

  // Auto-start if requested.
  useEffect(() => {
    if (autoStart) start();
    return () => {
      stopRef.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, start]);

  // Keep receiving live updates even if we didn't start broadcasting.
  useEffect(() => {
    if (!driverId || isBroadcasting) return;
    const unsub = subscribeTrackedDriver(driverId, setPosition);
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [driverId, isBroadcasting]);

  return { isBroadcasting, position, start, stop, isOnline };
}

export default useBroadcastLocation;
