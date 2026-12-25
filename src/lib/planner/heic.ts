/** Whether a file is a HEIC photo, from its first bytes: its name and type can be missing or wrong. */
export function isHeic(first: Uint8Array): boolean {
  const s = String.fromCharCode(...first.slice(4, 12));
  return s.startsWith("ftyp") && ["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"].includes(s.slice(4));
}

/** Open a HEIC photo with a converter that's only fetched when there's one to open (about 0.7 MB). */
export async function openHeic(file: File): Promise<ImageBitmap> {
  const bytes = await file.arrayBuffer();
  if (!isHeic(new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength)))) throw new Error("not a HEIC photo");
  const worker = new Worker(new URL("./heic.worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<ImageBitmap>((ok, no) => {
      worker.onmessage = (e: MessageEvent<ImageBitmap | null>) => (e.data ? ok(e.data) : no(new Error("not opened")));
      worker.onerror = () => no(new Error("the converter didn't load"));
      worker.postMessage(bytes, [bytes]);
    });
  } finally {
    worker.terminate();
  }
}
