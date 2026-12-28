import { useCallback, useEffect, useState } from "react";
import type { Trace } from "../../board/Board";

const FIRST_OPACITY = 0.3;

/** The image under the sheet. Its object URL is freed when the image goes. */
export function useTrace() {
  const [trace, setTrace] = useState<Trace | null>(null);
  const url = trace?.url;
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  const show = useCallback(
    (image: File) => setTrace({ url: URL.createObjectURL(image), opacity: FIRST_OPACITY }),
    [],
  );
  const fade = useCallback((opacity: number) => setTrace((old) => old && { ...old, opacity }), []);
  const clear = useCallback(() => setTrace(null), []);
  return { trace, show, fade, clear };
}

export type TraceControl = ReturnType<typeof useTrace>;
