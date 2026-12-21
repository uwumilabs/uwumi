import React, { useRef, useState } from 'react';
import { Text, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { RepositoryGuideLink, RepositoryPreviews } from '@/features/extensions/components/RepositoriesScreen';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { countOf } from '@/utils/format';
import { motionStyles } from '@/utils/motion';
import { isTV, TV_RING_OFFSET, TV_RING_WIDTH } from '@/utils/tv';
import { OnboardingPage, type Flow } from './OnboardingPage';

/**
 * Add a repository: the one step without which nothing plays. Nothing is suggested (a Play policy): the link comes
 * from wherever the person found it, and the guide explains where people do.
 */
export const RepositoryPage = ({ flow }: { flow: Flow }) => {
  const theme = useCurrentTheme();
  const reducedMotion = useReducedMotion();
  const repositories = useExtensionStore((state) => state.repositories);
  const { adding } = flow;
  const { url, checking, error, previews, fromPhone } = adding;
  const [fieldFocused, setFieldFocused] = useState(false);
  const field = useRef<TextInputInstance>(null);
  const fade = reducedMotion ? undefined : motionStyles.fadeIn;

  const check = () => {
    // TV: Check stays pressable (a disabled first button leaves the page with no focus), and with nothing typed it
    // opens the field to type in
    if (!url.trim()) field.current?.focus();
    else void adding.check();
  };

  const add = () => {
    adding.add();
    flow.next();
  };

  if (previews.length) {
    return (
      <OnboardingPage
        testID="onboarding-repository-preview"
        title={
          previews.length === 1
            ? 'Add this repository?'
            : `Add these ${countOf(previews.length, 'repository', 'repositories')}?`
        }
        primary={{ testID: 'onboarding-repository-add', label: 'Add and pick extensions', onPress: add }}
        secondary={{
          testID: 'onboarding-repository-other',
          label: fromPhone ? 'Not now' : 'Use another link',
          onPress: adding.reset,
        }}>
        <Animated.View className="gap-3" style={fade}>
          <RepositoryPreviews previews={previews} failed={adding.failed} />
        </Animated.View>
      </OnboardingPage>
    );
  }

  const added = repositories.map(({ repo }) => repo.name).join(', ');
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
              disabled: !isTV && !url.trim(),
              busy: checking,
            }
          : { testID: 'onboarding-repository-continue', label: 'Continue', onPress: flow.next }
      }>
      {!!added && <Text className={isTV ? 'text-base text-muted' : 'text-[13px] text-muted'}>{`Added: ${added}`}</Text>}
      <View className="gap-2">
        <Text className={isTV ? 'text-lg text-accent' : 'text-[13px] font-medium text-accent'}>Repository link</Text>
        <TextInput
          testID="onboarding-repository-input"
          ref={field}
          value={url}
          onChangeText={adding.setUrl}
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
