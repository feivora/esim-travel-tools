// 插件里共用的：语言、去网站的链接（带 utm，网站来源记录认得出是插件来的）
export const ORIGIN = "https://esim.feivora.com";
export const lang = () => (/^zh/i.test(chrome.i18n?.getUILanguage?.() || navigator.language) ? "zh" : "en");
export const siteUrl = (path, content) =>
  `${ORIGIN}${lang() === "en" ? "/en" : ""}${path}?` +
  new URLSearchParams({ utm_source: "chrome_ext", utm_medium: "extension", utm_campaign: "travel_data_helper", utm_content: content }).toString();
