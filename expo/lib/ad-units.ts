// The AdMob ad units this app shows. Fill in the owner's own unit IDs from the AdMob console;
// while one is empty, Google's public demo unit is used so no real ad is ever requested by mistake.
export type AdPlatform = "ios" | "android";

export const bannerUnits: Record<AdPlatform, string> = {
  android: "ca-app-pub-5677907919465903/6560605383",
  ios: "",
};

/** Google's demo banner units: always fill, never earn, safe to tap. */
export const demoBannerUnits: Record<AdPlatform, string> = {
  android: "ca-app-pub-3940256099942544/9214589741",
  ios: "ca-app-pub-3940256099942544/2435281174",
};

/** The banner unit to request: the demo unit in development builds and until the owner's unit is set. */
export function bannerUnitId(platform: AdPlatform, development: boolean, units: Record<AdPlatform, string> = bannerUnits): string {
  const own = units[platform].trim();
  return development || !own ? demoBannerUnits[platform] : own;
}
