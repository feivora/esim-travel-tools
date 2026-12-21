import test from "node:test";
import assert from "node:assert/strict";
import { iphone, tripData, phones } from "./index.js";

test("every iPhone model id gives a verdict", () => {
  for (const m of phones.iphone.models) assert.ok(["yes", "yes_after_departure", "no", "check"].includes(iphone({ modelId: m.id, region: "eu" }).verdict), m.id);
});
test("trip data grows with days", () => {
  assert.ok(tripData({ days: 14 }).needGb > tripData({ days: 7 }).needGb);
});
