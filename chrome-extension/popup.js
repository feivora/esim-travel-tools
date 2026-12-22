import { estimate } from "./lib/dataCalc.js";
import { checkIphone } from "./lib/esimCheck.js";
import { lang, siteUrl, LOCALE } from "./shared.js";

const L = lang();
// 两份参数都是插件自带的文件，不联网
const [usage, phones] = await Promise.all(["lib/data-usage.json", "lib/phones.json"].map(async (f) => (await fetch(chrome.runtime.getURL(f))).json()));
// 常去的目的地（网站 /esim/<代码>/ 有页的）；europe = 欧洲多国
const DEST = ["europe", "fr", "it", "es", "ch", "gb", "de", "nl", "pt", "gr", "at", "tr", "jp", "kr", "th", "sg", "my", "vn", "id", "hk", "mo", "tw", "cn", "us", "ca", "mx", "au", "nz", "ae", "eg", "ma", "za", "br"];
const T = {
  zh: {
    title: "出国上网小助手", europe: "欧洲多国", where: "去哪儿", days: "几天", use: "怎么用手机",
    light: "轻度：导航 + 聊天", medium: "中度：再刷点社交、短视频", heavy: "重度：天天看视频",
    gb: (n) => `大约要 ${n} GB`, mb: (n) => `每天约 ${n} MB`, note: "估算按运营商公开的平均用量，另加 20% 余量。", go: (n) => `看${n}的 eSIM 套餐`,
    phone: "我的 iPhone 能用 eSIM 吗？", model: "型号", bought: "在哪买的", pick: "请选", old: "iPhone X 或更早", gen: (n) => `第${{ 2: "二", 3: "三" }[n]}代`,
    more: "安卓手机、不确定的，到网站上查", remind: "到新时区时提醒我（默认关）",
    verdict: { yes: "能用旅行 eSIM ✅ 手机要没有运营商锁。", yes_after_departure: "能用 eSIM，但要出境后、打开定位再装 ⚠️", no: "这个版本没有 eSIM ❌", check: "要再确认：设置里找「添加 eSIM」，或拨 *#06# 看有没有 EID 🔍" },
    regions: { cn: "中国大陆", hkmo: "香港 / 澳门", tw: "台湾", us: "美国", jp: "日本", eu: "欧洲 / 英国", au: "澳大利亚", other: "其他地方", unknown: "不记得" },
  },
  en: {
    title: "Travel Data Helper", europe: "Europe (multi-country)", where: "Destination", days: "Days", use: "How you use your phone",
    light: "Light: maps + messaging", medium: "Medium: + social, short videos", heavy: "Heavy: daily video",
    gb: (n) => `About ${n} GB`, mb: (n) => `≈ ${n} MB per day`, note: "Estimate from published carrier averages, plus a 20% margin.", go: (n) => `See eSIM plans for ${n}`,
    phone: "Does my iPhone support eSIM?", model: "Model", bought: "Bought in", pick: "Choose", old: "iPhone X or older", gen: (n) => `${{ 2: "2nd", 3: "3rd" }[n]} gen`,
    more: "Android or not sure? Check on our website", remind: "Remind me when I reach a new time zone (off by default)",
    verdict: { yes: "Supports a travel eSIM ✅ It must not be carrier-locked.", yes_after_departure: "Supports eSIM, but install it only after leaving mainland China, with Location on ⚠️", no: "This version has no eSIM ❌", check: "Please check: look for “Add eSIM” in Settings, or dial *#06# and look for an EID 🔍" },
    regions: { cn: "Mainland China", hkmo: "Hong Kong / Macao", tw: "Taiwan", us: "United States", jp: "Japan", eu: "Europe / UK", au: "Australia", other: "Elsewhere", unknown: "Not sure" },
  },
  es: {
    title: "Datos de viaje", europe: "Europa (varios países)", where: "Destino", days: "Días", use: "Cómo usas el móvil",
    light: "Poco: mapas y mensajes", medium: "Medio: redes y vídeos cortos", heavy: "Mucho: vídeo a diario",
    gb: (n) => `Unos ${n} GB`, mb: (n) => `≈ ${n} MB al día`, note: "Estimación con medias publicadas por operadoras, más un 20 % de margen.", go: (n) => `Ver eSIM: ${n}`,
    phone: "¿Mi iPhone admite eSIM?", model: "Modelo", bought: "Comprado en", pick: "Elige", old: "iPhone X o anterior", gen: (n) => `${n}.ª gen.`,
    more: "¿Android o dudas? Compruébalo en nuestra web", remind: "Avísame al llegar a otra zona horaria (desactivado por defecto)",
    verdict: { yes: "Admite eSIM de viaje ✅ Debe estar libre de operadora.", yes_after_departure: "Admite eSIM, pero instálala solo fuera de China continental y con la ubicación activada ⚠️", no: "Esta versión no tiene eSIM ❌", check: "Compruébalo: busca «Añadir eSIM» en Ajustes o marca *#06# y mira si aparece un EID 🔍" },
    regions: { cn: "China continental", hkmo: "Hong Kong / Macao", tw: "Taiwán", us: "Estados Unidos", jp: "Japón", eu: "Europa / R. Unido", au: "Australia", other: "Otro lugar", unknown: "No lo sé" },
  },
}[L];

const $ = (id) => document.getElementById(id);
const regionNames = new Intl.DisplayNames([LOCALE[L]], { type: "region" });
const place = (d) => (d === "europe" ? T.europe : regionNames.of(d.toUpperCase()));
const num = (n) => n.toLocaleString(LOCALE[L]);
// phones.json 里 SE 的代数写的是中文，按界面语言换
const phoneName = (s) => s.replace("第二代", T.gen(2)).replace("第三代", T.gen(3));
const fill = (id, pairs) => $(id).replaceChildren(...pairs.map(([v, t]) => new Option(t, v)));

document.documentElement.lang = LOCALE[L];
for (const k of ["title", "where", "days", "use", "note", "phone", "model", "bought", "remind"]) $("t-" + k).textContent = T[k];
fill("where", DEST.map((d) => [d, place(d)]));
fill("use", ["light", "medium", "heavy"].map((k) => [k, T[k]]));
fill("model", [["", T.pick], ...[...phones.iphone.models].reverse().map((m) => [m.id, phoneName(m.name)]), ["old", T.old]]);
fill("bought", phones.regions.options.map((o) => [o.id, T.regions[o.id]]));
$("phone").textContent = T.more;
$("phone").href = siteUrl("/guide/phone-esim-check/", "popup_phone");

const saved = await chrome.storage.local.get(["where", "days", "use", "model", "bought", "remind"]);
$("use").value = "medium";
$("bought").value = "unknown";
for (const k of ["where", "days", "use", "model", "bought"]) if (saved[k]) $(k).value = saved[k];
$("remind").checked = !!saved.remind;

function render() {
  const d = $("where").value;
  const days = Math.min(180, Math.max(1, Number($("days").value) || 7));
  const r = estimate(usage, { days, preset: $("use").value });
  $("gb").textContent = T.gb(num(r.needGb));
  $("mb").textContent = T.mb(num(r.mbPerDay));
  $("go").textContent = T.go(place(d));
  $("go").href = siteUrl(`/esim/${d}/`, "popup_plans");
  const model = $("model").value;
  $("verdict").hidden = !model;
  if (model) {
    const { verdict } = checkIphone(phones, { modelId: model, region: $("bought").value });
    $("verdict").textContent = T.verdict[verdict];
    $("verdict").className = "verdict " + verdict;
  }
  chrome.storage.local.set({ where: d, days, use: $("use").value, model, bought: $("bought").value });
}
for (const id of ["where", "days", "use", "model", "bought"]) $(id).addEventListener("input", render);
// 勾上那一刻的时区当「家里」
$("remind").addEventListener("change", () =>
  chrome.storage.local.set($("remind").checked ? { remind: true, homeTz: Intl.DateTimeFormat().resolvedOptions().timeZone, told: [] } : { remind: false }));
render();
