/**
 * Firestore realtime hooks. Every hook degrades gracefully to an empty state
 * when Firebase is not configured (mock/dev mode) instead of crashing.
 */
import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../firebase/config';
import * as fleet from '../services/fleetService';
import * as delivery from '../services/deliveryService';
import * as chat from '../services/chatService';
import * as emergencySvc from '../services/emergencyService';

const OFFLINE = Object.freeze({ data: [], loading: false, error: null });

export function useRealtime(subscribe, deps = [], enabled = true) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(enabled && isFirebaseConfigured);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled || !isFirebaseConfigured) {
      setData([]);
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    let unsub;

    try {
      const res = subscribe(
        (items) => {
          if (!active) return;
          setData(items || []);
          setError(null);
          setLoading(false);
        },
        (err) => {
          if (!active) return;
          setError(err);
          setLoading(false);
        }
      );

      if (typeof res === 'function') {
        unsub = res;
      } else if (res && typeof res.then === 'function') {
        res.then(
          (items) => {
            if (!active) return;
            if (items !== undefined) setData(items || []);
            setError(null);
            setLoading(false);
          },
          (err) => {
            if (!active) return;
            setError(err);
            setLoading(false);
          }
        );
      }
    } catch (err) {
      if (active) {
        setError(err);
        setLoading(false);
      }
    }

    return () => {
      active = false;
      if (typeof unsub === 'function') {
        unsub();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return { data, loading, error };
}

export const useVehiclesLive = () =>
  useRealtime(
    (onData, onError) =>
      fleet.subscribeVehicles
        ? fleet.subscribeVehicles(onData, onError)
        : fleet.listVehicles().then(onData).catch(onError),
    ['vehicles']
  );

export const useTasksLive = (driverId = null) =>
  useRealtime(
    (onData, onError) =>
      fleet.subscribeTasks
        ? fleet.subscribeTasks(driverId, onData, onError)
        : fleet.listTasks(driverId).then(onData).catch(onError),
    ['tasks', driverId]
  );

export const useDeliveriesLive = (constraints = []) => {
  const signature = JSON.stringify(constraints);
  return useRealtime(
    (onData, onError) =>
      delivery.subscribeDeliveries
        ? delivery.subscribeDeliveries(constraints, onData, onError)
        : delivery.listDeliveries(constraints).then(onData).catch(onError),
    ['deliveries', signature]
  );
};

export const useDeliveryLive = (id) =>
  useRealtime(
    (onData, onError) =>
      delivery.subscribeDelivery
        ? delivery.subscribeDelivery(id, onData, onError)
        : delivery.getDelivery(id).then(onData).catch(onError),
    ['delivery', id],
    !!id
  );

export const useEmergenciesLive = () => useRealtime(emergencySvc.subscribeEmergencies, ['emergencies']);
export const useMyEmergenciesLive = (uid) =>
  useRealtime((onData, onError) => emergencySvc.subscribeMyEmergencies(uid, onData, onError), ['my-emergencies', uid], !!uid);

export const useConversationsLive = (uid) =>
  useRealtime((onData, onError) => chat.subscribeConversations(uid, onData, onError), ['conversations', uid], !!uid);

export const useMessagesLive = (conversationId) =>
  useRealtime(
    (onData, onError) => chat.subscribeMessages(conversationId, onData, onError),
    ['messages', conversationId],
    !!conversationId
  );

export default {
  useRealtime, useVehiclesLive, useTasksLive, useDeliveriesLive, useDeliveryLive,
  useEmergenciesLive, useMyEmergenciesLive, useConversationsLive, useMessagesLive,
};
