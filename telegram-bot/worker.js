// Feivora 出国上网小助手 · Telegram 机器人（Cloudflare Worker，免费额度够用）。
// 命令：/start /help、/data <天数> [light|medium|heavy]、/phone <iPhone 型号> [在哪买的]、/esim <国家代码或名字>
// 部署：见 README.md。需要的环境变量：BOT_TOKEN（BotFather 给的）、WEBHOOK_SECRET（自己随便定一串，设 webhook 时一起传给 Telegram）。
// 不存任何用户数据：每条消息算完就回，不写库、不记日志。
import { estimate } from "./lib/dataCalc.js";
import { checkIphone } from "./lib/esimCheck.js";
import usage from "./lib/data-usage.json" with { type: "json" };
import phones from "./lib/phones.json" with { type: "json" };

const ORIGIN = "https://esim.feivora.com";
const utm = (content) => new URLSearchParams({ utm_source: "telegram_bot", utm_medium: "bot", utm_campaign: "travel_data_helper", utm_content: content }).toString();
const site = (zh, path, content) => `${ORIGIN}${zh ? "" : "/en"}${path}?${utm(content)}`;
const REGIONS = new Set(phones.regions.options.map((o) => o.id));
const ALIAS = { europe: "europe", 欧洲: "europe", 歐洲: "europe", uk: "gb", 英国: "gb", 法国: "fr", 意大利: "it", 西班牙: "es", 瑞士: "ch", 德国: "de", 日本: "jp", 韩国: "kr", 泰国: "th", 美国: "us", 土耳其: "tr", 希腊: "gr", 葡萄牙: "pt", 荷兰: "nl" };

export function reply(text, from = {}) {
  const zh = /^zh/i.test(from.language_code || "") || /[\u4e00-\u9fff]/.test(text);
  const [cmd, ...args] = String(text || "").trim().split(/\s+/);
  const c = cmd.toLowerCase().replace(/@.*$/, "");
  if (c === "/data") {
    const days = Math.min(180, Math.max(1, parseInt(args[0], 10) || 7));
    const preset = ["light", "medium", "heavy"].includes(args[1]) ? args[1] : "medium";
    const r = estimate(usage, { days, preset });
    return zh
      ? `${days} 天、${{ light: "轻度", medium: "中度", heavy: "重度" }[preset]}使用：大约要 ${r.needGb} GB（每天约 ${r.mbPerDay} MB，已加 20% 余量；按运营商公开的平均用量估算）。\n按你的用法细调：${site(true, "/plan/", "bot_data")}`
      : `${days} days, ${preset} use: about ${r.needGb} GB (≈ ${r.mbPerDay} MB/day incl. 20% margin; estimate from published carrier averages).\nFine-tune: ${site(false, "/", "bot_data")}`;
  }
  if (c === "/phone") {
    const raw = (args[0] || "").toLowerCase().replace(/^iphone/, "");
    const region = REGIONS.has(args[1]) ? args[1] : "unknown";
    const a = /^a\d{4}$/i.test(raw) ? raw.toUpperCase() : null;
    if (!raw) return zh ? "用法：/phone 15pro cn（型号 + 在哪买的：cn 国行、hkmo 港澳、eu 欧洲、us 美国…），或 /phone A3092（型号号码）" : "Usage: /phone 15pro eu (model + where bought: cn, hkmo, eu, us, jp…) or /phone A3092 (model number)";
    const r = checkIphone(phones, a ? { aNumber: a } : { modelId: raw, region });
    const V = zh
      ? { yes: "能用旅行 eSIM ✅", yes_after_departure: "能用 eSIM，但要出境后、打开定位再装 ⚠️", no: "这个版本没有 eSIM ❌", check: "要再确认一下：设置里找「添加 eSIM」，或拨 *#06# 看有没有 EID 🔍" }
      : { yes: "supports a travel eSIM ✅", yes_after_departure: "supports eSIM, but install it only after leaving mainland China, with Location on ⚠️", no: "this version has no eSIM ❌", check: "please check: look for \"Add eSIM\" in Settings, or dial *#06# for an EID 🔍" };
    return `${r.model || "iPhone"}: ${V[r.verdict]}\n${zh ? "详细（含安卓）" : "Details (incl. Android)"}: ${site(zh, "/guide/phone-esim-check/", "bot_phone")}`;
  }
  if (c === "/esim") {
    const q = (args.join(" ") || "").toLowerCase();
    const code = ALIAS[q] || (/^[a-z]{2}$/.test(q) ? q : null);
    if (!code) return zh ? "用法：/esim fr 或 /esim 法国" : "Usage: /esim fr";
    return site(zh, `/esim/${code}/`, "bot_esim");
  }
  return zh
    ? "出国上网小助手 👋\n/data 10 medium — 10 天要多少流量\n/phone 15pro cn — iPhone 能不能用 eSIM\n/esim 法国 — 看法国的 eSIM\n网站：" + site(true, "/", "bot_help")
    : "Travel Data Helper 👋\n/data 10 medium — data for a 10-day trip\n/phone 15pro eu — does my iPhone support eSIM\n/esim fr — eSIM plans for France\n" + site(false, "/", "bot_help");
}

export default {
  async fetch(req, env) {
    if (req.method !== "POST") return new Response("ok");
    if (req.headers.get("x-telegram-bot-api-secret-token") !== env.WEBHOOK_SECRET) return new Response("forbidden", { status: 403 });
    const u = await req.json().catch(() => null);
    const m = u?.message;
    if (!m?.text) return new Response("ok");
    await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: m.chat.id, text: reply(m.text, m.from), disable_web_page_preview: true }),
    });
    return new Response("ok");
  },
};
