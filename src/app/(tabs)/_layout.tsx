import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { hexToRGB } from '@/utils/format';
import { isTV } from '@/utils/tv';
import { TVTabs } from '@/components/navigation/TVTabs';
import { TABS } from '@/components/navigation/homeTabs';
import { useMoreBadges } from '@/features/more/components/More';

export const unstable_settings = {
  anchor: 'index',
};

export default function TabLayout() {
  const currentTheme = useCurrentTheme();
  const moreBadges = useMoreBadges();
  const more = Object.values(moreBadges).reduce((sum, count) => sum + count, 0);

  // TV's rail has Settings of its own, so its count goes there rather than on More
  if (isTV) return <TVTabs badges={{ more: more - moreBadges.settings }} settingsBadge={moreBadges.settings} />;
  const badges: Partial<Record<string, number>> = { more };

  return (
    <NativeTabs
      backBehavior="initialRoute"
      backgroundColor={currentTheme.railBackground}
      indicatorColor={currentTheme?.default}
      rippleColor={hexToRGB(currentTheme?.accent, 0.5)}
      labelStyle={{ fontSize: 13, fontWeight: '700', color: currentTheme?.foreground }}
      iconColor={currentTheme?.foreground}
      badgeBackgroundColor={currentTheme.danger}
      badgeTextColor={currentTheme.dangerForeground}
      labelVisibilityMode="labeled">
      {TABS.map(({ name, label, icon, testID }) => (
        <NativeTabs.Trigger key={name} name={name} testID={testID}>
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={icon} />
          {/* Android draws a badge without text as a dot unless it's hidden, and doesn't hide one with text: a zero
              needs both */}
          <NativeTabs.Trigger.Badge hidden={!badges[name]}>
            {badges[name] ? String(badges[name]) : undefined}
          </NativeTabs.Trigger.Badge>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
