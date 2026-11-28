// Sign-in from Ulisses Hub (the owner's launcher). The hub signs a 60-second EdDSA token
// for this app (aud "studioservice"); its public key is published at
// https://hub.uriyaganor.com/sso/public-key. WebCrypto, so it runs on Cloudflare Workers.
const HUB_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAyrinmjvpRYZztcNPS+64vOFMevvsaovXx6wYzkO18zA=
-----END PUBLIC KEY-----`;
const AUD = "studioservice";

// The only account the hub may sign in as.
export const HUB_OWNER_EMAIL = "info@uriyaganor.com";

function fromB64u(s: string) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

export async function verifyHubToken(token: string | null): Promise<boolean> {
  const parts = (token ?? "").split(".");
  if (parts.length !== 3) return false;
  const [head, body, sig] = parts;
  try {
    if (JSON.parse(new TextDecoder().decode(fromB64u(head))).alg !== "EdDSA") return false;
    const der = fromB64u(
      HUB_PUBLIC_KEY.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "").replace(/\+/g, "-").replace(/\//g, "_")
    );
    const key = await crypto.subtle.importKey("spki", der, { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify(
      { name: "Ed25519" },
      key,
      fromB64u(sig),
      new TextEncoder().encode(`${head}.${body}`)
    );
    if (!ok) return false;
    const p = JSON.parse(new TextDecoder().decode(fromB64u(body)));
    const now = Math.floor(Date.now() / 1000);
    return p.iss === "ulisses-hub" && p.aud === AUD && p.exp >= now && p.iat <= now + 30;
  } catch {
    return false;
  }
}
