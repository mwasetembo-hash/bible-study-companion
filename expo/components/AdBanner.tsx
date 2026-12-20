import { useState } from "react";
import { Platform, Text, View } from "react-native";

import { Ads, bannerUnit, useAdsReady } from "@/lib/ads";
import { cn } from "@/lib/utils";

/** One AdMob banner in the flow of a screen. The slot keeps its height while empty; the website shows no ads. */
export function AdBanner({ className }: { className?: string }) {
  const ready = useAdsReady();
  const [failed, setFailed] = useState(false);
  if (Platform.OS === "web") return null;
  return (
    <View className={cn("mx-margin mt-group items-center", className)}>
      <Text className="mb-inline text-[11px] uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
        Advertisement
      </Text>
      <View className="w-full items-center justify-center" style={{ minHeight: 60 }}>
        {Ads && ready && !failed ? (
          <Ads.BannerAd unitId={bannerUnit} size={Ads.BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={() => setFailed(true)} />
        ) : null}
      </View>
    </View>
  );
}
