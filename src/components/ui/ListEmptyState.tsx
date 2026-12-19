import React, { Children, ReactNode, useState } from 'react';
import { SETTINGS_SCREENS } from '@/utils/routes';
import { Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { cn } from './heroui';
import { Button } from './Button';
import type { Provider } from '@/stores/useProviderStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { dnsAvailable } from '@/lib/dns';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { describeError, type ErrorKind } from '@/utils/errors';
import { motionStyles } from '@/utils/motion';
import { IoniconProps, IoniconsIcon } from './Icons';
import { HUXStack, HUYStack } from './ui-primitives';

interface ListEmptyStateProps {
  /** Left out where the title says it all (a filter, being offline) */
  icon?: IoniconProps['name'];
  title: string;
  description?: string;
  /** An error's own text: hidden behind "Details", never the main message */
  detail?: string;
  /** The actions: the main one first (give it hasTVPreferredFocus), then quieter ones */
  children?: ReactNode;
  /**
   * `screen` (default): centred on the page, for a screen or list with nothing to show. `card`: a surface card that
   * sits among the page's content, for a part of it that failed
   */
  variant?: 'screen' | 'card';
  testID?: string;
}

/** The app's one view for an empty, filtered, offline or failed screen or list: what happened, and what to do. */
export const ListEmptyState = ({
  icon,
  title,
  description,
  detail,
  children,
  variant = 'screen',
  testID,
}: ListEmptyStateProps) => {
  const currentTheme = useCurrentTheme();
  const [showDetail, setShowDetail] = useState(false);
  const reducedMotion = useReducedMotion();
  const card = variant === 'card';
  const fade = reducedMotion ? undefined : motionStyles.fadeIn;

  const details =
    !!detail &&
    (showDetail ? (
      <Text selectable className={cn('text-xs text-muted', !card && 'text-center')} numberOfLines={4}>
        {detail}
      </Text>
    ) : (
      <Button
        testID="empty-state-details"
        size="sm"
        variant="ghost"
        className={card ? 'self-start px-0' : undefined}
        onPress={() => setShowDetail(true)}>
        <Button.Label>Details</Button.Label>
      </Button>
    ));

  if (card) {
    return (
      <Animated.View
        testID={testID ?? 'empty-state'}
        className="mx-4 mt-4 gap-3 rounded-[18px] bg-surface p-[18px]"
        style={fade}>
        <Text className="text-[17px] font-bold text-foreground">{title}</Text>
        {!!description && <Text className="text-sm text-muted">{description}</Text>}
        {children && (
          <HUXStack className="gap-2.5">
            {Children.map(children, (action) => action && <View className="flex-1">{action}</View>)}
          </HUXStack>
        )}
        {details}
      </Animated.View>
    );
  }

  return (
    <Animated.View testID={testID ?? 'empty-state'} className="items-center gap-3.5 px-8 pt-16 pb-8" style={fade}>
      {icon ? <IoniconsIcon name={icon} size={44} color={currentTheme.subtle} /> : null}
      <Text className="text-center text-xl font-bold text-foreground">{title}</Text>
      {!!description && <Text className="text-center text-[15px] leading-[21px] text-muted">{description}</Text>}
      {children && <HUYStack className="items-center gap-1">{children}</HUYStack>}
      {details}
    </Animated.View>
  );
};

/** An empty list: a search with no matches by default, or what the list holds and how to fill it. */
export const NoResults = ({
  title = 'No results',
  hint,
  icon = 'search-outline',
}: {
  title?: string;
  hint?: string;
  icon?: IoniconProps['name'];
}) => <ListEmptyState testID="no-results" icon={icon} title={title} description={hint} />;

const ERROR_ICONS: Record<ErrorKind, IoniconProps['name'] | undefined> = {
  offline: undefined,
  network: 'cloud-offline-outline',
  blocked: 'hand-left-outline',
  'not-found': 'file-tray-outline',
  broken: 'construct-outline',
};

interface ErrorStateProps extends Pick<ListEmptyStateProps, 'variant'> {
  error: unknown;
  /** The provider or site the request went to, when the error doesn't name it */
  source?: string;
  /** What was loading ("episodes"), for the wording */
  what?: string;
  children?: ReactNode;
  /** What the message suggests trying instead: `source` for manga */
  other?: 'extension' | 'source';
}

/** Whether encrypted DNS could help: this build has it, and the network's own DNS is in use */
export const useCanOfferEncryptedDns = () => {
  const dns = useNetworkStore((state) => state.dns);
  return dnsAvailable && dns === 'system';
};

/** Opens Settings → Network, for a site the network may be blocking */
export const TryEncryptedDnsButton = () => {
  const router = useRouter();
  return (
    <Button
      testID="try-encrypted-dns"
      size="sm"
      variant="outline"
      onPress={() => router.push(SETTINGS_SCREENS.network.href)}>
      <Button.Label>Try encrypted DNS</Button.Label>
    </Button>
  );
};

/**
 * ListEmptyState for a failed request, worded by describeError; the raw error goes behind "Details". A site that
 * doesn't answer while the device is online may be blocked by the network, so it also offers encrypted DNS.
 */
export const ErrorState = ({ error, source, what, other, variant, children }: ErrorStateProps) => {
  const canOfferDns = useCanOfferEncryptedDns();
  const { kind, title, message, detail } = describeError(error, { source, what, other });
  return (
    <ListEmptyState
      testID="error-state"
      variant={variant}
      icon={ERROR_ICONS[kind]}
      title={title}
      description={message}
      detail={detail}>
      {children}
      {kind === 'network' && canOfferDns && <TryEncryptedDnsButton />}
    </ListEmptyState>
  );
};

interface ProviderEmptyStateProps {
  /** Installed providers for this media type */
  providers: Provider[];
  provider: string;
  error: Error | null;
  onRetry: () => void;
  onProviderChange: (value: string) => void;
  itemsLabel: string;
}

/**
 * Why a provider-backed list in a page is empty: nothing installed, a failed fetch, or a provider without the title.
 * A card among the page's content, with the likeliest fix first: another provider that may have it, or Try again
 * when offline (another provider can't help then).
 */
export const ProviderEmptyState = ({
  providers,
  provider,
  error,
  onRetry,
  onProviderChange,
  itemsLabel,
}: ProviderEmptyStateProps) => {
  const router = useRouter();

  if (providers.length === 0) {
    return (
      <ListEmptyState
        variant="card"
        icon="extension-puzzle-outline"
        title="No extensions installed"
        description={`Install an extension to load ${itemsLabel}.`}>
        <Button
          testID="empty-state-get-extensions"
          size="sm"
          hasTVPreferredFocus
          onPress={() => router.push(SETTINGS_SCREENS.extensions.href)}>
          <Button.Label>Get extensions</Button.Label>
        </Button>
      </ListEmptyState>
    );
  }

  const providerName = providers.find(({ value }) => value === provider)?.name ?? provider;
  const alternative = providers.find(({ value }) => value !== provider);
  const offline = !!error && describeError(error).kind === 'offline';
  const switchButton = alternative && !offline && (
    <Button
      testID="empty-state-provider"
      size="sm"
      hasTVPreferredFocus
      onPress={() => onProviderChange(alternative.value)}>
      <Button.Label>{`Use ${alternative.name}`}</Button.Label>
    </Button>
  );

  if (error) {
    return (
      <ErrorState variant="card" error={error} source={providerName} what={itemsLabel}>
        {switchButton}
        <Button
          testID="empty-state-retry"
          size="sm"
          variant={switchButton ? 'outline' : 'primary'}
          hasTVPreferredFocus={!switchButton}
          onPress={onRetry}>
          <Button.Label>Try again</Button.Label>
        </Button>
      </ErrorState>
    );
  }

  return (
    <ListEmptyState
      variant="card"
      icon="file-tray-outline"
      title={`Not on ${providerName}`}
      description={`${providerName} has no ${itemsLabel} for this title.`}>
      {switchButton}
    </ListEmptyState>
  );
};
