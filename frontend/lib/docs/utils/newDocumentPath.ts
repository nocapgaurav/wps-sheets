const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

const SLUG_LENGTH = 16;

function randomBase62Slug(length: number = SLUG_LENGTH): string {
  // Browser-only path (Web Crypto). Falls back to Math.random server-side,
  // but callers should only invoke this from event handlers / effects.
  const buf = new Uint8Array(length);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[buf[i] % ALPHABET.length];
  }
  return out;
}

export interface NewDocumentPathOptions {
  from?: string;
  p?: string;
}

/**
 * Builds the route used by the `+` (New document) button — e.g.
 *   /docs/cbCaecQLxHKNSX6u?from=Latest&p=
 *
 * Only call from a client-side event handler — uses crypto.getRandomValues
 * and would cause a hydration mismatch if used during render.
 */
export function createNewDocumentPath(options: NewDocumentPathOptions = {}): string {
  const { from = "Latest", p = "" } = options;
  const slug = randomBase62Slug();
  const params = new URLSearchParams();
  params.set("from", from);
  params.set("p", p);
  return `/docs/${slug}?${params.toString()}`;
}
