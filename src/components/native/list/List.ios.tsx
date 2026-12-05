import React, { useState } from 'react';
import {
  Button,
  HStack,
  Host,
  Image,
  Menu,
  Picker,
  Popover,
  ProgressView,
  Spacer,
  Text,
  Toggle,
  VStack,
} from '@expo/ui/swift-ui';
import {
  background,
  buttonStyle,
  contentShape,
  fixedSize,
  controlSize,
  font,
  foregroundStyle,
  frame,
  padding,
  presentationBackground,
  shapes,
  tint,
  accessibilityAddTraits,
  accessibilityHidden,
  accessibilityIdentifier,
  accessibilityLabel,
  menuIndicator,
  onTapGesture,
  menuStyle,
  pickerStyle,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { toggleModifiers } from '@/components/native/switch/Switch.ios';
import { HostedIcon, INSET, listItems } from '@/components/native/card/card';
import { HostedIconButton } from '@/components/native/card/HostedIconButton';
import { NativeCard } from '@/components/native/card/NativeCard';
import { createTrailing, FlatListContext, type ListItemProps, type ListProps } from './shared';

const Trailing = createTrailing({
  spinner: (color) => <ProgressView modifiers={[controlSize('small'), tint(color)]} />,
  text: (text, color) => <Text modifiers={[font({ size: 14 }), foregroundStyle(color)]}>{text}</Text>,
  chevron: (color) => <Image systemName="chevron.right" size={14} color={color} />,
});

const Item = ({
  title,
  description,
  icon,
  badge,
  trailing,
  trailingLoading,
  trailingTone,
  onPress,
  disabled,
  action,
  info,
  toggle,
  choice,
  selected,
  chevron = true,
  testID,
}: ListItemProps) => {
  const theme = useCurrentTheme();
  const flat = React.useContext(FlatListContext);
  const pressable = !!onPress && !disabled && !toggle && !choice;
  const chosen = choice ? choice.options.findIndex((option) => option.value === choice.value) : -1;
  // SwiftUI's picker keeps the option tapped and takes `selection` again only when it changes, so a pick the screen
  // doesn't save (Custom… opening its form) would stay ticked; each pick mounts it afresh from the saved value
  const [picks, setPicks] = useState(0);
  const pick = selected !== undefined;
  const opens = !!onPress && chevron && !flat && !pick;
  // A row with its own button keeps the chevron after the button, as UIKit's detail disclosure does
  const besideButton = !!action || !!info;
  const id = (suffix = '') => [
    ...(testID ? [accessibilityIdentifier(testID + suffix)] : []),
    ...(selected && !suffix ? [accessibilityAddTraits(['isSelected'])] : []),
  ];

  const content = (
    <HStack
      spacing={flat ? 20 : 12}
      modifiers={[
        padding({ all: INSET }),
        contentShape(shapes.rectangle()),
        ...(pressable ? [] : id()),
        // The whole row flips its switch, as on Android; the switch itself still takes its own taps
        ...(toggle && !disabled ? [onTapGesture(() => toggle.onValueChange(!toggle.value))] : []),
      ]}>
      {icon ? <HostedIcon name={icon} size={flat ? 24 : 20} color={flat ? theme.accent : theme.foreground} /> : null}
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 16, weight: 'medium' }), foregroundStyle(theme.foreground)]}>{title}</Text>
        {description ? <Text modifiers={[font({ size: 14 }), foregroundStyle(theme.muted)]}>{description}</Text> : null}
      </VStack>
      <Spacer />
      {choice ? (
        <HStack spacing={4}>
          <Text modifiers={[font({ size: 15 }), foregroundStyle(theme.muted)]}>
            {choice.options[chosen]?.label ?? ''}
          </Text>
          <Image systemName="chevron.up.chevron.down" size={12} color={theme.muted} />
        </HStack>
      ) : toggle ? (
        <Toggle
          isOn={toggle.value}
          onIsOnChange={toggle.onValueChange}
          // The row's title is a sibling Text, so VoiceOver would read the switch as just "0" or "1"
          modifiers={[...toggleModifiers(theme, toggle.value), accessibilityLabel(title)]}
        />
      ) : (
        <HStack spacing={8}>
          {badge ? (
            // SwiftUI's own `badge` draws only in List rows and tab bars: iOS Settings' badge shape in the theme's
            // danger colours, a circle that widens into a capsule
            <Text
              modifiers={[
                font({ size: 16 }),
                foregroundStyle(theme.dangerForeground),
                padding({ horizontal: 7 }),
                frame({ minWidth: 24, minHeight: 24 }),
                background(theme.danger, shapes.capsule()),
                // Drawn over the row's padding rather than making the row taller than its neighbours
                padding({ vertical: -2 }),
              ]}>
              {badge}
            </Text>
          ) : null}
          <Trailing
            text={trailing}
            trailingLoading={trailingLoading}
            trailingTone={trailingTone}
            chevron={opens && !besideButton}
          />
          {selected && !trailingLoading ? (
            <Image systemName="checkmark" size={15} color={theme.accent} modifiers={[accessibilityHidden(true)]} />
          ) : null}
          {/* iOS Settings shows a row's value and, when it opens a screen, the chevron after it ("Default ›") */}
          {trailing && !trailingLoading && opens && !besideButton ? (
            <Image systemName="chevron.right" size={14} color={theme.muted} />
          ) : null}
        </HStack>
      )}
    </HStack>
  );

  const row = choice ? (
    // The row itself is the trigger, with no button chrome or extra chevron around it
    <Menu label={content} modifiers={[menuStyle('button'), buttonStyle('plain'), menuIndicator('hidden'), ...id()]}>
      <Picker
        key={picks}
        selection={chosen}
        onSelectionChange={(index: number) => {
          setPicks((count) => count + 1);
          choice.onChange(choice.options[index]?.value);
        }}
        modifiers={[pickerStyle('inline')]}>
        {choice.options.map((option, index) => (
          <Text key={index} modifiers={[tag(index)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Menu>
  ) : pressable ? (
    <Button onPress={onPress} modifiers={[buttonStyle('plain'), ...id()]}>
      {content}
    </Button>
  ) : (
    content
  );

  if (!action && !info) return row;
  return (
    <HStack spacing={0} modifiers={[padding({ trailing: 12 })]}>
      {row}
      {action ? (
        <HostedIconButton
          icon={action.icon}
          label={action.label}
          onPress={action.onPress}
          testID={testID ? `${testID}-action` : undefined}
          size={18}
        />
      ) : info ? (
        <InfoButton {...info} />
      ) : null}
      {opens && !disabled ? (
        <Button onPress={onPress} modifiers={[buttonStyle('plain'), padding({ leading: 6 })]}>
          <Image systemName="chevron.right" size={14} color={theme.muted} />
        </Button>
      ) : null}
    </HStack>
  );
};

/** A popover bubble from the button, as on iPad, rather than a sheet */
const InfoButton = ({ title, text }: NonNullable<ListItemProps['info']>) => {
  const theme = useCurrentTheme();
  const [open, setOpen] = useState(false);
  return (
    <Popover isPresented={open} onIsPresentedChange={setOpen} arrowEdge="top">
      <Popover.Trigger>
        <Button onPress={() => setOpen(true)} modifiers={[buttonStyle('plain')]}>
          <HostedIcon name="information-circle-outline" size={20} color={theme.foreground} label={`About ${title}`} />
        </Button>
      </Popover.Trigger>
      <Popover.Content>
        <VStack
          alignment="leading"
          spacing={6}
          modifiers={[padding({ all: 16 }), frame({ width: 300 }), presentationBackground(theme.overlay)]}>
          <Text modifiers={[font({ size: 16, weight: 'semibold' }), foregroundStyle(theme.foreground)]}>{title}</Text>
          <Text
            modifiers={[
              font({ size: 14 }),
              foregroundStyle(theme.muted),
              fixedSize({ horizontal: false, vertical: true }),
            ]}>
            {text}
          </Text>
        </VStack>
      </Popover.Content>
    </Popover>
  );
};

const ListRoot = ({ children, variant = 'card' }: ListProps) => {
  const items = listItems(children);
  if (items.length === 0) return null;

  // ignoreSafeArea: in a ScrollView under the status bar, SwiftUI would push the rows down by the inset
  if (variant === 'flat') {
    return (
      <Host matchContents={{ vertical: true }} ignoreSafeArea="container" style={{ width: '100%' }}>
        <FlatListContext.Provider value>
          <VStack spacing={0} modifiers={[frame({ maxWidth: Infinity })]}>
            {items}
          </VStack>
        </FlatListContext.Provider>
      </Host>
    );
  }

  return <NativeCard>{items}</NativeCard>;
};

export const List = Object.assign(ListRoot, { Item });
