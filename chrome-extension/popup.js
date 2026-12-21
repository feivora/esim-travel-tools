import { estimate } from "./lib/dataCalc.js";
import { lang, siteUrl } from "./shared.js";

const zh = lang() === "zh";
const usage = await (await fetch(chrome.runtime.getURL("lib/data-usage.json"))).json();
// 常去的目的地（网站 /esim/<代码>/ 有页的）；europe = 欧洲多国
const DEST = ["europe", "fr", "it", "es", "ch", "gb", "de", "nl", "pt", "gr", "at", "tr", "jp", "kr", "th", "sg", "my", "vn", "id", "hk", "mo", "tw", "cn", "us", "ca", "mx", "au", "nz", "ae", "eg", "ma", "za", "br"];
const name = (d) =>
  d === "europe" ? (zh ? "欧洲多国" : "Europe (multi-country)") : new Intl.DisplayNames([zh ? "zh-CN" : "en"], { type: "region" }).of(d.toUpperCase());
const T = zh
  ? { title: "出国上网小助手", where: "去哪儿", days: "几天", use: "怎么用", go: (n) => `看${n}的 eSIM 套餐`, phone: "我的手机能用 eSIM 吗？", notify: "到新时区时提醒我", note: "估算按运营商公开的平均用量，另加 20% 余量。", result: (gb, mb) => `大约要 <strong>${gb} GB</strong><br><span class="small">每天约 ${mb} MB</span>` }
  : { title: "Travel Data Helper", where: "Destination", days: "Days", use: "How you use your phone", go: (n) => `See eSIM plans for ${n}`, phone: "Does my phone support eSIM?", notify: "Remind me in a new time zone", note: "Estimate from published carrier averages, plus 20% margin.", result: (gb, mb) => `About <strong>${gb} GB</strong><br><span class="small">≈ ${mb} MB per day</span>` };
const USE = { light: zh ? "轻度：导航 + 聊天" : "Light: maps + messaging", medium: zh ? "中度：再刷点社交、短视频" : "Medium: + social, short videos", heavy: zh ? "重度：天天看视频" : "Heavy: daily video" };

const $ = (id) => document.getElementById(id);
for (const k of ["title", "where", "days", "use", "notify", "note"]) $("t-" + k).textContent = T[k];
$("where").innerHTML = DEST.map((d) => `<option value="${d}">${name(d)}</option>`).join("");
$("use").innerHTML = Object.entries(USE).map(([k, v]) => `<option value="${k}"${k === "medium" ? " selected" : ""}>${v}</option>`).join("");
$("phone").textContent = T.phone;
$("phone").href = siteUrl("/guide/phone-esim-check/", "popup_phone");

const saved = await chrome.storage.local.get(["where", "days", "use", "off"]);
if (saved.where) $("where").value = saved.where;
if (saved.days) $("days").value = saved.days;
if (saved.use) $("use").value = saved.use;
$("notify").checked = !saved.off;

function render() {
  const d = $("where").value;
  const days = Math.min(180, Math.max(1, Number($("days").value) || 7));
  const r = estimate(usage, { days, preset: $("use").value });
  $("result").innerHTML = T.result(r.needGb, r.mbPerDay);
  $("go").textContent = T.go(name(d));
  $("go").href = siteUrl(`/esim/${d}/`, "popup_plans");
  chrome.storage.local.set({ where: d, days, use: $("use").value });
}
for (const id of ["where", "days", "use"]) $(id).addEventListener("input", render);
$("notify").addEventListener("change", () => chrome.storage.local.set({ off: !$("notify").checked }));
render();
