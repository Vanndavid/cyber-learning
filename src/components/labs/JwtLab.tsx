"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, Send, Wand2 } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

const SECRET = "keyboardcat";
const FLAG = "FLAG{n3ver_trust_th3_alg_h3ader}";
const WORDLIST = [
  "secret", "password", "123456", "changeme", "jwt", "jwtsecret", "jwt_secret", "supersecret", "admin", "letmein",
  "qwerty", "s3cr3t", "secretkey", "mysecret", "token", "default", "test", "dev", "development", "production",
  "hunter2", "trustno1", "iloveyou", "football", "monkey", "dragon", "master", "shadow", "sunshine", "princess",
  "welcome", "passw0rd", "abc123", "your-256-bit-secret", "secret123", "node", "express", "keyboardcat", "hello", "key",
];

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlStr = (s: string) => b64url(enc.encode(s));
const fromB64url = (s: string) => {
  const b = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

type Decoded = { header: Record<string, unknown>; payload: Record<string, unknown>; signature: string; signingInput: string };
function decode(token: string): Decoded {
  const parts = token.trim().split(".");
  if (parts.length !== 3) throw new Error("a JWT has exactly 3 dot-separated parts");
  return {
    header: JSON.parse(fromB64url(parts[0])),
    payload: JSON.parse(fromB64url(parts[1])),
    signature: parts[2],
    signingInput: `${parts[0]}.${parts[1]}`,
  };
}

type Resp = { status: number; body: Record<string, unknown> };

async function server(version: 1 | 2, token: string): Promise<Resp> {
  let d: Decoded;
  try {
    d = decode(token);
  } catch (e) {
    return { status: 400, body: { error: `malformed token: ${(e as Error).message}` } };
  }
  const alg = String(d.header.alg ?? "");
  if (alg.toLowerCase() === "none") {
    // v1 trusts the header's alg field (the bug). v2 pins HS256.
    if (version === 2) return { status: 401, body: { error: "algorithm 'none' is not allowed" } };
  } else if (alg !== "HS256") {
    return { status: 401, body: { error: `unsupported alg ${alg}` } };
  } else if ((await hmac(SECRET, d.signingInput)) !== d.signature) {
    return { status: 401, body: { error: "invalid signature" } };
  }
  if (d.payload.role !== "admin") {
    return { status: 403, body: { error: `hello ${String(d.payload.sub)}, this endpoint is for role=admin only` } };
  }
  return { status: 200, body: { message: `Welcome to the admin panel, ${String(d.payload.sub)}.`, flag: FLAG } };
}

function TokenView({ token }: { token: string }) {
  const [h, p, s] = token.split(".");
  return (
    <p className="break-all font-mono text-xs leading-relaxed">
      <span className="text-rose-300">{h}</span>
      <span className="text-ink-400">.</span>
      <span className="text-violet-300">{p}</span>
      <span className="text-ink-400">.</span>
      <span className="text-sky-300">{s}</span>
    </p>
  );
}

export default function JwtLab() {
  const { complete } = useLab("jwt");
  const [original, setOriginal] = useState("");
  const [headerText, setHeaderText] = useState('{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
  const [payloadText, setPayloadText] = useState('{\n  "sub": "guest",\n  "role": "user",\n  "iat": 1766016000\n}');
  const [mode, setMode] = useState<"hs256" | "none">("hs256");
  const [secret, setSecret] = useState("");
  const [forged, setForged] = useState("");
  const [buildError, setBuildError] = useState("");
  const [responses, setResponses] = useState<Record<number, Resp | undefined>>({});
  const [crack, setCrack] = useState<{ running: boolean; tried: number; found?: string | null }>({ running: false, tried: 0 });

  useEffect(() => {
    (async () => {
      const h = b64urlStr('{"alg":"HS256","typ":"JWT"}');
      const p = b64urlStr('{"sub":"guest","role":"user","iat":1766016000}');
      const sig = await hmac(SECRET, `${h}.${p}`);
      setOriginal(`${h}.${p}.${sig}`);
    })();
  }, []);

  async function build() {
    setBuildError("");
    try {
      const header = JSON.stringify(JSON.parse(headerText));
      const payload = JSON.stringify(JSON.parse(payloadText));
      const si = `${b64urlStr(header)}.${b64urlStr(payload)}`;
      setForged(mode === "none" ? `${si}.` : `${si}.${await hmac(secret, si)}`);
    } catch (e) {
      setBuildError(`Invalid JSON: ${(e as Error).message}`);
    }
  }

  async function send(version: 1 | 2) {
    const token = forged || original;
    const r = await server(version, token);
    setResponses((x) => ({ ...x, [version]: r }));
    if (r.status !== 200) return;
    // Objective 1 is specifically about the alg=none bypass on the legacy endpoint.
    const usedNone = String(decode(token).header.alg).toLowerCase() === "none";
    if (version === 1 && usedNone) complete(1);
    if (version === 2) complete(2);
  }

  async function runCrack() {
    if (!original) return;
    const d = decode(original);
    setCrack({ running: true, tried: 0 });
    for (let i = 0; i < WORDLIST.length; i++) {
      const guess = WORDLIST[i];
      const sig = await hmac(guess, d.signingInput);
      setCrack({ running: true, tried: i + 1 });
      await new Promise((r) => setTimeout(r, 35));
      if (sig === d.signature) {
        setCrack({ running: false, tried: i + 1, found: guess });
        return;
      }
    }
    setCrack({ running: false, tried: WORDLIST.length, found: null });
  }

  let decodedOriginal: Decoded | null = null;
  try {
    decodedOriginal = original ? decode(original) : null;
  } catch {}

  return (
    <LabFrame id="jwt">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Your session token (from the login cookie)</p>
            <div className="mt-2">{original ? <TokenView token={original} /> : <Loader2 className="size-4 animate-spin" />}</div>
            {decodedOriginal && (
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <pre className="rounded-lg bg-ink-950 p-2 text-rose-200">{JSON.stringify(decodedOriginal.header, null, 1)}</pre>
                <pre className="rounded-lg bg-ink-950 p-2 text-violet-200">{JSON.stringify(decodedOriginal.payload, null, 1)}</pre>
              </div>
            )}
            <p className="mt-2 text-xs text-ink-400">Anyone can decode the header and payload: they&apos;re only base64url. Only the signature protects them.</p>
          </div>

          <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
              <KeyRound className="size-3.5" /> Secret cracker (offline wordlist attack)
            </p>
            <p className="mt-2 text-sm text-ink-300">
              HS256 signatures can be brute-forced offline: HMAC each candidate secret over <code>header.payload</code> and compare
              with the real signature. No requests to the server needed.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button onClick={runCrack} disabled={crack.running || !original} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-1.5 text-sm text-ink-100 hover:border-ink-400 disabled:opacity-50">
                {crack.running ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />} Run wordlist ({WORDLIST.length} secrets)
              </button>
              {crack.tried > 0 && (
                <span className="font-mono text-xs text-ink-300">
                  tried {crack.tried}/{WORDLIST.length}
                  {crack.running && <> · {WORDLIST[crack.tried - 1]}</>}
                </span>
              )}
            </div>
            {crack.found && <p className="mt-2 font-mono text-sm text-cyber">✔ secret found: &quot;{crack.found}&quot;</p>}
            {crack.found === null && <p className="mt-2 text-sm text-rose-300">Not in the wordlist.</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Token forge</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-xs text-rose-300">
                Header
                <textarea value={headerText} onChange={(e) => setHeaderText(e.target.value)} rows={5} spellCheck={false} className="mt-1 w-full rounded-lg border border-ink-700 bg-ink-950 p-2 font-mono text-xs text-ink-100 outline-none focus:border-ink-500" />
              </label>
              <label className="text-xs text-violet-300">
                Payload
                <textarea value={payloadText} onChange={(e) => setPayloadText(e.target.value)} rows={5} spellCheck={false} className="mt-1 w-full rounded-lg border border-ink-700 bg-ink-950 p-2 font-mono text-xs text-ink-100 outline-none focus:border-ink-500" />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-1.5 text-ink-300">
                <input type="radio" checked={mode === "hs256"} onChange={() => setMode("hs256")} /> Sign HS256 with secret
              </label>
              <input value={secret} onChange={(e) => setSecret(e.target.value)} disabled={mode !== "hs256"} placeholder="secret" className="w-32 rounded-md border border-ink-700 bg-ink-950 px-2 py-1 font-mono text-xs text-ink-100 outline-none disabled:opacity-40" />
              <label className="flex items-center gap-1.5 text-ink-300">
                <input type="radio" checked={mode === "none"} onChange={() => setMode("none")} /> No signature
              </label>
            </div>
            <button onClick={build} className="mt-3 rounded-lg bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">Build token</button>
            {buildError && <p className="mt-2 text-sm text-rose-300">{buildError}</p>}
            {forged && (
              <div className="mt-3 rounded-lg bg-ink-950 p-3">
                <TokenView token={forged} />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Send {forged ? "forged" : "original"} token</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {([1, 2] as const).map((v) => (
                <div key={v}>
                  <button onClick={() => send(v)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-ink-600 px-3 py-2 font-mono text-xs text-ink-100 hover:border-ink-400">
                    <Send className="size-3.5" /> GET /api/v{v}/admin
                  </button>
                  <p className="mt-1 text-center text-[11px] text-ink-400">{v === 1 ? "legacy · objective 1" : "patched alg check · objective 2"}</p>
                  {responses[v] && (
                    <pre className={`mt-2 whitespace-pre-wrap break-all rounded-lg p-2 font-mono text-[11px] ${responses[v]!.status === 200 ? "bg-cyber/10 text-cyber" : "bg-rose-400/10 text-rose-300"}`}>
                      HTTP {responses[v]!.status}
                      {"\n"}
                      {JSON.stringify(responses[v]!.body, null, 1)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <details className="mt-5 rounded-xl border border-ink-700 bg-ink-900/40 px-4 py-3 text-sm text-ink-300">
        <summary className="cursor-pointer text-ink-100">Hints</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>Objective 1: what if the header said <code>&quot;alg&quot;: &quot;none&quot;</code> and you sent no signature at all? Don&apos;t forget <code>&quot;role&quot;: &quot;admin&quot;</code>.</li>
          <li>Objective 2: v2 rejects <code>none</code>. Crack the HMAC secret, then sign your admin payload with it.</li>
        </ul>
      </details>
      <div className="mt-4">
        <Callout title="The fix">
          Verify with a pinned algorithm (<code>jwt.verify(token, key, {"{ algorithms: ['HS256'] }"})</code>), use a random 256-bit
          secret or asymmetric keys, and keep tokens short-lived.
        </Callout>
      </div>
    </LabFrame>
  );
}
