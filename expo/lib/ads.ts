// Google AdMob. The package is native-only and absent from older phone shells, so it loads behind a check.
import type * as AdsModule from "react-native-google-mobile-ads";
import { useEffect, useState } from "react";
import { Platform, TurboModuleRegistry } from "react-native";

import { type AdPlatform, bannerUnitId } from "./ad-units";

export const Ads: typeof AdsModule | null = TurboModuleRegistry?.get("RNGoogleMobileAdsModule") ? require("react-native-google-mobile-ads") : null;

export const bannerUnit = Platform.OS === "ios" || Platform.OS === "android" ? bannerUnitId(Platform.OS as AdPlatform, __DEV__) : "";

let starting: Promise<boolean> | null = null;

/** Asks for ad consent where the law requires it, then starts the ads SDK. Resolves true when ads may be requested. */
function startAds(): Promise<boolean> {
  if (!Ads) return Promise.resolve(false);
  const ads = Ads;
  starting ??= (async () => {
    let allowed = true;
    try {
      const consent = await ads.AdsConsent.gatherConsent();
      allowed = consent.canRequestAds;
    } catch {
      // No answer from the consent service (offline): fall back to what was stored last time.
      try {
        allowed = (await ads.AdsConsent.getConsentInfo()).canRequestAds;
      } catch {
        allowed = false;
      }
    }
    if (!allowed) return false;
    await ads.default().initialize();
    return true;
  })().catch(() => false);
  return starting;
}

/** True once consent is settled and the ads SDK is ready. */
export function useAdsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    startAds().then((ok) => {
      if (live) setReady(ok);
    });
    return () => {
      live = false;
    };
  }, []);
  return ready;
}
