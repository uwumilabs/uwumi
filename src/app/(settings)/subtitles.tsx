import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TVEventHandler, TVFocusGuideView, View, type EventSubscription } from 'react-native';
import { Button } from '@/components/ui/Button';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { List as NativeList } from '@/components/native/list/List';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { isTV } from '@/utils/tv';
import { SubtitlePreview } from '@/features/settings/components/SubtitlePreview';
import { SectionTitle, ThemedView } from '@/components/ui/ui-primitives';
import { resetSubtitleStyle, useIsDefaultSubtitleStyle, useSubtitleSetting } from '@/stores/usePlayerSettingsStore';
import {
  SUBTITLE_STYLE_ROWS,
  SUBTITLE_STYLE_SECTIONS,
  subtitleChoice,
  type SubtitleStyleRow,
} from '@/utils/subtitleStyle';

const StyleChoiceRow = ({ row }: { row: SubtitleStyleRow }) => {
  const [value, setValue] = useSubtitleSetting(row.key);
  return (
    <ChoiceRow
      testID={`subtitle-style-row-${row.id}`}
      title={row.title}
      options={row.options}
      value={subtitleChoice(row.key, value).value}
      onChange={setValue}
    />
  );
};

/**
 * TV: a row the remote steps through, Left and Right moving between its options as TV settings do, with no dialog; OK
 * steps forward too. The arrows show while it has the focus.
 */
const StepperRow = ({
  testID,
  title,
  value,
  onStep,
  first,
}: {
  testID: string;
  title: string;
  value: string;
  onStep: (by: 1 | -1) => void;
  first?: boolean;
}) => {
  const [focused, setFocused] = useState(false);
  const subscription = useRef<EventSubscription | null>(null);
  useEffect(() => () => subscription.current?.remove(), []);
  return (
    <TVFocusWrapper
      testID={testID}
      hasTVPreferredFocus={first}
      focusScale={1}
      focusBorderRadius={14}
      accessibilityLabel={`${title}, ${value}`}
      onFocus={() => {
        setFocused(true);
        subscription.current?.remove();
        subscription.current = TVEventHandler.addListener(({ eventType }) => {
          if (eventType === 'left') onStep(-1);
          if (eventType === 'right') onStep(1);
        });
      }}
      onBlur={() => {
        setFocused(false);
        subscription.current?.remove();
        subscription.current = null;
      }}
      onPress={() => onStep(1)}
      className={`h-14 flex-row items-center justify-between rounded-[14px] px-5 ${focused ? 'bg-surface' : ''}`}>
      <Text className="text-lg text-foreground">{title}</Text>
      <Text className={`text-lg ${focused ? 'font-bold text-foreground' : 'text-muted'}`}>
        {focused ? `‹  ${value}  ›` : value}
      </Text>
    </TVFocusWrapper>
  );
};

const step = <T,>(options: readonly T[], current: T, by: 1 | -1) => {
  const index = options.indexOf(current);
  return options[Math.min(Math.max(index + by, 0), options.length - 1)];
};

const ChoiceStepper = ({ row, first }: { row: SubtitleStyleRow; first: boolean }) => {
  const [value, setValue] = useSubtitleSetting(row.key);
  const current = subtitleChoice(row.key, value);
  const values = row.options.map((option) => option.value);
  return (
    <StepperRow
      testID={`subtitle-style-row-${row.id}`}
      title={row.title}
      value={current.label}
      first={first}
      onStep={(by) => setValue(step(values, current.value, by))}
    />
  );
};

/** TV: rows the remote steps through with Left and Right, beside the preview */
const SubtitlesTV = () => {
  const isDefault = useIsDefaultSubtitleStyle();
  return (
    <ThemedView testID="subtitle-style-screen">
      <View className="flex-1 flex-row gap-10 px-12 pt-6">
        {/* Left and Right step a row's value, so they don't move the focus out of the rows */}
        <TVFocusGuideView trapFocusLeft trapFocusRight style={{ flex: 1, maxWidth: 560 }}>
          <ScrollView contentContainerClassName="gap-1 p-1.5 pb-12">
            {SUBTITLE_STYLE_ROWS.map((row, index) => (
              <ChoiceStepper key={row.key} row={row} first={index === 0} />
            ))}
            <TVFocusWrapper
              testID="subtitle-style-reset"
              focusScale={1}
              focusBorderRadius={14}
              disabled={isDefault}
              onPress={resetSubtitleStyle}
              className="h-14 justify-center rounded-[14px] px-5">
              <Text className={`text-lg ${isDefault ? 'text-subtle' : 'text-accent'}`}>Reset to default</Text>
            </TVFocusWrapper>
          </ScrollView>
        </TVFocusGuideView>
        <View className="flex-1 pt-1.5">
          <SubtitlePreview />
        </View>
      </View>
    </ThemedView>
  );
};

const Subtitles = () => {
  const isDefault = useIsDefaultSubtitleStyle();
  if (isTV) return <SubtitlesTV />;

  return (
    <ThemedView testID="subtitle-style-screen">
      <ChoiceRowHost>
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="px-4 pb-2 pt-4">
            <SubtitlePreview />
          </View>
          {SUBTITLE_STYLE_SECTIONS.map((section) => (
            <React.Fragment key={section.key}>
              <SectionTitle>{section.title}</SectionTitle>
              <NativeList variant="flat">
                {SUBTITLE_STYLE_ROWS.filter((row) => row.section === section.key).map((row) => (
                  <StyleChoiceRow key={row.key} row={row} />
                ))}
              </NativeList>
            </React.Fragment>
          ))}

          <View className="mx-4 mt-6">
            <Button testID="subtitle-style-reset" variant="outline" isDisabled={isDefault} onPress={resetSubtitleStyle}>
              Reset to default
            </Button>
          </View>
        </ScrollView>
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default Subtitles;
