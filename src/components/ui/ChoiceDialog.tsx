import React from 'react';
import { DialogContent } from './DialogContent';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Checkbox, Dialog } from './heroui';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { focusOnMount } from '@/utils/tv';

export interface ChoiceOption<T> {
  label: string;
  value: T;
  /** A second line under the label, in the app's dialog only */
  description?: string;
  /** Colours the description: whether the option is known to work */
  tone?: 'success' | 'danger';
}

export interface ChoiceDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** The label of the option holding `value`, for a setting row's description */
export const choiceLabel = <T,>(options: ChoiceOption<T>[], value: T) =>
  options.find((option) => option.value === value)?.label;

/** A list setting: the options as radio rows; picking one saves it and closes the dialog */
export const ChoiceDialog = <T,>({ open, onOpenChange, title, options, value, onChange }: ChoiceDialogProps<T>) => {
  const { height } = useWindowDimensions();

  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/50" />
        <DialogContent
          className="w-full max-w-[480px] self-center rounded-3xl bg-background px-2 py-4"
          testID="choice-dialog">
          <Dialog.Title className="px-4 pb-2 text-lg font-semibold text-foreground">{title}</Dialog.Title>
          {/* Room for the focus ring, drawn outside its row, which the scroll view would clip; the rows stay in place */}
          <ScrollView className="-mx-1.5" contentContainerClassName="p-1.5" style={{ maxHeight: height * 0.6 }}>
            {options.map((option) => {
              const selected = option.value === value;
              const pick = () => {
                onChange(option.value);
                onOpenChange(false);
              };
              return (
                <TVFocusWrapper
                  key={String(option.value)}
                  testID="choice-option"
                  ref={selected ? focusOnMount : undefined}
                  focusScale={1}
                  focusBorderRadius={12}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={pick}
                  className="flex-row items-center gap-4 rounded-[14px] px-4 py-3">
                  {/* The row is the control (and the D-pad's stop on TV); the checkbox shows which one is picked */}
                  <Checkbox
                    isSelected={selected}
                    onSelectedChange={pick}
                    focusable={false}
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                  />
                  {option.description ? (
                    <View className="flex-1">
                      <Text className="text-base text-foreground">{option.label}</Text>
                      <Text
                        className={`text-[13px] ${option.tone === 'success' ? 'text-success' : option.tone === 'danger' ? 'text-danger' : 'text-subtle'}`}>
                        {option.description}
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-base text-foreground">{option.label}</Text>
                  )}
                </TVFocusWrapper>
              );
            })}
          </ScrollView>
        </DialogContent>
      </Dialog.Portal>
    </Dialog>
  );
};
