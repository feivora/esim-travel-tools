// 插件里共用的：语言、去网站的链接（带 utm，网站来源记录认得出是哪家浏览器的插件来的）
export const ORIGIN = "https://esim.feivora.com";
export const pickLang = (ui) => (/^zh/i.test(ui) ? "zh" : /^es/i.test(ui) ? "es" : "en");
export const lang = () => pickLang(chrome.i18n?.getUILanguage?.() || navigator.language);
export const LOCALE = { zh: "zh-CN", en: "en", es: "es" };
export const PREFIX = { zh: "", en: "/en", es: "/es" };
// 火狐插件自己的地址是 moz-extension://；Edge 的 UA 带 Edg/
const source = () => (chrome.runtime.getURL("").startsWith("moz-extension") ? "firefox_ext" : /\bEdg\//.test(navigator.userAgent) ? "edge_ext" : "chrome_ext");
export const siteUrl = (path, content) =>
  `${ORIGIN}${PREFIX[lang()]}${path}?` +
  new URLSearchParams({ utm_source: source(), utm_medium: "extension", utm_campaign: "travel_data_helper", utm_content: content }).toString();
