# Project rules

- The product is the Expo phone app under `expo/`, shipped to Android, iPhone and its web build. Why: the user asked for all platforms.
- Scripture text ships inside the app as one JSON file per book and translation under `expo/assets/bible/<VERSION>/NN.json`, loaded lazily through `expo/lib/bible-load.ts`. Why: reading and search must work offline, and no screen may hold verse text of its own.
- Never edit, paraphrase or generate verse text; add a translation only as a complete, sourced set with its rights recorded in `expo/app/about.tsx`. Why: accuracy and distribution rights.
- Content files (`expo/lib/content.ts`) hold references only; prayers and reflections are app-written and labelled as not scripture wherever shown.
- Reader state lives in `expo/lib/store.tsx` (AsyncStorage, written on every change). Cloud sync must merge into this shape rather than replace it.
- New native modules load through `expo/lib/native.ts` behind an availability check.

- AdMob loads only through `expo/lib/ads.ts` (with its `ads.web.ts` twin, since the package cannot bundle for web); unit IDs live in `expo/lib/ad-units.ts` and app IDs in the plugin entry of `expo/app.json`. Why: the package crashes shells without it and breaks the web bundle.
- Ads stay out of the reader (`expo/app/read.tsx`). Why: scripture reading is kept uninterrupted.
