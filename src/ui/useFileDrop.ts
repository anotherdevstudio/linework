import { useEffect } from "react";

/** Calls back with a file that is dropped anywhere on the window. */
export function useFileDrop(onFile: (file: File) => void) {
  useEffect(() => {
    const onOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file) onFile(file);
    };
    addEventListener("dragover", onOver);
    addEventListener("drop", onDrop);
    return () => {
      removeEventListener("dragover", onOver);
      removeEventListener("drop", onDrop);
    };
  }, [onFile]);
}
