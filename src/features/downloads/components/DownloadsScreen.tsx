import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Stack, useRouter } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import { MenuDialog, type MenuAction } from '@/components/native/context-menu/MenuDialog';
import { MENU_ICONS } from '@/components/native/context-menu/menuIcons';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ThemedView } from '@/components/ui/ui-primitives';
import { showUndoToast } from '@/components/ui/UndoToast';
import { useDownloadGroups, useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { isTV } from '@/utils/tv';
import { DownloadList } from './DownloadList';
import { DownloadListTV } from './DownloadListTV';
import { StorageBar } from './StorageBar';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { motionStyles } from '@/utils/motion';

const plural = (n: number) => `${n} download${n === 1 ? '' : 's'}`;

const menuIcon = (name: keyof typeof MENU_ICONS) =>
  Platform.OS === 'ios' ? MENU_ICONS[name].ios : MENU_ICONS[name].android;

/**
 * A ⋯ button at the end of the native header, listing the screen's actions: UIKit's menu on iOS, Material's dropdown
 * on Android. TV shows the actions in the page instead: the header can't take the focus there.
 */
const HeaderMenu = ({ actions }: { actions: MenuAction[] }) => {
  const theme = useCurrentTheme();
  // Android's menu fills with the toolbar's background, which would also fill the ⋯ button without a container colour
  const colors =
    Platform.OS === 'android'
      ? { backgroundColor: theme.overlay, buttonContainerColor: 'transparent', tintColor: theme.foreground }
      : {};
  return (
    <Stack.Toolbar placement="right" {...colors}>
      <Stack.Toolbar.Menu icon={menuIcon('more')} accessibilityLabel="More actions">
        {actions.map((action) => (
          <Stack.Toolbar.MenuAction
            key={action.label}
            icon={menuIcon(action.icon)}
            destructive={action.destructive}
            onPress={action.onPress}>
            {action.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
};

/** Downloads by show, with the device's space; Clear completed and Clear all sit in the header's ⋯ menu */
export const DownloadsScreen = () => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const { toast } = useToast();
  const isInitialized = useDownloadStore((state) => state.isInitialized);
  // The list fades in only in place of the spinner, not as the screen opens on a list that's ready
  const [waited] = useState(!isInitialized);
  const reducedMotion = useReducedMotion();
  const groups = useDownloadGroups();
  const completed = useDownloadStore(
    useShallow((state) =>
      Object.values(state.downloads).flatMap(({ id, status }) => (status === 'completed' ? id : [])),
    ),
  );
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [clearCompletedOpen, setClearCompletedOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    useDownloadStore.getState().initialize();
  }, []);

  const clearCompleted = () =>
    showUndoToast(toast, `Cleared ${plural(completed.length)}`, useDownloadStore.getState().removeDownloads(completed));
  const menu: MenuAction[] = [
    ...(completed.length
      ? [
          {
            label: 'Clear completed',
            icon: 'check' as const,
            // A remote can't reach the toast's Undo, so TV asks first
            onPress: isTV ? () => setClearCompletedOpen(true) : clearCompleted,
          },
        ]
      : []),
    ...(groups.length
      ? [{ label: 'Clear all', icon: 'delete' as const, destructive: true, onPress: () => setClearAllOpen(true) }]
      : []),
  ];

  const header = isTV ? (
    <View className="flex-row items-center gap-6">
      <View className="flex-1">
        <StorageBar />
      </View>
      {menu.length > 0 && (
        <Button testID="downloads-menu" variant="outline" size="sm" onPress={() => setMenuOpen(true)}>
          <IoniconsIcon name="ellipsis-horizontal" size={18} />
          <Button.Label>Clear</Button.Label>
        </Button>
      )}
    </View>
  ) : (
    <StorageBar />
  );

  if (!isInitialized) {
    return (
      <ThemedView testID="downloads-screen">
        <View testID="downloads-loading" className="flex-1 items-center justify-center gap-4">
          <ActivityIndicator size="large" color={theme.muted} />
          <Text className="text-base text-muted">Getting your downloads…</Text>
        </View>
      </ThemedView>
    );
  }

  const List = isTV ? DownloadListTV : DownloadList;
  return (
    <ThemedView testID="downloads-screen">
      {!isTV && menu.length > 0 && <HeaderMenu actions={menu} />}
      <Animated.View className="flex-1" style={waited && !reducedMotion ? motionStyles.fadeIn : undefined}>
        <List groups={groups} header={header} onBrowse={() => router.navigate('/')} />
      </Animated.View>
      <ConfirmDialog
        testID="downloads-clear-all-dialog"
        open={clearAllOpen}
        onOpenChange={setClearAllOpen}
        title="Delete every download?"
        description="Running downloads stop, and every downloaded file is deleted from this device."
        confirmText="Delete all"
        onConfirm={async () => {
          await useDownloadStore.getState().clearAll();
          setClearAllOpen(false);
        }}
      />
      <ConfirmDialog
        testID="downloads-clear-completed-dialog"
        open={clearCompletedOpen}
        onOpenChange={setClearCompletedOpen}
        title={`Delete ${plural(completed.length)}?`}
        description="Every finished download is deleted from this device."
        confirmText="Delete"
        onConfirm={() => {
          setClearCompletedOpen(false);
          clearCompleted();
        }}
      />
      {isTV && (
        <MenuDialog
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          title="Downloads"
          actions={menu}
          testID="downloads-menu-dialog"
        />
      )}
    </ThemedView>
  );
};
