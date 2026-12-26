import React from 'react';
import { Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { Announcement } from '@/api/announcementQueries';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { useShownAnnouncements } from '@/features/announcements/hooks/useShownAnnouncements';
import { useAnnouncementStore } from '@/features/announcements/stores/useAnnouncementStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { openBrowser } from '@/lib/share';
import { calendarDate, withoutScheme } from '@/utils/format';
import { fadeOut, motionStyles } from '@/utils/motion';
import { isTV, TV_SNAP_CENTER } from '@/utils/tv';

/** One announcement. TV has no browser to open its link, so there the address is written out to type elsewhere */
export const AnnouncementCard = ({
  announcement: { title, body, date, level, link },
  onDismiss,
}: {
  announcement: Announcement;
  onDismiss?: () => void;
}) => {
  const theme = useCurrentTheme();
  const warning = level === 'warning';
  const opensLink = !!link && !isTV;
  return (
    <View testID="announcement-card" className="gap-3 rounded-3xl bg-surface p-4">
      <View className="flex-row gap-3">
        <IoniconsIcon
          name={warning ? 'alert-circle-outline' : 'megaphone-outline'}
          size={24}
          color={warning ? theme.warning : theme.accent}
        />
        <View className="flex-1 gap-1">
          <Text className="text-[17px] font-semibold text-foreground">{title}</Text>
          <Text className="text-sm leading-5 text-muted">{body}</Text>
          {isTV && link && <Text className="text-sm text-muted">{`${link.label}: ${withoutScheme(link.url)}`}</Text>}
          <Text className="text-xs text-subtle">{calendarDate(date)}</Text>
        </View>
      </View>
      {(opensLink || onDismiss) && (
        <View className="flex-row justify-end gap-2">
          {opensLink && (
            <Button testID="announcement-card-link" variant="ghost" onPress={() => void openBrowser(link.url)}>
              <Button.Label className="text-accent">{link.label}</Button.Label>
            </Button>
          )}
          {onDismiss && (
            <Button testID="announcement-card-dismiss" variant="ghost" onPress={onDismiss}>
              <Button.Label className="text-accent">Dismiss</Button.Label>
            </Button>
          )}
        </View>
      )}
    </View>
  );
};

/** Home's card: the newest unread announcement */
export const HomeAnnouncement = () => {
  const { unread } = useShownAnnouncements();
  const reducedMotion = useReducedMotion();
  const newest = unread[0];
  if (!newest) return null;
  return (
    <Animated.View
      key={newest.id}
      testID="home-announcement"
      exiting={fadeOut}
      scrollSnapAlign={TV_SNAP_CENTER}
      className="mx-3"
      style={reducedMotion ? undefined : motionStyles.fadeIn}>
      <AnnouncementCard announcement={newest} onDismiss={() => useAnnouncementStore.getState().markSeen([newest.id])} />
    </Animated.View>
  );
};
