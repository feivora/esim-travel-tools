// 「我的手机能不能用旅行 eSIM」判断（纯函数，无网络、无依赖；增长第二波 2026-12-21，规格见交接稿 01-工具-手机能不能用eSIM）。
// 数据：src/phones.json（只放官方页写明的，每条带出处，2026-12-21 核）。页面：/guide/phone-esim-check/ 顶部的检测工具
// （src/phoneCheckUi.js 画，scripts/phone-check.mjs 出静态部分）。测试 tests/esim-check.test.mjs。
// verdict:
//   yes                 — 能用（仍提醒看 EID、运营商锁）
//   yes_after_departure — 能用，但只能出境后、开定位再装（国行 Air / Duo / 17e / 18 Pro / 18 Pro Max）
//   no                  — 这个版本没有 eSIM
//   check               — 官方没逐个写，让客人看设置 / 拨 *#06#，或发型号给客服
// region: phones.json regions.options 的 id：cn | hkmo | tw | us | jp | eu | au | other | unknown
const OTHER = new Set(["tw", "us", "jp", "eu", "au", "other"]);

export function checkIphone(phones, { modelId, region = "unknown", aNumber } = {}) {
  const models = phones.iphone.models;
  // 1) 有型号号码就按号码判（最准）
  if (aNumber) {
    const a = String(aNumber).trim().toUpperCase();
    const esim = models.find((m) => m.cn_esim === a);
    if (esim) return out("yes_after_departure", esim, "cn", ["apple_cn_esim"]);
    const dual = models.find((m) => m.cn_hk_dual === a || m.cn_only_dual === a);
    if (dual) return out("no", dual, dual.cn_only_dual ? "cn" : "cnhkmo", ["apple_dual_nano", "apple_esim"]);
    if (!/^A\d{4}$/.test(a)) return out("check", null, region, [], "bad_a_number");
    // 苹果官方「识别 iPhone 机型」的完整号码表（phones.json iphone.numbers，108044）：号码对上哪款、在哪卖的就按哪款说，不看客人选的机型；
    // 表里查不到的（填错、编的）一律请客人再确认，不说「能用」（12-22：以前填 A9999 也会说能用）
    if (phones.iphone.older_numbers.includes(a)) return out("no", null, region, ["apple_numbers", "apple_esim"], "older_than_xs");
    const hit = models.find((x) => Object.values(phones.iphone.numbers[x.id]).some((l) => l.includes(a)));
    if (!hit) return out("check", models.find((x) => x.id === modelId) || null, region, ["apple_numbers"], "a_number_not_listed");
    const n = phones.iphone.numbers[hit.id];
    if (n.cn?.includes(a) || n.cnhkmo?.includes(a)) return out("no", hit, n.cn ? "cn" : "cnhkmo", ["apple_numbers", "apple_esim"], "cn_not_listed"); // 大陆有 eSIM 的 5 款上面已经答了
    if (hit.hk_dual && !n.jp?.includes(a)) return out("check", hit, region, ["apple_numbers", "apple_hk_esim"], "hk_number_unknown"); // XS Max、XR 的港澳版也是双实体卡，苹果没写它是哪个号码
    return out("yes", hit, "other", ["apple_numbers", "apple_esim"]);
  }
  const m = models.find((x) => x.id === modelId);
  if (!m) return out("no", null, region, ["apple_esim"], "older_than_xs");
  if (OTHER.has(region)) return out("yes", m, region, ["apple_esim"]);
  if (region === "cn") {
    if (m.cn_esim) return out("yes_after_departure", m, region, ["apple_cn_esim"]);
    if (m.cn_hk_dual || m.cn_only_dual) return out("no", m, region, ["apple_dual_nano", "apple_esim"]);
    return out("no", m, region, ["apple_esim"], "cn_not_listed"); // 118669：大陆只有 5 款支持
  }
  if (region === "hkmo") {
    if (m.hk_esim) return out("yes", m, region, ["apple_hk_esim"]);
    if (m.cn_hk_dual || m.hk_dual) return out("no", m, region, ["apple_dual_nano", "apple_hk_esim"]);
    return out("check", m, region, ["apple_esim"], "hkmo_not_listed");
  }
  // 不知道在哪买的：让客人查型号号码
  return out("check", m, region, ["apple_numbers"], "need_a_number");
}

export function checkAndroid(phones, { brand, model = "", region = "unknown" } = {}) {
  const norm = (s) => String(s).toLowerCase().replace(/galaxy|samsung|\s+/g, "");
  if (brand === "samsung") {
    const hit = phones.android.samsung.models_au.some((x) => norm(x) === norm(model));
    if (!hit) return out("check", null, region, ["samsung_au"], "samsung_not_in_list");
    const name = { name: "Galaxy " + model };
    if (region === "au") return out("yes", name, region, ["samsung_au"]);
    if (region === "hkmo")
      return phones.android.samsung.models_hk.some((x) => norm(x) === norm(model))
        ? out("yes", name, region, ["samsung_hk"])
        : out("check", name, region, ["samsung_hk"], "samsung_hk_not_listed");
    if (region === "unknown") return out("check", name, region, ["samsung_au"], "need_region");
    return out("check", name, region, ["samsung_au", "samsung_hk"], "samsung_region_varies");
  }
  if (brand === "pixel") {
    const s = String(model).trim();
    const name = { name: "Pixel " + s };
    if (/^fold\b/i.test(s)) return out("yes", name, region, ["pixel"]);
    const [, num, isA] = /^(\d+)\s*(a\b)?/i.exec(s) || [];
    if (!num) return out("check", null, region, ["pixel"], "pixel_unknown");
    // 3a：美国 Verizon 和日本卖的用不了 eSIM（Google 7086887）
    if (num === "3" && isA) return ["eu", "au", "tw", "other"].includes(region) ? out("yes", name, region, ["pixel_3a"]) : region === "jp" ? out("no", name, region, ["pixel_3a"], "pixel_3a_jp") : out("check", name, region, ["pixel_3a"], "pixel_3a");
    if (Number(num) > 3) return out("yes", name, region, ["pixel"]);
    return out("check", name, region, ["pixel"], "pixel_old");
  }
  return out("check", null, region, [], "android_no_official_list");
}

function out(verdict, model, region, sources, reason) {
  return { verdict, model: model ? model.name : null, region, sources, reason: reason || null };
}

// 分享出去的网址：工具就在 /guide/phone-esim-check/ 顶部（规格建议，不另开 /tools/ 页抢同一个词）；
// 各语言各回自己那一版。ref 由页面传入：进站时带了合作码就沿用（A 路来源记录，合作码优先），没有就是 share
export const ORIGIN = "https://esim.feivora.com"; // 同 scripts/site.mjs（tests/esim-check.test.mjs 核）
export const TOOL_PATH = "/guide/phone-esim-check/";
export const LANG_PREFIX = { zh: "", tw: "/zh-tw", en: "/en", es: "/es" };
export const shareUrl = (lang = "zh", ref = "share") =>
  `${ORIGIN}${LANG_PREFIX[lang] ?? ""}${TOOL_PATH}?ref=${encodeURIComponent(ref)}&utm_source=share&utm_medium=tool&utm_campaign=esim_check`;

// 嵌入版（/embed/esim-check/，给合作网站 iframe 用，noindex）：ref 只认登记过的合作码（同 src/planner.js EMBED_REFS，
// 测试核两边一样；老板同意一家合作方才加），/widget.js 自动带的 embed-<对方域名> 也认（12-21 晚）；别的一律当 embed。出口去主站首页（各语言），
// 带 utm_source=<码或 embed>、utm_medium=embed、utm_campaign=esim_check（和 C 路 embedOut 同一种写法）
export const TOOL_REFS = ["demo"];
export const embedRef = (v, refs = TOOL_REFS) => {
  const r = String(v || "").toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{0,31}$/.test(r) && refs.includes(r) ? r : /^embed-[a-z0-9][a-z0-9.-]{1,33}$/.test(r) ? r : null;
};
// 嵌入页放在主站或 feivora.com 子域时出口回主站；本机预览回本机（同 src/planner.js siteOrigin）
export const exitOrigin = (loc) => (/(^|\.)feivora\.com$/.test(loc?.hostname || "") ? ORIGIN : loc?.origin || ORIGIN);
export const embedExit = (lang = "zh", ref = null, origin = typeof location !== "undefined" ? exitOrigin(location) : ORIGIN) =>
  `${origin}${LANG_PREFIX[lang] ?? ""}/?` + new URLSearchParams({ ref: ref || "embed", utm_source: ref || "embed", utm_medium: "embed", utm_campaign: "esim_check" }).toString();

// 分享文案（结果页「一起出发的人也测一下」和分享卡片用）
export function shareText(result, lang = "zh", ref = "share") {
  const url = shareUrl(lang, ref);
  const name = result.model || { zh: "我的手机", tw: "我的手機", en: "My phone", es: "Mi móvil" }[lang];
  const T = {
    zh: { yes: `${name} 能用旅行 eSIM ✅`, yes_after_departure: `${name}（国行）能用 eSIM，但要出境后再装 ⚠️`, no: `${name} 这个版本没有 eSIM ❌`, check: `${name} 要再看一眼设置 🔍`, tail: "出国前 10 秒测一下你的：" },
    tw: { yes: `${name} 可以用旅遊 eSIM ✅`, yes_after_departure: `${name}（中國大陸版）可用 eSIM，但要出境後再裝 ⚠️`, no: `${name} 這個版本沒有 eSIM ❌`, check: `${name} 要再看一下設定 🔍`, tail: "出國前 10 秒測一下你的：" },
    en: { yes: `${name} works with a travel eSIM ✅`, yes_after_departure: `${name} (China model) supports eSIM, but only after you leave mainland China ⚠️`, no: `${name} (this version) has no eSIM ❌`, check: `${name}: check one setting 🔍`, tail: "Check yours in 10 seconds:" },
    es: { yes: `${name} es compatible con eSIM de viaje ✅`, yes_after_departure: `${name} (modelo chino) tiene eSIM, pero solo se instala fuera de China continental ⚠️`, no: `${name} (esta versión) no tiene eSIM ❌`, check: `${name}: revisa un ajuste 🔍`, tail: "Comprueba el tuyo en 10 segundos:" },
  }[lang];
  return `${T[result.verdict]}\n${T.tail} ${url}`;
}

// 自动识别（规格最后一节，只做「预填」不做「判断」）：网页读不到有没有 eSIM、EID、型号号码和购买地区。
// ua = navigator.userAgent；model = Chromium 的 navigator.userAgentData.getHighEntropyValues(["model"]).model（拿不到就空）。
// 返回 { brand, model, code, hint }：iPhone 只认出是 iPhone（浏览器不报几代）；三星只显示型号代码，
// 末尾 0 只提示「可能是国行」（三星没有官方说明，不下结论）；Pixel 直接预填型号；认不出 = null。只在浏览器本地算，不上传。
export function detectPhone(ua = "", model = "") {
  if (/\biPhone\b/.test(ua)) return { brand: "iphone", model: null, code: null, hint: null };
  const m = String(model || "").trim();
  if (!m || !/Android/i.test(ua)) return null;
  const sm = /^SM-[A-Z0-9]+$/i.exec(m);
  if (sm) return { brand: "samsung", model: null, code: m.toUpperCase(), hint: /0$/.test(m) ? "maybe_cn" : "maybe_intl" };
  const px = /^(?:Google\s+)?Pixel\s+(.+)$/i.exec(m);
  if (px) return { brand: "pixel", model: px[1].trim(), code: null, hint: null };
  return { brand: "other", model: null, code: m.slice(0, 40), hint: null };
}
