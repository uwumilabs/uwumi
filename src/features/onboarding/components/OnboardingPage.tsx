import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useContext, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { hexToRGB } from '@/utils/format';
import { focusOnMount } from '@/utils/tv';
import type { SceneId, SceneStates } from './OnboardingArt';

/** How a page moves the setup along, and what it tells the illustration */
export interface Flow {
  next: () => void;
  goTo: (step: SceneId) => void;
  setScene: (states: SceneStates) => void;
  /** Setup is done or skipped: it closes */
  finish: () => void;
}

/** Where a page's text starts (below the header and the illustration on phones) and how wide a page is */
// TV: room beside the content for the focus ring (and a focused button's growth), which the scroll view would clip
const RING_ROOM = 12;
// Phones: the fade at the top of a page's scroll area, under the illustration
const EDGE = 16;

export const PageLayoutContext = createContext({ top: 0, width: 0, tv: false });

export interface PageAction {
  testID: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}

/**
 * One setup page: its title and text, what it asks, and its buttons at the bottom. On a phone the illustration above
 * it belongs to the whole setup, so the page leaves room for it; on TV it sits beside the page.
 */
export const OnboardingPage = ({
  testID,
  title,
  body,
  primary,
  secondary,
  children,
}: {
  testID: string;
  title: string;
  body?: string;
  primary?: PageAction;
  secondary?: PageAction;
  children?: React.ReactNode;
}) => {
  const { top, width, tv } = useContext(PageLayoutContext);
  const [heights, setHeights] = useState({ view: 0, content: 0 });
  const insets = useSafeAreaInsets();
  const theme = useCurrentTheme();
  const padding = tv ? RING_ROOM : 24;

  const secondaryButton = secondary && (
    <Button
      testID={secondary.testID}
      variant="ghost"
      size={tv ? 'lg' : 'md'}
      isDisabled={secondary.disabled}
      onPress={secondary.onPress}>
      <Button.Label className="text-accent">{secondary.label}</Button.Label>
    </Button>
  );
  const primaryButton = primary && (
    <Button
      testID={primary.testID}
      size="lg"
      ref={tv ? focusOnMount : undefined}
      isDisabled={primary.disabled || primary.busy}
      onPress={primary.onPress}>
      {primary.busy && <ActivityIndicator color={theme.accentForeground} />}
      <Button.Label>{primary.label}</Button.Label>
    </Button>
  );

  const scroll = (
    <ScrollView
      style={tv ? { flexGrow: 0, flexShrink: 1, marginHorizontal: -RING_ROOM } : { flex: 1 }}
      contentContainerStyle={{
        paddingTop: tv ? top : EDGE,
        paddingHorizontal: padding,
        paddingBottom: tv ? RING_ROOM : 24,
        gap: tv ? 14 : 10,
      }}
      keyboardShouldPersistTaps="handled"
      onLayout={tv ? (event) => setHeights((h) => ({ ...h, view: event.nativeEvent.layout.height })) : undefined}
      onContentSizeChange={tv ? (_, content) => setHeights((h) => ({ ...h, content })) : undefined}
      // Android leaves this much room as the focus scrolls a row in, so its ring shows, and fades a cut edge. Only on
      // a page that scrolls: Android also fades one that overflows by a rounding pixel
      fadingEdgeLength={tv && heights.content > heights.view + 2 ? RING_ROOM * 2 : 0}
      showsVerticalScrollIndicator={false}>
      <Text
        accessibilityRole="header"
        className={
          tv
            ? 'text-4xl font-bold leading-[44px] text-foreground'
            : 'text-[28px] font-bold leading-[34px] text-foreground'
        }>
        {title}
      </Text>
      {!!body && (
        <Text className={tv ? 'text-lg leading-7 text-muted' : 'text-[15px] leading-[22px] text-muted'}>{body}</Text>
      )}
      {!!children && <View className={tv ? 'mt-4 gap-4' : 'mt-3 gap-3'}>{children}</View>}
    </ScrollView>
  );
  const clear = hexToRGB(theme.screenBackground, 0);

  return (
    // TV: the page takes its content's height up to its column's, so a short page sits centred with its buttons under
    // it, and a long one scrolls above buttons that stay in view
    <View testID={testID} style={tv ? { width, flexShrink: 1 } : { width, flex: 1 }}>
      {tv ? (
        scroll
      ) : (
        // Phones: the scroll area starts under the illustration, which floats over the pager, so a page that scrolls
        // never slides under it; its edges fade
        <View style={{ flex: 1, marginTop: top - EDGE }}>
          {scroll}
          <LinearGradient
            pointerEvents="none"
            colors={[theme.screenBackground, clear]}
            style={[styles.edge, { top: 0 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[clear, theme.screenBackground]}
            style={[styles.edge, { bottom: 0 }]}
          />
        </View>
      )}
      {tv ? (
        <View className="flex-row gap-6 pt-5">
          {primaryButton}
          {secondaryButton}
        </View>
      ) : (
        <View style={{ paddingHorizontal: padding, paddingTop: 4, paddingBottom: insets.bottom + 16, gap: 4 }}>
          {secondaryButton}
          {primaryButton}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, height: EDGE },
});

/** A rounded card of rows, the setup's lists */
export const SetupCard = ({ children }: { children: React.ReactNode }) => (
  <View className="overflow-hidden rounded-[20px] bg-surface">{children}</View>
);

/** A row of a SetupCard: a tick or icon, what it is, and a value */
export const SetupRow = ({
  icon,
  label,
  value,
  last,
}: {
  icon?: React.ReactNode;
  label: string;
  value?: string;
  last?: boolean;
}) => {
  const theme = useCurrentTheme();
  return (
    <View
      className="min-h-[54px] flex-row items-center gap-3.5 px-4 py-2"
      style={last ? undefined : { borderBottomWidth: 1, borderBottomColor: theme.separator }}>
      {icon}
      <Text className="flex-1 text-base text-foreground">{label}</Text>
      {!!value && <Text className="text-sm text-muted">{value}</Text>}
    </View>
  );
};
