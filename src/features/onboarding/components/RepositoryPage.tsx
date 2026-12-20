import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { RepositoryGuideLink, RepositoryPreviewCard } from '@/features/extensions/components/RepositoriesScreen';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isOfficialRepository, useExtensionStore, type RepositoryPreview } from '@/stores/useExtensionStore';
import { motionStyles } from '@/utils/motion';
import { isTV, TV_RING_OFFSET, TV_RING_WIDTH } from '@/utils/tv';
import { OnboardingPage, type Flow } from './OnboardingPage';

const messageOf = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

// Outside the component: the React Compiler skips a component with a try/catch that branches
const previewRepository = async (url: string): Promise<{ preview: RepositoryPreview } | { error: string }> => {
  try {
    return { preview: await useExtensionStore.getState().previewRepository(url) };
  } catch (failure) {
    return { error: messageOf(failure) };
  }
};

/**
 * Add a repository: the one step without which nothing plays. Nothing is suggested (a Play policy): the link comes
 * from wherever the person found it, and the guide explains where people do.
 */
export const RepositoryPage = ({ flow }: { flow: Flow }) => {
  const theme = useCurrentTheme();
  const reducedMotion = useReducedMotion();
  const repositories = useExtensionStore((state) => state.repositories);
  const [url, setUrl] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<RepositoryPreview | null>(null);
  const [fieldFocused, setFieldFocused] = useState(false);
  const fade = reducedMotion ? undefined : motionStyles.fadeIn;

  const check = async () => {
    if (!url.trim() || checking) return;
    setChecking(true);
    setError(null);
    flow.setScene({ repository: 'checking' });
    const result = await previewRepository(url);
    setChecking(false);
    if ('error' in result) {
      setError(result.error);
      flow.setScene({ repository: 'failed' });
      return;
    }
    setPreview(result.preview);
    flow.setScene({ repository: isOfficialRepository(result.preview) ? 'verified' : 'untrusted' });
  };

  const add = () => {
    if (!preview) return;
    useExtensionStore.getState().addRepository(preview);
    flow.next();
  };

  const reset = () => {
    setPreview(null);
    flow.setScene({ repository: 'idle' });
  };

  if (preview) {
    return (
      <OnboardingPage
        testID="onboarding-repository-preview"
        title="Add this repository?"
        primary={{ testID: 'onboarding-repository-add', label: 'Add and pick extensions', onPress: add }}
        secondary={{ testID: 'onboarding-repository-other', label: 'Use another link', onPress: reset }}>
        <Animated.View className="gap-3" style={fade}>
          <RepositoryPreviewCard preview={preview} />
        </Animated.View>
      </OnboardingPage>
    );
  }

  const added = repositories.map(({ repo, url: address }) => repo.name ?? address).join(', ');
  return (
    <OnboardingPage
      testID="onboarding-repository"
      title="Add a repository"
      body="Extensions, the part that plays episodes and chapters, come from repositories: lists you add by their link. uwumi doesn't come with one."
      primary={
        url.trim() || !repositories.length
          ? {
              testID: 'onboarding-repository-check',
              label: checking ? 'Checking…' : error ? 'Try again' : 'Check',
              onPress: check,
              disabled: !url.trim(),
              busy: checking,
            }
          : { testID: 'onboarding-repository-continue', label: 'Continue', onPress: flow.next }
      }>
      {!!added && <Text className={isTV ? 'text-base text-muted' : 'text-[13px] text-muted'}>{`Added: ${added}`}</Text>}
      <View className="gap-2">
        <Text className={isTV ? 'text-lg text-accent' : 'text-[13px] font-medium text-accent'}>Repository link</Text>
        <TextInput
          testID="onboarding-repository-input"
          value={url}
          onChangeText={(text) => {
            setUrl(text);
            if (error) {
              setError(null);
              flow.setScene({ repository: 'idle' });
            }
          }}
          onSubmitEditing={check}
          returnKeyType="go"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={isTV ? 'Press OK to type the link' : 'https://…'}
          placeholderTextColor={theme.subtle}
          selectionColor={theme.accent}
          cursorColor={theme.accent}
          className={
            isTV
              ? 'h-[60px] rounded-2xl border-2 bg-segment px-5 text-xl text-foreground'
              : 'h-[52px] rounded-xl border-2 bg-segment px-3.5 text-[15px] text-foreground'
          }
          onFocus={() => setFieldFocused(true)}
          onBlur={() => setFieldFocused(false)}
          style={[
            { borderColor: error ? theme.danger : isTV && !fieldFocused ? theme.border : theme.accent },
            isTV &&
              fieldFocused && {
                outlineWidth: TV_RING_WIDTH,
                outlineOffset: TV_RING_OFFSET,
                outlineColor: theme.foreground,
              },
          ]}
        />
        {!!error && (
          <Text
            testID="onboarding-repository-error"
            className={isTV ? 'text-base text-danger' : 'text-[13px] leading-[19px] text-danger'}>
            {error}
          </Text>
        )}
      </View>
      <RepositoryGuideLink />
    </OnboardingPage>
  );
};
