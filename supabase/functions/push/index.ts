// 家族めもの通知を送る Supabase Edge Function（関数名: push、Verify JWT は OFF）。
// 呼び出した人の Firebase ID トークンで Firestore を読むため、可否は家族めものルールが判定する。
// 必要なシークレットは PUSH_SECRET（32文字以上のランダムな文字列）だけ。変えると全端末で再登録が必要。
import webpush from "npm:web-push@3.6.7";
import { createECDH, createHash } from "node:crypto";

const project = Deno.env.get("MEMO_PROJECT") || "memo0901-7138a";
const memoUrl = `https://${project}.web.app`;
const origins = [
  memoUrl,
  `https://${project}.firebaseapp.com`,
  "https://junia2009.github.io",
];
const store =
  (Deno.env.get("FIRESTORE_URL") || "https://firestore.googleapis.com") +
  `/v1/projects/${project}/databases/(default)/documents`;
// 任意の URL へ送信させないため、ブラウザ各社の通知サーバーだけを許可する
const pushHosts =
  /^(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;

const secret = Deno.env.get("PUSH_SECRET") || "";
const vapid = secret.length >= 32 ? keys(secret) : undefined;
function keys(value: string) {
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(createHash("sha256").update(value).digest());
  return {
    subject: memoUrl,
    publicKey: pair.getPublicKey().toString("base64url"),
    privateKey: pair.getPrivateKey().toString("base64url"),
  };
}

type Value = {
  stringValue?: string;
  integerValue?: string;
  mapValue?: { fields?: Record<string, Value> };
};
type Doc = { name: string; fields?: Record<string, Value> };
const str = (doc: Doc, key: string) => doc.fields?.[key]?.stringValue || "";

function message(memo: Doc, id: string, from: string, added: boolean) {
  const items = Object.values(memo.fields?.items?.mapValue?.fields ?? {})
    .map((i) => i.mapValue?.fields ?? {})
    .sort(
      (a, b) =>
        Number(a.order?.integerValue ?? 0) - Number(b.order?.integerValue ?? 0),
    );
  const item = added ? items.at(-1) : items[0];
  const detail = item?.from?.stringValue || item?.text?.stringValue || "";
  const body = added
    ? detail
    : [str(memo, "title") || str(memo, "content"), detail]
        .filter(Boolean)
        .join("：");
  return JSON.stringify({
    title: added
      ? `🛒 ${from}が買い物リストに追加【家族めも】`
      : `💑 ${from}がメモを追加【家族めも】`,
    body: (body || "新しいメモ").slice(0, 120),
    tag: `memo-${id}`,
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": origins.includes(origin) ? origin : memoUrl,
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (!vapid) return reply({ error: "PUSH_SECRET is not set" }, 503);
  if (req.method === "GET") return reply({ publicKey: vapid.publicKey });
  if (req.method !== "POST") return reply({}, 405);

  try {
    const auth = req.headers.get("Authorization") || "";
    if (!/^Bearer [\w.-]{20,4096}$/.test(auth)) return reply({}, 401);
    const raw = await req.text();
    if (raw.length > 1000) return reply({}, 413);
    const { memo: id, from, kind } = JSON.parse(raw);
    if (
      typeof id !== "string" ||
      !/^[\w-]{1,64}$/.test(id) ||
      typeof from !== "string" ||
      !from ||
      from.length > 20
    )
      return reply({}, 400);

    const read = (path: string) =>
      fetch(`${store}/${path}`, {
        headers: { Authorization: auth },
        signal: AbortSignal.timeout(10000),
      });
    const [memoRes, listRes] = await Promise.all([
      read(`memos/${id}`),
      read("pushSubscriptions?pageSize=50"),
    ]);
    if (!memoRes.ok || !listRes.ok) {
      await Promise.all([memoRes.body?.cancel(), listRes.body?.cancel()]);
      return reply({}, memoRes.status === 404 ? 404 : 403);
    }
    const payload = message(await memoRes.json(), id, from, kind === "added");
    const devices = ((await listRes.json()).documents ?? []) as Doc[];

    const results = await Promise.all(
      devices
        .filter((d) => str(d, "author") !== from)
        .map(async (device) => {
          try {
            const endpoint = new URL(str(device, "endpoint"));
            if (endpoint.protocol !== "https:" || !pushHosts.test(endpoint.host))
              return false;
            const request = webpush.generateRequestDetails(
              {
                endpoint: endpoint.href,
                keys: { p256dh: str(device, "p256dh"), auth: str(device, "auth") },
              },
              payload,
              { vapidDetails: vapid, TTL: 86400, urgency: "high" },
            );
            const res = await fetch(request.endpoint, {
              method: "POST",
              headers: request.headers as Record<string, string>,
              body: request.body,
              signal: AbortSignal.timeout(10000),
            });
            await res.body?.cancel();
            // 通知を解除した端末や、アプリを消した端末の登録を片付ける
            if (res.status === 404 || res.status === 410) {
              const removed = await fetch(
                `${store}/${device.name.split("/documents/")[1]}`,
                { method: "DELETE", headers: { Authorization: auth } },
              );
              await removed.body?.cancel();
            }
            if (!res.ok) console.warn("push failed", endpoint.host, res.status);
            return res.ok;
          } catch (e) {
            console.warn("push failed", (e as Error).name);
            return false;
          }
        }),
    );
    return reply({ sent: results.filter(Boolean).length, devices: results.length });
  } catch {
    return reply({}, 400);
  }
});
