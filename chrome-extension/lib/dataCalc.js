// 「这次旅行要多少流量」计算（纯函数；增长第二波素材 02 的 calc.mjs，12-21 合进来）。
// 参数在 src/data-usage.json（Netflix 帮助中心、StarHub、Lowi、One NZ、Vodafone UK 公开的每小时平均用量）。
// 页面上必须写「估算，按运营商公开的平均值」，不写「实测」。×1.2 余量是我们定的。
// 用的地方：国家问答页的 7 天 / 14 天表（scripts/faq-pages.mjs）、行程检查页 /plan/ 表单里的「按用法估一下」（src/Planner.jsx）。

export const MARGIN = 1.2;

export function mbPerDay(usage, hoursPerDay) {
  const rate = Object.fromEntries(usage.activities.map((a) => [a.key, a.default_mb_h]));
  let mb = 0;
  for (const [k, h] of Object.entries(hoursPerDay || {})) {
    if (!(k in rate)) throw new Error("unknown activity " + k);
    mb += rate[k] * Math.max(0, Number(h) || 0);
  }
  return Math.round(mb);
}

// people：一起用这张卡（开热点）的人数，含自己。热点 = 把别人的用量加到你卡上（data-usage.json extras.hotspot）。
export function estimate(usage, { days, preset = "medium", hours, people = 1 }) {
  const h = hours || usage.presets[preset].hours_per_day;
  const perPerson = mbPerDay(usage, h);
  const perDay = perPerson * Math.max(1, people);
  const totalGb = (perDay * Math.max(1, days)) / 1024;
  const needGb = Math.round(totalGb * MARGIN * 10) / 10;
  return { mbPerDay: perDay, rawGb: Math.round(totalGb * 10) / 10, needGb, persona: persona(h, Object.fromEntries(usage.activities.map((a) => [a.key, a.default_mb_h]))) };
}

// 估算结果 → 页面上的两个数（/plan/「按 xGB 查套餐」）：need = 显示的「大约要」，fill = 填进流量框的数。
// 一点都不用（滑块全 0）→ 都是 0，页面不出结果；用一点但舍成 0 → 按表单下限 0.1；超过表单上限只填上限（显示照写真数）。
// range 同 src/planner.js GB_RANGE（tests/data-calc.test.mjs 核）
export function calcGb(res, range = [0.1, 1000]) {
  if (!res || !(res.mbPerDay > 0)) return { need: 0, fill: 0 };
  const need = Math.max(range[0], res.needGb);
  return { need, fill: Math.min(range[1], need) };
}

// 套餐推荐：plans 由网站传入（只传有货的；字段 id、gb、days、eur 分）。
// 规则：天数够、流量 ≥ 需要的最便宜一款；没有够的就给最大的一款并标 short。
export function recommend(plans, { needGb, days }) {
  const ok = plans.filter((p) => p.days >= days);
  if (!ok.length) return null;
  const enough = ok.filter((p) => p.gb >= needGb).sort((a, b) => a.eur - b.eur || a.gb - b.gb);
  if (enough.length) return { plan: enough[0], short: false };
  const biggest = [...ok].sort((a, b) => b.gb - a.gb || a.eur - b.eur)[0];
  return { plan: biggest, short: true };
}

// 好玩的「流量人格」，给分享卡片用：按最耗流量的那项起名。
const P = {
  maps: { zh: "地图党", tw: "地圖派", en: "The Navigator", es: "El Navegante" },
  browsing: { zh: "攻略党", tw: "做功課派", en: "The Planner", es: "El Planificador" },
  social_feed: { zh: "朋友圈达人", tw: "IG 打卡派", en: "The Poster", es: "El Influencer" },
  short_video: { zh: "短视频刷不停", tw: "短影音停不下來", en: "The Scroller", es: "El Scroller" },
  video_sd: { zh: "追剧党", tw: "追劇派", en: "The Binge-watcher", es: "El Seriéfilo" },
  video_hd: { zh: "高清追剧党", tw: "高畫質追劇派", en: "The HD Binger", es: "El Seriéfilo HD" },
  music: { zh: "耳机不离身", tw: "耳機不離身", en: "The Listener", es: "El Melómano" },
  voice_call: { zh: "电话粥", tw: "講電話派", en: "The Caller", es: "El Parlanchín" }, // 西语不用 Charlatán（也有「江湖骗子」的意思，冷审 12-21）
  video_call: { zh: "视频报平安", tw: "視訊報平安", en: "The Video Caller", es: "El Videollamador" },
};
export function persona(hours, rate) {
  // 按这项吃掉的流量挑（小时 × 每小时 MB）
  const top = Object.entries(hours).sort((a, b) => b[1] * rate[b[0]] - a[1] * rate[a[0]])[0]?.[0] || "maps";
  return { key: top, ...P[top] };
}

// 分享文字（/plan/「发给同行的人比一比」）。计算器做成行程检查页 /plan/ 里的一步（规格：/plan/ 已有国家和天数，
// 别另开 /tools/ 页抢同一个词），网址带国家、天数和 calc=1（打开就展开估算）；ref 由页面传入（进站时带了合作码就沿用，没有就是 share）。
// 行程检查只有简体、繁体两页：页面上只在简体、繁体界面出分享（src/Planner.jsx）；英文、西语文字留给以后有英西 /plan/ 时用。
export const ORIGIN = "https://esim.feivora.com"; // 同 scripts/site.mjs（tests/data-calc.test.mjs 核）
export function shareUrl({ lang = "zh", ref = "share", countries = [], days } = {}) {
  const q = new URLSearchParams();
  const cs = countries.filter((c) => /^[A-Z]{2}$/.test(c)).map((c) => c.toLowerCase());
  if (cs.length) q.set("c", cs.join("-"));
  if (days) q.set("d", String(days));
  q.set("calc", "1");
  q.set("ref", ref || "share");
  q.set("utm_source", "share");
  q.set("utm_medium", "tool");
  q.set("utm_campaign", "data_calc");
  return `${ORIGIN}${lang === "tw" ? "/zh-tw" : ""}/plan/?${q}`;
}
export function shareText(res, { days, place = "", lang = "zh", ref = "share", countries = [] }) {
  const url = shareUrl({ lang, ref, countries, days });
  const p = res.persona;
  const T = {
    zh: () => `我这趟${place}${days}天大约要 ${res.needGb}GB 流量，我是「${p.zh}」📱 你呢？测一下：${url}`,
    tw: () => `我這趟${place}${days}天大約要 ${res.needGb}GB 流量，我是「${p.tw}」📱 你呢？測一下：${url}`,
    en: () => `${days} day${days === 1 ? "" : "s"}${place ? " in " + place : ""}: about ${res.needGb} GB of data. I'm "${p.en}" 📱 What about you? ${url}`,
    es: () => `${days} día${days === 1 ? "" : "s"}${place ? " en " + place : ""}: unos ${String(res.needGb).replace(".", ",")} GB de datos. Soy «${p.es}» 📱 ¿Y tú? ${url}`,
  };
  return (T[lang] || T.en)();
}
