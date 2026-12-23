import { useCallback, useEffect, useState } from 'react';

const NO_PARAMS = {};

// Loads data when the component mounts and whenever params change.
// `load` must be defined outside the component: (params, { signal }) => Promise.
// The previous data stays available while new data loads.
export default function useQuery(load, params = NO_PARAMS) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({});
  const paramsKey = JSON.stringify(params);
  const requestKey = `${attempt}:${paramsKey}`;

  useEffect(() => {
    const controller = new AbortController();
    const finish = (outcome) => {
      if (!controller.signal.aborted) setResult({ requestKey, ...outcome });
    };
    load(JSON.parse(paramsKey), { signal: controller.signal }).then(
      (data) => finish({ data }),
      (error) => finish({ error }),
    );
    return () => controller.abort();
  }, [load, paramsKey, requestKey]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const loading = result.requestKey !== requestKey;
  return { data: result.data, error: loading ? undefined : result.error, loading, reload };
}
