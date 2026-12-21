#!/usr/bin/env node
/**
 * Ping IndexNow (Bing, Yandex, Seznam, Naver; shared with Copilot) with every URL in the live sitemap.
 * Run after a deploy that adds or changes pages:  node scripts/indexnow.mjs [https://hamiltonpinto.com]
 * The key file lives at public/<key>.txt so search engines can confirm ownership.
 */
const KEY = "24bad19cc5b665e6e64fe39c4c96e615";
const base = (process.argv[2] ?? "https://hamiltonpinto.com").replace(/\/$/, "");
const host = new URL(base).host;

const xml = await (await fetch(`${base}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!urlList.length) throw new Error("No URLs found in sitemap");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key: KEY, keyLocation: `${base}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: submitted ${urlList.length} URLs for ${host} -> HTTP ${res.status}`);
if (res.status >= 400) process.exitCode = 1;
