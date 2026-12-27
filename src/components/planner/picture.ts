// Draws a piece of the page as a picture, on this device: the element goes into an SVG with the page's own styles,
// fonts and photos inside it, and the browser draws that. Nothing is fetched but our own files.

const cache = new Map<string, Promise<string>>();

const dataUrl = (blob: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});

const inline = (url: string) => {
  let p = cache.get(url);
  if (!p) cache.set(url, (p = fetch(url).then((r) => r.blob()).then(dataUrl)));
  return p;
};

/** Every stylesheet on the page, with the files they name put inside. Fonts that aren't in use are left out. */
let styles: { fonts: number; css: Promise<string> } | undefined;
async function getStyles(): Promise<string> {
  await document.fonts.ready;
  const loaded = [...document.fonts].filter((f) => f.status === "loaded");
  // A later page can bring in a face the earlier ones didn't use.
  if (styles?.fonts !== loaded.length) styles = { fonts: loaded.length, css: readStyles(loaded) };
  return styles.css;
}
async function readStyles(loaded: FontFace[]): Promise<string> {
  const used = new Set(loaded.map((f) => [f.family.replace(/["']/g, ""), f.weight, f.style, f.unicodeRange.replace(/\s/g, "").toUpperCase()].join("|")));
  let css = "";
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      let text = rule.cssText;
      if (rule instanceof CSSFontFaceRule) {
        const s = rule.style;
        const get = (k: string) => s.getPropertyValue(k);
        const key = [get("font-family").replace(/["']/g, ""), get("font-weight") || "normal", get("font-style") || "normal", (get("unicode-range") || "U+0-10FFFF").replace(/\s/g, "").toUpperCase()].join("|");
        if (!used.has(key)) continue;
      }
      const base = sheet.href ?? document.baseURI;
      for (const [whole, , url] of [...text.matchAll(/url\((["']?)([^"')]+)\1\)/g)]) {
        if (/^(data:|#)/.test(url)) continue;
        text = text.replace(whole, `url("${await inline(new URL(url, base).href)}")`);
      }
      css += text + "\n";
    }
  }
  return css;
}

/** A photo no bigger than it's shown, so a page of twenty stays light. */
async function shrunk(img: HTMLImageElement, scale: number): Promise<string> {
  await img.decode().catch(() => {});
  const { naturalWidth: w, naturalHeight: h } = img;
  if (!w || img.src.startsWith("data:")) return img.src;
  if (/\.(png|svg|webp)(\?|$)/.test(img.src)) return inline(img.src);
  const k = Math.min(1, (Math.max(img.offsetWidth / w, img.offsetHeight / h) || 1) * scale * 1.5);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const out = c.toDataURL("image/jpeg", 0.88);
  c.width = 0;
  return out;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const asSvg = (w: number, h: number, inside: string) =>
  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="${w}" height="${h}">${inside}</foreignObject></svg>`);

/** Safari loses or misplaces box shadows when it draws this way, though it draws a drop shadow well. So it's tried on a small one first. */
let shadows: Promise<boolean> | undefined;
const boxShadowsWork = () => (shadows ??= (async () => {
  const img = new Image();
  img.src = asSvg(40, 40, `<div xmlns="http://www.w3.org/1999/xhtml" style="width:40px;height:40px;overflow:hidden"><div style="width:10px;height:10px;margin:15px;box-shadow:0 9px 0 #000"></div></div>`);
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 40;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0);
  return x.getImageData(20, 29, 1, 1).data[3] > 0;
})().catch(() => true));

/** An element's box shadows as drop shadows. Each falls from the ones before it as well, so it goes only the rest of the way. */
function asDrops(boxShadow: string): string {
  let [x, y] = [0, 0];
  const all = boxShadow.split(/,(?![^(]*\))/).filter((one) => !/\binset\b/.test(one)).map((one) => ({ one, px: [...one.matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1])) }));
  const lastHard = all.findLastIndex(({ px }) => !px[2]);
  return all.flatMap(({ one, px }, i) => {
    const colour = one.replace(/-?[\d.]+px/g, "").trim();
    const [dx, dy, blur = 0, spread = 0] = px;
    // Safari rounds a step of less than a pixel away, so the edges of the pages are drawn in fewer, bigger ones.
    if (!blur && i !== lastHard && Math.hypot(dx - x, dy - y) < 1.4) return [];
    const drop = `drop-shadow(${dx - x}px ${dy - y}px ${Math.max(0, blur + Math.min(0, spread))}px ${colour})`;
    if (!blur) [x, y] = [dx, dy];
    return dx || dy || blur ? [drop] : [];
  }).join(" ");
}

/** `el` as a canvas, `scale` times its size on the page. */
export async function draw(el: HTMLElement, scale: number): Promise<HTMLCanvasElement> {
  const css = await getStyles();
  const [w, h] = [el.offsetWidth, el.offsetHeight];
  const [W, H] = [Math.round(w * scale), Math.round(h * scale)];
  const copy = el.cloneNode(true) as HTMLElement;
  const from = [...el.querySelectorAll("img")];
  await Promise.all([...copy.querySelectorAll("img")].map(async (img, i) => { const src = await shrunk(from[i], scale); img.removeAttribute("srcset"); img.setAttribute("src", src); }));
  copy.style.margin = "0";
  if (!(await boxShadowsWork())) {
    const [was, now] = [[el, ...el.querySelectorAll<HTMLElement>("*")], [copy, ...copy.querySelectorAll<HTMLElement>("*")]];
    was.forEach((one, i) => {
      const { boxShadow, backgroundColor, backgroundImage, filter } = getComputedStyle(one);
      if (boxShadow === "none" || filter !== "none" || (backgroundImage === "none" && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(backgroundColor) && one.tagName !== "IMG")) return;
      const drops = asDrops(boxShadow);
      if (drops) { now[i].style.filter = drops; if (!boxShadow.includes("inset")) now[i].style.boxShadow = "none"; }
    });
  }

  const home = document.createElement("div");
  home.className = `${document.documentElement.className} pl pl-unseen`;
  const body = getComputedStyle(el);
  const fonts = ["--font-newsreader", "--font-poppins"].map((k) => `${k}:${body.getPropertyValue(k)}`).join(";");
  home.style.cssText = `zoom:${scale};width:${w}px;height:${h}px;min-height:0;margin:0;overflow:hidden;background:none;font-size:16px;line-height:${body.lineHeight};position:static;${fonts}`;
  const style = document.createElement("style");
  style.textContent = css;
  home.append(style, copy);
  const xml = new XMLSerializer().serializeToString(home);
  // It's enlarged by the page's own zoom. Safari ignores a scaled SVG, and lets shadows slip when the canvas does it.

  const img = new Image();
  img.src = asSvg(W, H, xml);
  await img.decode();
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  // Safari says a picture is ready before the fonts and photos inside it are, so it's drawn until it stops changing.
  let last = "";
  for (let i = 0; i < 8; i++) {
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    const now = c.toDataURL("image/jpeg", 0.3);
    if (now === last) break;
    last = now;
    await wait(i ? 120 : 40);
  }
  return c;
}

export const toBlob = (c: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("no picture"))), type, quality));
