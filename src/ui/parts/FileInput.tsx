import { type Ref, useImperativeHandle, useRef } from "react";

export type FilePicker = { open(): void };

type Props = { ref: Ref<FilePicker>; accept: string; onPick: (file: File) => void };

/** A hidden file input that a button opens. The same file can be picked twice. */
export function FileInput({ ref, accept, onPick }: Props) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({ open: () => input.current?.click() }), []);
  return (
    <input
      ref={input}
      type="file"
      accept={accept}
      hidden
      onChange={(e) => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = "";
        if (file) onPick(file);
      }}
    />
  );
}
