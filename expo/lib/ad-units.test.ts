import { expect, test } from "bun:test";

import { bannerUnitId, demoBannerUnits } from "./ad-units";

const own = { android: "ca-app-pub-1111111111111111/2222222222", ios: "ca-app-pub-1111111111111111/3333333333" };

test("demo ads are used until the owner's ad unit is set", () => {
  expect(bannerUnitId("android", false, { android: "", ios: "" })).toBe(demoBannerUnits.android);
});

test("development builds never request real ads", () => {
  expect(bannerUnitId("ios", true, own)).toBe(demoBannerUnits.ios);
});

test("a released app with the owner's unit requests real ads", () => {
  expect(bannerUnitId("android", false, own)).toBe(own.android);
});
