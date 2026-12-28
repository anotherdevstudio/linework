import { useEffect, useState } from "react";

async function gzipSize(text: string): Promise<number> {
  const zipped = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return (await new Response(zipped).blob()).size;
}

/** Bytes that the text takes when a server sends it with gzip. Null until it is known. */
export function useGzipSize(text: string): number | null {
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    let current = true;
    setSize(null);
    gzipSize(text).then(
      (bytes) => current && setSize(bytes),
      () => {}, // Without CompressionStream there is no number to show.
    );
    return () => {
      current = false;
    };
  }, [text]);
  return size;
}
