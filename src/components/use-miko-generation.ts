import { useEffect, useEffectEvent } from "react";

export function useMikoGeneration<T extends { generatingSince?: string }>(since: string | undefined, url: string, key: "teaser" | "conversation", done: (value: T) => void, disconnected: (denied?: boolean) => void) {
  const receive = useEffectEvent(done);
  const offline = useEffectEvent(disconnected);
  useEffect(() => {
    if (!since) return;
    const started = Date.parse(since);
    let timer: number;
    const controller = new AbortController();
    let failures = 0;
    async function poll() {
      try {
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
        if ([401, 403, 404].includes(response.status)) return offline(true);
        if (!response.ok) throw Error();
        const value: T = (await response.json())[key];
        if (!value) throw Error();
        if (controller.signal.aborted) return;
        failures = 0;
        if (value.generatingSince !== since) return receive(value);
      } catch {
        if (controller.signal.aborted) return;
        if (++failures === 3) offline();
      }
      timer = window.setTimeout(poll, failures ? 5000 : Date.now() - started < 10000 ? 1000 : 3000);
    }
    timer = window.setTimeout(poll, 800);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [since, url, key]);
}
