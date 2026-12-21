import React, { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { ExtensionManifest } from 'react-native-consumet/core';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Avatar } from '@/components/ui/heroui';
import { IoniconsIcon, type IoniconProps } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { offerLine, untrustedBadge, versionLine } from '@/features/extensions/extensions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { Repository } from '@/stores/useExtensionStore';
import { withoutScheme } from '@/utils/format';
import { focusOnMount } from '@/utils/tv';
import { motionStyles } from '@/utils/motion';

const SectionLabel = ({ children }: { children: string }) => (
  <Text className="pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-subtle">{children}</Text>
);

const Fact = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <HUXStack className="items-center justify-between gap-4 py-1.5">
      <Text className="text-[15px] text-muted">{label}</Text>
      <Text className="flex-1 text-right text-[15px] text-foreground" numberOfLines={1}>
        {value}
      </Text>
    </HUXStack>
  ) : null;

const Action = ({
  testID,
  icon,
  label,
  onPress,
  destructive,
  loading,
  first,
}: {
  testID: string;
  icon: IoniconProps['name'];
  label: string;
  onPress: () => void;
  destructive?: boolean;
  loading?: boolean;
  first?: boolean;
}) => {
  const theme = useCurrentTheme();
  return (
    <TVFocusWrapper
      testID={testID}
      onPress={loading ? undefined : onPress}
      ref={first ? focusOnMount : undefined}
      focusScale={1}
      focusBorderRadius={12}
      accessibilityRole="button"
      className={`min-h-[52px] flex-row items-center gap-3.5 px-3.5 py-2.5 ${first ? '' : 'border-t border-border/50'}`}>
      {loading ? (
        <ActivityIndicator size="small" color={theme.muted} />
      ) : (
        <IoniconsIcon name={icon} size={20} color={destructive ? theme.danger : theme.muted} />
      )}
      <Text className={`flex-1 text-[15px] ${destructive ? 'text-danger' : 'text-foreground'}`}>{label}</Text>
    </TVFocusWrapper>
  );
};

export interface ExtensionDetailSheetProps {
  extension: ExtensionManifest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The repository it comes from */
  repository?: Repository;
  installed: boolean;
  isDefault: boolean;
  hasUpdate: boolean;
  busy: boolean;
  onInstall: () => void;
  onUpdate: () => void;
  onMakeDefault: () => void;
  /** The sheet closes first: the confirm can't open over a native sheet */
  onUninstall: () => void;
}

/**
 * A source's actions, first so they fit a half-open sheet, then its details. Uninstall lives here rather than on the
 * list, and asks first.
 */
export const ExtensionDetailSheet = ({
  extension,
  open,
  onOpenChange,
  repository,
  installed,
  isDefault,
  hasUpdate,
  busy,
  onInstall,
  onUpdate,
  onMakeDefault,
  onUninstall,
}: ExtensionDetailSheetProps) => {
  const theme = useCurrentTheme();
  const reducedMotion = useReducedMotion();
  // The actions fade in when an install or uninstall changes them under the open sheet, not as it opens on another
  // extension
  const [shown, setShown] = useState({ id: extension?.id, installed, fades: false });
  if (shown.id !== extension?.id || shown.installed !== installed) {
    setShown({ id: extension?.id, installed, fades: open && shown.id === extension?.id });
  }
  if (!extension) return null;
  const site = extension.baseUrl && withoutScheme(extension.baseUrl).replace(/\/$/, '');
  const status = extension.status ? extension.status.charAt(0).toUpperCase() + extension.status.slice(1) : undefined;
  const actions = [
    !installed && { key: 'install', icon: 'cloud-download-outline' as const, label: 'Install', onPress: onInstall },
    installed &&
      hasUpdate && { key: 'update', icon: 'arrow-up-circle-outline' as const, label: 'Update', onPress: onUpdate },
    installed &&
      !isDefault && {
        key: 'default',
        icon: 'checkmark-circle-outline' as const,
        label: 'Use by default',
        onPress: onMakeDefault,
      },
    installed && {
      key: 'uninstall',
      icon: 'trash-outline' as const,
      label: 'Uninstall',
      onPress: onUninstall,
      destructive: true,
    },
  ].filter(Boolean) as {
    key: string;
    icon: IoniconProps['name'];
    label: string;
    onPress: () => void;
    destructive?: boolean;
  }[];

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} testID="extension-detail-sheet">
      <HUYStack className="px-4 pb-4">
        <HUXStack className="items-center gap-3 pt-1">
          <Avatar size="md" variant="soft" color="default" alt={`${extension.name} logo`}>
            {!!extension.logo && (
              <Avatar.Image source={{ uri: extension.logo }} asChild>
                <Image style={{ width: '100%', height: '100%' }} contentFit="cover" />
              </Avatar.Image>
            )}
            <Avatar.Fallback>
              <IoniconsIcon name="extension-puzzle-outline" size={20} color={theme.foreground} />
            </Avatar.Fallback>
          </Avatar>
          <HUYStack className="min-w-0 flex-1">
            <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
              {extension.name}
            </Text>
            <Text className="text-[13px] text-subtle" numberOfLines={1}>
              {[versionLine(extension), isDefault ? 'default' : undefined].filter(Boolean).join(' · ')}
            </Text>
          </HUYStack>
        </HUXStack>
        {!!extension.description && <Text className="pt-3 text-[15px] text-muted">{extension.description}</Text>}

        {actions.length > 0 && (
          <>
            {/* Not clipped: a TV focus ring is drawn outside its row */}
            <Animated.View
              key={String(installed)}
              className="mt-4 rounded-2xl bg-surface"
              style={shown.fades && !reducedMotion ? motionStyles.fadeIn : undefined}>
              {actions.map(({ key, ...action }, index) => (
                <Action
                  key={key}
                  testID={`extension-detail-${key}`}
                  first={index === 0}
                  loading={busy && (key === 'install' || key === 'update')}
                  {...action}
                />
              ))}
            </Animated.View>
          </>
        )}
        <SectionLabel>Details</SectionLabel>
        <Fact label="Offers" value={offerLine(extension)} />
        <Fact label="Site" value={site} />
        <Fact label="Status" value={status} />
        <Fact label="Languages" value={extension.languages?.join(', ')} />
        <Fact label="Author" value={extension.author?.name} />
        <Fact
          label="Repository"
          value={repository && [repository.repo.name, untrustedBadge(repository)].filter(Boolean).join(' · ')}
        />
      </HUYStack>
    </BottomSheet>
  );
};
