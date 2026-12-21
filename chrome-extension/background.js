// 出国提醒：装插件时记下「家里」的时区；之后每小时看一次电脑的时区，变了（而且这个时区还没提醒过）就弹一条通知。
// 只读浏览器自己的时区，不读位置、不联网、不上传任何东西。
import { lang, siteUrl } from "./shared.js";

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") await chrome.storage.local.set({ homeTz: tz(), told: [] });
  chrome.alarms.create("tz", { periodInMinutes: 60 });
});
chrome.runtime.onStartup.addListener(check);
chrome.alarms.onAlarm.addListener((a) => a.name === "tz" && check());

async function check() {
  const { homeTz, told = [], off } = await chrome.storage.local.get(["homeTz", "told", "off"]);
  const now = tz();
  if (off || !homeTz || now === homeTz || told.includes(now)) return;
  await chrome.storage.local.set({ told: [...told, now].slice(-20) });
  const zh = lang() === "zh";
  chrome.notifications.create("tz:" + now, {
    type: "basic",
    iconUrl: "icons/icon-128.png",
    title: zh ? `到新时区了：${now}` : `New time zone: ${now}`,
    message: zh ? "手机在这里能上网吗？点这里估一下要多少流量、看当地 eSIM。" : "Is your phone online here? Click to estimate your data and see local eSIMs.",
    priority: 1,
  });
}

chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith("tz:")) chrome.tabs.create({ url: siteUrl("/", "timezone_notice") });
});
