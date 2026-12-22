import { Stack } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, openRef } from "@/components/bible/Parts";
import { type BibleBook, chapterKey, extraBooks, type Ref } from "@/lib/bible";
import { useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Writings people look for by name that sit inside one of the books below. References only. */
const inside: { name: string; where: string; at: Ref }[] = [
  { name: "Additions to Esther", where: "Esther (Greek)", at: { book: 103, chapter: 1 } },
  { name: "Letter of Jeremiah", where: "Baruch 6", at: { book: 106, chapter: 6 } },
  { name: "Prayer of Azariah", where: "Daniel (Greek) 3:24", at: { book: 115, chapter: 3, verse: 24 } },
  { name: "Song of the Three Holy Children", where: "Daniel (Greek) 3:51", at: { book: 115, chapter: 3, verse: 51 } },
  { name: "Susanna", where: "Daniel (Greek) 13", at: { book: 115, chapter: 13 } },
  { name: "Bel and the Dragon", where: "Daniel (Greek) 14", at: { book: 115, chapter: 14 } },
];

const waiting = ["2 Enoch", "3 Enoch", "Jubilees", "The Book of Adam and Eve", "The Book of Jasher", "The Apocalypse of Abraham", "The Testaments of the Twelve Patriarchs"];

export default function MoreBooksScreen() {
  const { state } = useBible();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<number | null>(extraBooks.some((b) => b.number === state.book) ? state.book : null);
  const done = useMemo(() => new Set(state.completed), [state.completed]);

  const renderItem = ({ item }: { item: BibleBook }) => {
    const expanded = open === item.number;
    const read = Array.from({ length: item.chapterCount }, (_, i) => done.has(chapterKey(item.number, i + 1))).filter(Boolean).length;
    return (
      <View className="mx-margin">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${item.name}, ${item.chapterCount} ${item.chapterCount === 1 ? "chapter" : "chapters"}`}
          onPress={() => setOpen(expanded ? null : item.number)}
          className="min-h-[56px] flex-row items-center gap-item border-b-hairline border-border active:opacity-60"
        >
          <Text className="flex-1 text-foreground" style={{ fontFamily: fonts.serifMedium, fontSize: 21, lineHeight: 26 }}>
            {item.name}
          </Text>
          <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {read > 0 ? `${read}/${item.chapterCount}` : `${item.chapterCount} ch`}
          </Text>
          <Icon name={expanded ? "chevron.up" : "chevron.down"} size={18} color={c.mutedForeground} />
        </Pressable>
        {expanded ? (
          <View className="flex-row flex-wrap gap-stack py-item">
            {Array.from({ length: item.chapterCount }, (_, i) => i + 1).map((chapter) => {
              const isRead = done.has(chapterKey(item.number, chapter));
              const here = state.book === item.number && state.chapter === chapter;
              return (
                <Pressable
                  key={chapter}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name} chapter ${chapter}${isRead ? ", read" : ""}`}
                  onPress={() => openRef({ book: item.number, chapter })}
                  className={cn(
                    "min-h-[48px] min-w-[48px] items-center justify-center rounded-control active:opacity-60",
                    here ? "bg-primary" : isRead ? "bg-accent/20" : "bg-secondary",
                  )}
                >
                  <Text className={cn("text-[17px] font-medium", here ? "text-primary-foreground" : "text-foreground")} style={{ fontVariant: ["tabular-nums"] }}>
                    {chapter}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      data={extraBooks}
      extraData={[open, state.completed.length, state.book, state.chapter]}
      keyExtractor={(b) => String(b.number)}
      renderItem={renderItem}
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      ListHeaderComponent={
        <View className="px-margin pb-item pt-inset">
          <Stack.Screen
            options={{
              headerShown: true,
              title: "Removed & Forgotten Books",
              headerShadowVisible: false,
              headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
              headerTintColor: c.foreground,
            }}
          />
          <Text className="text-[15px] leading-[22px] text-muted-foreground">
            Ancient books left out of most Protestant Bibles. Some churches hold some of them as Scripture; others, such as 1 Enoch, stand outside
            most canons. Each is complete and unedited.
          </Text>
        </View>
      }
      ListFooterComponent={
        <View className="px-margin">
          <Text className="mt-group text-[13px] font-semibold uppercase text-accent" style={{ letterSpacing: 0.8 }}>
            Found inside these books
          </Text>
          {inside.map((s) => (
            <Pressable
              key={s.name}
              accessibilityRole="button"
              accessibilityLabel={`${s.name}, ${s.where}`}
              onPress={() => openRef(s.at)}
              className="min-h-[56px] flex-row items-center gap-item border-b-hairline border-border active:opacity-60"
            >
              <Text className="flex-1 text-foreground" style={{ fontFamily: fonts.serifMedium, fontSize: 19, lineHeight: 24 }}>
                {s.name}
              </Text>
              <Text className="text-[13px] text-muted-foreground">{s.where}</Text>
              <Icon name="chevron.right" size={18} color={c.mutedForeground} />
            </Pressable>
          ))}
          <Text className="mt-group text-[13px] font-semibold uppercase text-accent" style={{ letterSpacing: 0.8 }}>
            Not added yet
          </Text>
          <Text className="mt-stack text-[15px] leading-[22px] text-muted-foreground">
            {waiting.join(", ")}. Each will be added once a complete, freely usable translation has been checked verse by verse.
          </Text>
        </View>
      }
    />
  );
}
