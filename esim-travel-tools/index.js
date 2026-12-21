// esim-travel-tools: phone eSIM compatibility + trip data estimate.
// The functions in lib/ are the same code that runs on https://esim.feivora.com (copied by opensource/sync.mjs).
import { readFileSync } from "node:fs";
import { checkIphone, checkAndroid, detectPhone } from "./lib/esimCheck.js";
import { estimate, recommend, mbPerDay } from "./lib/dataCalc.js";

const load = (f) => JSON.parse(readFileSync(new URL("./lib/" + f, import.meta.url), "utf8"));
export const phones = load("phones.json");
export const usage = load("data-usage.json");

/** Does this iPhone support eSIM? region: cn | hkmo | tw | us | jp | eu | au | other | unknown */
export const iphone = (opts) => checkIphone(phones, opts);
/** Does this Android phone support eSIM? brand: samsung | pixel | ... */
export const android = (opts) => checkAndroid(phones, opts);
/** How much data will a trip need? preset: light | medium | heavy, or hours: { maps: 1, short_video: 0.5, ... } per day */
export const tripData = (opts) => estimate(usage, opts);
export { detectPhone, recommend, mbPerDay };
