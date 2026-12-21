#!/usr/bin/env node
// esim-travel iphone <model-id> [region]     e.g. esim-travel iphone 15pro cn
// esim-travel android <brand> <model> [region]
// esim-travel data <days> [light|medium|heavy] [people]
import { iphone, android, tripData, phones } from "./index.js";

const [cmd, ...a] = process.argv.slice(2);
const say = (r) => console.log(JSON.stringify(r, null, 2));
if (cmd === "iphone") say(iphone({ modelId: a[0], region: a[1] || "unknown" }));
else if (cmd === "android") say(android({ brand: a[0], model: a[1] || "", region: a[2] || "unknown" }));
else if (cmd === "data") {
  const r = tripData({ days: Number(a[0]) || 7, preset: a[1] || "medium", people: Number(a[2]) || 1 });
  console.log(`About ${r.needGb} GB for ${a[0] || 7} days (${r.mbPerDay} MB/day, +20% margin). Estimate from published carrier averages.`);
} else if (cmd === "models") console.log(phones.iphone.models.map((m) => `${m.id}\t${m.name}`).join("\n"));
else console.log("usage: esim-travel iphone <model-id> [region] | android <brand> <model> [region] | data <days> [light|medium|heavy] [people] | models");
