// The website shows no ads: AdMob serves only inside the installed Android and iPhone apps.
import type * as AdsModule from "react-native-google-mobile-ads";

export const Ads: typeof AdsModule | null = null;
export const bannerUnit = "";

export function useAdsReady(): boolean {
  return false;
}
