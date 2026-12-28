// Nothing is uploaded: a file leaves only as a download, or through the share sheet of a touch device.
import { strToU8, zipSync } from "fflate";
import { encode, fileName, toJson } from "../format/encode";
import { DEFAULT_BOARD, type Take } from "../format/schema";
import { toSvg } from "./svg";

export const cleanName = (name: string) =>
  name
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}_.-]+/gu, "-")
    .replace(/^[-.]+|[-.]+$/g, "") || "drawing";

let count = 0;

/** The recording itself, with its settings. It opens again as the same drawing. */
export function dataFile(takes: Take[], now = new Date()): File {
  const pen = takes.some((t) => t.strokes.some((s) => s.pen?.simulatePressure === false));
  const device = { pointerType: pen ? "pen" : "mouse", ua: navigator.userAgent };
  const file = encode({ takes, device, board: DEFAULT_BOARD, now });
  return new File([toJson(file)], fileName(now, ++count), { type: "application/json" });
}

export const svgFile = (take: Take, svg: string) =>
  new File([svg], `${cleanName(take.name)}.svg`, { type: "image/svg+xml" });

/** Every drawing as an animated and a still SVG, with the recording. */
export async function zipFile(takes: Take[], now = new Date()): Promise<File> {
  const data = dataFile(takes, now);
  const files: Record<string, Uint8Array> = { [data.name]: strToU8(await data.text()) };
  // Many computers treat "Cup" and "cup" as the same file name.
  const used = new Set<string>();
  for (const take of takes) {
    const base = cleanName(take.name);
    let name = base;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base}-${i}`;
    used.add(name.toLowerCase());
    files[`animated/${name}.svg`] = strToU8(toSvg(take));
    files[`still/${name}.svg`] = strToU8(toSvg(take, { play: "still" }));
  }
  const name = data.name.replace(/\.linework\.json$/, ".zip");
  return new File([new Uint8Array(zipSync(files))], name, { type: "application/zip" });
}

export type Delivery = "Saved" | "Shared" | "Cancelled";

export async function deliver(file: File): Promise<Delivery> {
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return "Shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "Cancelled";
      // Sharing failed, so download it.
    }
  }
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "Saved";
}
