import React from 'react';
import { AlertDialog, Column, Host, RadioButton, Row, Text, TextButton } from '@expo/ui/jetpack-compose';
import {
  fillMaxWidth,
  padding,
  selectable,
  selectableGroup,
  testID as testTag,
  verticalScroll,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { ChoiceDialog, type ChoiceDialogProps } from '@/components/ui/ChoiceDialog';
import { isTV } from '@/utils/tv';
import { useMaterialHost } from '@/components/native/materialHost';

/**
 * Material's single-choice dialog: radio rows that apply on tap, and Cancel. TV keeps the app's dialog, as Compose
 * shows D-pad focus only as a faint ripple.
 */
export const RadioDialog = <T,>(props: ChoiceDialogProps<T>) =>
  isTV ? <ChoiceDialog {...props} /> : <ComposeRadioDialog {...props} />;

const ComposeRadioDialog = <T,>({ open, onOpenChange, title, options, value, onChange }: ChoiceDialogProps<T>) => {
  const theme = useCurrentTheme();
  const materialHost = useMaterialHost();
  if (!open) return null;
  const close = () => onOpenChange(false);

  return (
    <Host {...materialHost} matchContents style={{ position: 'absolute', zIndex: 9999 }}>
      <AlertDialog
        onDismissRequest={close}
        colors={{
          containerColor: theme.overlay,
          titleContentColor: theme.foreground,
          textContentColor: theme.foreground,
        }}>
        <AlertDialog.Title>
          <Text style={{ fontSize: 24 }}>{title}</Text>
        </AlertDialog.Title>
        <AlertDialog.Text>
          <Column modifiers={[selectableGroup(), verticalScroll(), testTag('choice-dialog')]}>
            {options.map((option) => {
              const selected = option.value === value;
              const pick = () => {
                onChange(option.value);
                close();
              };
              return (
                <Row
                  key={String(option.value)}
                  verticalAlignment="center"
                  horizontalArrangement={{ spacedBy: 16 }}
                  modifiers={[fillMaxWidth(), selectable(selected, pick, 'radioButton'), padding(0, 12, 0, 12)]}>
                  <RadioButton
                    selected={selected}
                    colors={{ selectedColor: theme.accent, unselectedColor: theme.muted }}
                  />
                  <Column verticalArrangement={{ spacedBy: 2 }}>
                    {/* The id goes with the label: e2e tests pick an option by id and text together */}
                    <Text color={theme.foreground} style={{ fontSize: 16 }} modifiers={[testTag('choice-option')]}>
                      {option.label}
                    </Text>
                    {!!option.description && (
                      <Text color={theme.muted} style={{ fontSize: 13 }}>
                        {option.description}
                      </Text>
                    )}
                  </Column>
                </Row>
              );
            })}
          </Column>
        </AlertDialog.Text>
        <AlertDialog.DismissButton>
          <TextButton onClick={close} modifiers={[testTag('choice-dialog-cancel')]}>
            <Text color={theme.accent}>Cancel</Text>
          </TextButton>
        </AlertDialog.DismissButton>
      </AlertDialog>
    </Host>
  );
};
