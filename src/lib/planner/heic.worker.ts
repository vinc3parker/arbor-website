import libheif from "libheif-js/libheif-wasm/libheif-bundle.mjs";

// Opens an iPhone's HEIC photo in browsers that can't. It runs here, away from
// the page, so the book doesn't stall, and the photo never leaves the device.
// libheif is LGPL-3.0, used unchanged: its licence is at /licenses/libheif.txt.

interface HeifImage {
  get_width(): number;
  get_height(): number;
  is_primary?(): boolean;
  display(into: ImageData, done: (filled: ImageData | null) => void): void;
  free?(): void;
}

const lib = libheif() as { HeifDecoder: new () => { decode(file: Uint8Array): HeifImage[] } };
const page = self as unknown as { onmessage: (e: MessageEvent<ArrayBuffer>) => void; postMessage(m: ImageBitmap | null, move?: Transferable[]): void };

page.onmessage = async (e) => {
  try {
    const all = new lib.HeifDecoder().decode(new Uint8Array(e.data));
    // A burst or a live photo holds more than one: the one they'd see in their photos.
    const image = all.find((x) => x.is_primary?.()) ?? all[0];
    const data = new ImageData(image.get_width(), image.get_height());
    await new Promise<void>((ok, no) => image.display(data, (filled) => (filled ? ok() : no(new Error("not opened")))));
    const bmp = await createImageBitmap(data);
    page.postMessage(bmp, [bmp]);
  } catch {
    page.postMessage(null);
  }
};
