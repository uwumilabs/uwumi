import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SystemBars } from 'react-native-edge-to-edge';
import type { IMangaChapter } from 'react-native-consumet';
import { IoniconsIcon } from '@/components/ui/Icons';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { RippleButton } from '@/components/ui/ui-primitives';
import { chapterLabel } from '@/features/reader/pages';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

interface ReaderHeaderProps {
  /** The pages are on screen. Until then the header stays, for its back button */
  ready: boolean;
  series?: string;
  chapters: IMangaChapter[];
  /** The chapter the reader opened, until a page of one shows */
  openedChapterId: string;
}

const ReaderTitle = ({ series, chapter }: { series?: string; chapter: string }) => (
  <View className={Platform.OS === 'ios' ? 'items-center' : undefined}>
    {!!series && (
      <Text className="text-xs text-foreground/80" numberOfLines={1}>
        {series}
      </Text>
    )}
    <Text className="text-base font-bold text-foreground" numberOfLines={1}>
      {chapter}
    </Text>
  </View>
);

/**
 * The menu's top half: the native header, see-through over the pages with a shade behind it, naming the series and
 * the chapter on screen, with the reader settings. It hides with the system bars, as Mihon's does, and takes no room
 * from the pages, so showing it moves nothing.
 */
export const ReaderHeader = ({ ready, series, chapters, openedChapterId }: ReaderHeaderProps) => {
  const theme = useCurrentTheme();
  const menu = useReaderStore((state) => state.menu);
  const shownId = useReaderStore((state) => state.chapterId);
  const setSettingsOpen = useReaderStore((state) => state.setSettingsOpen);
  const shown = menu || !ready;
  const chapter = chapters.find(({ id }) => id === (shownId || openedChapterId));
  const label = chapter ? chapterLabel(chapter) : '';
  const shade = theme.screenBackground;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: shown,
          // iOS hides the status bar per screen
          statusBarHidden: !shown,
          statusBarAnimation: 'fade',
          headerTitleAlign: Platform.OS === 'ios' ? 'center' : 'left',
          headerTitle: () => <ReaderTitle series={series} chapter={label} />,
          headerBackground: () => (
            <LinearGradient colors={[`${shade}d9`, `${shade}00`]} style={StyleSheet.absoluteFill} />
          ),
          headerRight: ready
            ? () => (
                <RippleButton
                  testID="reader-settings"
                  tvFocus="fill"
                  accessibilityLabel="Reader settings"
                  onPress={() => setSettingsOpen(true)}>
                  <IoniconsIcon name="options-outline" size={22} color={theme.foreground} />
                </RippleButton>
              )
            : undefined,
        }}
      />
      <StatusBar animated hidden={!shown} style={theme.isDark ? 'light' : 'dark'} />
      <SystemBars hidden={!shown} />
    </>
  );
};
