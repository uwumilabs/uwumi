import React, { useRef } from 'react';
import {
  Badge,
  CircularProgressIndicator,
  Column,
  Host,
  IconButton,
  ListItem as ComposeListItem,
  Row,
  Switch,
  Text,
  TooltipBox,
  type TooltipBoxRef,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxWidth,
  padding,
  selectable,
  size,
  toggleable,
  weight,
  testID as testTag,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isTV } from '@/utils/tv';
import { switchColors } from '@/components/native/switch/Switch.android';
import { HostedIcon, listItems } from '@/components/native/card/card';
import { HostedIconButton } from '@/components/native/card/HostedIconButton';
import { NativeCard } from '@/components/native/card/NativeCard';
import { createTrailing, FlatListContext, type ListItemProps, type ListProps } from './shared';
import { useMaterialHost } from '@/components/native/materialHost';

const Trailing = createTrailing({
  spinner: (color) => <CircularProgressIndicator color={color} modifiers={[size(18, 18)]} />,
  text: (text, color) => (
    <Text color={color} style={{ fontSize: 14 }}>
      {text}
    </Text>
  ),
  chevron: (color) => <HostedIcon name="chevron-forward" size={16} color={color} />,
});

// Compose's own clickable handles taps and D-pad focus, with Material's focus highlight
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
  selected,
  chevron: opens = true,
  testID,
}: ListItemProps) => {
  const theme = useCurrentTheme();
  const flat = React.useContext(FlatListContext);
  const pressable = !!onPress && !disabled;
  // Flat rows go without one
  const pick = selected !== undefined;
  const chevron = !!onPress && opens && !toggle && !flat && !pick;
  // A row with its own button keeps the chevron after the button, in line with its neighbours' chevrons
  const besideButton = !!action || !!info;
  const trailingChevron = chevron && !besideButton;
  const hasTrailing = !!trailingLoading || !!trailing || !!badge || trailingChevron || !!toggle || !!selected;
  const press = toggle
    ? [toggleable(toggle.value, () => toggle.onValueChange(!toggle.value), { role: 'switch', enabled: !disabled })]
    : pressable && pick
      ? [selectable(!!selected, onPress, 'radioButton')]
      : pressable
        ? [clickable(onPress)]
        : [];

  const item = (
    <ComposeListItem
      // @expo/ui's ListItem takes its slots as it's first drawn and doesn't draw one added later (a badge that comes
      // once a count loads), so a row whose slots change is drawn afresh
      key={`${!!description}${!!icon}${hasTrailing}`}
      colors={{ containerColor: 'transparent' }}
      modifiers={[action || info ? weight(1) : fillMaxWidth(), ...press, ...(testID ? [testTag(testID)] : [])]}>
      <ComposeListItem.HeadlineContent>
        <Text color={theme.foreground} style={{ fontSize: 16, fontWeight: '500' }}>
          {title}
        </Text>
      </ComposeListItem.HeadlineContent>
      {description ? (
        <ComposeListItem.SupportingContent>
          <Text color={theme.muted} style={{ fontSize: 14 }}>
            {description}
          </Text>
        </ComposeListItem.SupportingContent>
      ) : null}
      {icon ? (
        <ComposeListItem.LeadingContent>
          <HostedIcon name={icon} size={flat ? 24 : 20} color={flat ? theme.accent : theme.foreground} />
        </ComposeListItem.LeadingContent>
      ) : null}
      {hasTrailing ? (
        <ComposeListItem.TrailingContent>
          {toggle ? (
            <Switch value={toggle.value} enabled={!disabled} colors={switchColors(theme)} />
          ) : selected && !trailingLoading ? (
            <HostedIcon name="checkmark" size={20} color={theme.accent} />
          ) : badge ? (
            // Material's own count badge, in the error colours it uses by default
            <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
              <Badge containerColor={theme.danger} contentColor={theme.dangerForeground}>
                <Text>{String(badge)}</Text>
              </Badge>
              <Trailing
                text={trailing}
                trailingLoading={trailingLoading}
                trailingTone={trailingTone}
                chevron={trailingChevron}
              />
            </Row>
          ) : (
            <Trailing
              text={trailing}
              trailingLoading={trailingLoading}
              trailingTone={trailingTone}
              chevron={trailingChevron}
            />
          )}
        </ComposeListItem.TrailingContent>
      ) : null}
    </ComposeListItem>
  );

  if (!besideButton) return item;
  const rowChevron = <HostedIcon name="chevron-forward" size={16} color={theme.muted} label={title} />;
  // Beside the row rather than in its trailing slot, so the D-pad can reach it
  return (
    <Row verticalAlignment="center" modifiers={[fillMaxWidth(), padding(0, 0, chevron ? 0 : 8, 0)]}>
      {item}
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
      {/* A 48 dp target with the chevron at its centre sits where a plain row's chevron does. TV opens the row
          itself, so the chevron there is no focus stop */}
      {chevron ? (
        isTV ? (
          <Row modifiers={[padding(16, 0, 16, 0)]}>{rowChevron}</Row>
        ) : (
          <IconButton onClick={onPress} enabled={!disabled}>
            {rowChevron}
          </IconButton>
        )
      ) : null}
    </Row>
  );
};

/** Material's rich tooltip, shown by a tap and kept until the next one */
const InfoButton = ({ title, text }: NonNullable<ListItemProps['info']>) => {
  const theme = useCurrentTheme();
  const tooltip = useRef<TooltipBoxRef>(null);
  return (
    <TooltipBox ref={tooltip} isPersistent>
      <TooltipBox.RichTooltip
        containerColor={theme.surface}
        titleContentColor={theme.foreground}
        contentColor={theme.foreground}>
        <TooltipBox.RichTooltip.Title>
          <Text color={theme.foreground} style={{ fontSize: 16, fontWeight: '600' }}>
            {title}
          </Text>
        </TooltipBox.RichTooltip.Title>
        <TooltipBox.RichTooltip.Text>
          <Text color={theme.foreground} style={{ fontSize: 14 }}>
            {text}
          </Text>
        </TooltipBox.RichTooltip.Text>
      </TooltipBox.RichTooltip>
      <IconButton onClick={() => tooltip.current?.show()}>
        <HostedIcon name="information-circle-outline" size={20} color={theme.foreground} label={`About ${title}`} />
      </IconButton>
    </TooltipBox>
  );
};

const ListRoot = ({ children, variant = 'card' }: ListProps) => {
  const materialHost = useMaterialHost();
  const items = listItems(children);
  if (items.length === 0) return null;

  if (variant === 'flat') {
    return (
      <Host {...materialHost} matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <FlatListContext.Provider value>
          <Column modifiers={[fillMaxWidth()]}>{items}</Column>
        </FlatListContext.Provider>
      </Host>
    );
  }

  return <NativeCard>{items}</NativeCard>;
};

export const List = Object.assign(ListRoot, { Item });
