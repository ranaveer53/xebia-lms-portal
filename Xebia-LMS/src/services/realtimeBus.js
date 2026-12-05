const subscribers =
  globalThis.__xebiaRealtimeSubscribers || (globalThis.__xebiaRealtimeSubscribers = new Set());

export function subscribeRealtime(listener) {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

export function publishRealtimeEvent(type, payload = {}) {
  const event = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };

  for (const listener of Array.from(subscribers)) {
    try {
      listener(event);
    } catch (_) {
      subscribers.delete(listener);
    }
  }

  return event;
}
