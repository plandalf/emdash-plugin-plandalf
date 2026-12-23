export const id = "plandalf";
export const defaultHost = "admin.plandalf.dev";
export const modes = { live: "Live", test: "Test" };
export const opens = {
  modal: "Centred box",
  slideout: "Panel from the side",
  bottom: "Sheet from the bottom",
  fullscreen: "Full screen",
};
export const sizes = {
  standard: "Standard",
  compact: "Compact",
  wide: "Wide",
  fullscreen: "Full screen",
};
export const aligns = { left: "Left", center: "Centre", right: "Right" };
export const shows = {
  inline: "In the page",
  bar: "Floating bar",
  banner: "Strip at the top of the page",
};
export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export function source(v: unknown = defaultHost) {
  const host = clean(v).toLowerCase();
  return host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+plandalf\.dev$/.test(host)
    ? "https://" + host + "/js/plandalf-sdk.js"
    : "";
}
export function slug(v: unknown, link = false) {
  let s = clean(v);
  if (link && /^https?:\/\/[^/]/i.test(s)) {
    if (/[\s\\]/.test(s)) return "";
    try {
      s = new URL(s).pathname.replace(/\/+$/, "").split("/").pop() ?? "";
    } catch {
      return "";
    }
  }
  return /^[\w-]+$/.test(s) ? s : "";
}
function choice(v: unknown, choices: Record<string, string>) {
  return typeof v === "string" && Object.hasOwn(choices, v)
    ? v
    : Object.keys(choices)[0];
}
type Data = Record<string, unknown>;
export function element(n: Data, settings: Data) {
  const src = source(settings.host);
  if (!src || settings.disabled === true) return null;
  const timer = slug(n.timer);
  if (n._type === "plandalfTimer")
    return timer
      ? { kind: "timer" as const, src, timer, frame: choice(n.frame, shows) }
      : null;
  const link = slug(n.link, true);
  if (!link) return null;
  const mode =
    n.mode === "test" || n.mode === "live"
      ? n.mode
      : choice(settings.mode, modes);
  if (n._type === "plandalfCheckout")
    return { kind: "checkout" as const, src, link, mode };
  if (n._type !== "plandalfBuy") return null;
  return {
    kind: "buy" as const,
    src,
    link,
    mode,
    timer: timer || undefined,
    frame: choice(n.frame, opens),
    size: choice(n.size, sizes),
    align: choice(n.align, aligns),
    label: clean(n.label) || "Buy now",
    css: clean(n.class) || "button",
  };
}
export function validationError(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return;
  const n = value as Data;
  if (
    (n._type === "plandalfBuy" || n._type === "plandalfCheckout") &&
    !slug(n.link, true)
  )
    return "Enter a Checkout link or slug.";
  if (
    (n._type === "plandalfTimer" ||
      (n._type === "plandalfBuy" && clean(n.timer))) &&
    !slug(n.timer)
  )
    return "Enter a valid Timer slug.";
  for (const child of Object.values(n)) {
    const error = validationError(child);
    if (error) return error;
  }
}
