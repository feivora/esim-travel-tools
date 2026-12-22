# esim-travel-tools

Two small questions every traveller asks before buying a travel eSIM, answered with sourced data and no dependencies:

1. **Does my phone support eSIM?** iPhone (by model and where it was bought, or by its A-number) and common Android phones. Only what the makers' official pages say; anything they don't list returns `check` instead of a guess.
2. **How much mobile data will my trip need?** Hours per day of maps, browsing, social, video, calls → GB for the trip, from published carrier averages (+20% margin).

This is the same code that runs the free tools on [esim.feivora.com](https://esim.feivora.com/guide/phone-esim-check/). MIT licensed.

## Use

```js
import { iphone, android, tripData } from "./index.js"; // from a clone, inside esim-travel-tools/

iphone({ modelId: "15pro", region: "cn" });   // { verdict: "no", ... }  mainland-China iPhone 15 Pro is dual nano-SIM
iphone({ modelId: "15pro", region: "eu" });   // { verdict: "yes", ... }
iphone({ aNumber: "A3092" });                 // decide by the model number (Settings → General → About)
android({ brand: "samsung", model: "S24" });
tripData({ days: 10, preset: "medium" });     // { needGb: 8.2, mbPerDay: 699, ... }
```

CLI:

```
git clone https://github.com/feivora/esim-travel-tools
cd esim-travel-tools/esim-travel-tools
node cli.js data 10 medium
node cli.js iphone 15pro cn
node cli.js models
```

Verdicts: `yes`, `yes_after_departure` (China-model iPhones with eSIM: install only after leaving mainland China), `no`, `check` (look for "Add eSIM" in settings or dial `*#06#` for an EID).

## Data

- `lib/phones.json`: every rule carries its source URL and the date it was checked (Apple, Samsung, Google support pages).
- `lib/data-usage.json`: MB per hour per activity, with sources (Netflix help centre, StarHub, Lowi, One NZ, Vodafone UK).

Found something out of date? Open an issue with the official page that says otherwise.

## 中文

出国前两个问题：手机能不能用旅行 eSIM、这趟要多少流量。数据只取官方页面，每条带出处；官方没写的返回 `check`（让你看设置或拨 *#06#），不凭印象下结论。网页版：<https://esim.feivora.com/guide/phone-esim-check/>。
