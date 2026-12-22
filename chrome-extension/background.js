// 出国提醒（默认关，用户在弹窗里勾上才有）：勾上时弹窗记下「家里」的时区；之后每小时看一次电脑的时区，
// 变了（而且这个时区还没提醒过）就弹一条通知。只读浏览器自己的时区，不读位置、不联网、不上传任何东西。
import { lang, siteUrl } from "./shared.js";

const T = {
  zh: { title: (z) => `到新时区了：${z}`, message: "手机在这里能上网吗？点这里看当地 eSIM。" },
  en: { title: (z) => `New time zone: ${z}`, message: "Is your phone online here? Click to see local eSIMs." },
  es: { title: (z) => `Nueva zona horaria: ${z}`, message: "¿Tienes datos en el móvil aquí? Haz clic para ver eSIM locales." },
};

chrome.runtime.onInstalled.addListener(schedule);
chrome.runtime.onStartup.addListener(async () => {
  await schedule(); // 火狐重开浏览器后闹钟不留，要重设
  await check();
});
chrome.storage.onChanged.addListener((c) => c.remind && schedule());
chrome.alarms.onAlarm.addListener((a) => a.name === "tz" && check());

async function schedule() {
  const { remind } = await chrome.storage.local.get("remind");
  if (remind) await chrome.alarms.create("tz", { periodInMinutes: 60 });
  else await chrome.alarms.clear("tz");
}

async function check() {
  const { homeTz, told = [], remind } = await chrome.storage.local.get(["homeTz", "told", "remind"]);
  const now = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!remind || !homeTz || now === homeTz || told.includes(now)) return;
  await chrome.storage.local.set({ told: [...told, now].slice(-20) });
  const t = T[lang()];
  await chrome.notifications.create("tz:" + now, { type: "basic", iconUrl: chrome.runtime.getURL("icons/icon-128.png"), title: t.title(now), message: t.message });
}

chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith("tz:")) chrome.tabs.create({ url: siteUrl("/", "timezone_notice") });
});
