import { useCallback, useEffect, useState } from 'react';
import { getHealth } from '../services/healthService.js';

// status: checking | ok | degraded | offline
export default function useHealth() {
  const [status, setStatus] = useState('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getHealth({ signal: controller.signal }).then(
      (health) => setStatus(health.status),
      () => {
        if (!controller.signal.aborted) setStatus('offline');
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const recheck = useCallback(() => {
    setStatus('checking');
    setAttempt((count) => count + 1);
  }, []);

  return { status, recheck };
}
