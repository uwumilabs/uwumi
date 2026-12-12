import React from 'react';
import { ScrollView, Text, TVFocusGuideView, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { List as NativeList } from '@/components/native/list/List';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { isTV } from '@/utils/tv';
import { showsTwoPanes } from '@/utils/layout';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { SubtitlePreview } from '@/components/media/SubtitlePreview';
import { SubtitleStyleStepper } from '@/features/watch/components/SubtitleStyleMenu';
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
              <SubtitleStyleStepper key={row.key} row={row} first={index === 0} />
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
  // Beside the rows on a wide window, where it would otherwise be taller than the screen and scroll away with them
  const twoPanes = showsTwoPanes(useShownWindowDimensions().width);
  if (isTV) return <SubtitlesTV />;

  const preview = (
    <View className="px-4 pb-2 pt-4">
      <SubtitlePreview />
    </View>
  );
  return (
    <ThemedView testID="subtitle-style-screen">
      <ChoiceRowHost>
        <View className="flex-1 flex-row">
          <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
            {!twoPanes && preview}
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
              <Button
                testID="subtitle-style-reset"
                variant="outline"
                isDisabled={isDefault}
                onPress={resetSubtitleStyle}>
                Reset to default
              </Button>
            </View>
          </ScrollView>
          {twoPanes && <View className="flex-1">{preview}</View>}
        </View>
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default Subtitles;
