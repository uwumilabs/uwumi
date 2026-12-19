import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { cn } from '@/components/ui/heroui';
import type { DnsTest } from '@/features/network/hooks/useDnsTest';
import { motionStyles } from '@/utils/motion';

interface DnsTestStatusProps {
  test: DnsTest;
  /** The server's name for the messages: "Cloudflare", "1.1.1.1" */
  name: string;
  system: boolean;
  /** TV's larger type */
  large?: boolean;
}

/** A test's result as one line, in words as well as colour; the raw error waits behind Details */
export const DnsTestStatus = ({ test, name, system, large }: DnsTestStatusProps) => {
  const theme = useCurrentTheme();
  const [showDetail, setShowDetail] = useState(false);
  const reducedMotion = useReducedMotion();
  const text = large ? 'text-lg' : 'text-[13px] leading-[18px]';
  const icon = large ? 22 : 16;

  let line: React.ReactNode;
  switch (test.state) {
    case 'idle':
      return null;
    case 'checking':
      line = (
        <HUXStack className="items-center gap-1.5" accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={theme.accent} />
          <Text className={cn(text, 'text-muted')}>Checking {name}…</Text>
        </HUXStack>
      );
      break;
    case 'works':
      line = (
        <HUXStack className="items-center gap-1.5" accessibilityLiveRegion="polite">
          <IoniconsIcon name="checkmark-circle-outline" size={icon} color={theme.success} />
          <Text className={cn(text, 'text-success')}>Works · {test.ms} ms</Text>
        </HUXStack>
      );
      break;
    case 'failed':
      line = (
        <HUYStack className="gap-1" accessibilityLiveRegion="polite">
          <HUXStack className="items-start gap-1.5">
            <IoniconsIcon name="alert-circle-outline" size={icon} color={theme.danger} style={{ marginTop: 1 }} />
            <Text className={cn(text, 'flex-1 text-danger')}>
              {system ? "Couldn't look up movie and show info." : `Couldn't reach ${name}.`}
            </Text>
          </HUXStack>
          <Text className={cn(text, 'text-muted')}>
            {system
              ? 'Your network may be blocking it. Try an encrypted server.'
              : "uwumi will use your network's DNS. Test again, or pick another server."}
          </Text>
          {showDetail ? (
            <Text selectable className={cn(large ? 'text-base' : 'text-xs', 'text-subtle')} numberOfLines={3}>
              {test.detail}
            </Text>
          ) : (
            <Pressable
              testID="network-test-details"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setShowDetail(true)}
              className="self-start py-1">
              <Text className={cn(text, 'font-semibold text-accent')}>Details</Text>
            </Pressable>
          )}
        </HUYStack>
      );
      break;
  }
  return (
    // Keyed by the state, so each result fades in rather than changing in place
    <Animated.View key={test.state} style={reducedMotion ? undefined : motionStyles.fadeIn}>
      {line}
    </Animated.View>
  );
};
