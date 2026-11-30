import React, { Activity, useState } from 'react';
import { cn, Tabs } from './heroui';
import { Text, View } from 'react-native';
import FocusableTrigger from './FocusableTrigger';
import { isTV } from '@/utils/tv';

export interface TabItem {
  key: string;
  label: string;
  content: React.ReactNode;
}

interface TabRowProps {
  /** `badge`: a count beside the label ("Episodes 1,180") */
  tabs: { key: string; label: string; badge?: string }[];
  value: string;
  onChange: (key: string) => void;
  /** Each tab keeps its own width and the row scrolls, for more tabs than fit side by side */
  scrollable?: boolean;
  /** TV: the first tab takes the screen's first focus */
  focusFirst?: boolean;
  /**
   * `underline` (default): the chosen tab underlined, over a screen's sections. `pill`: a segmented control, a grey
   * rounded box sliding along a dark track, for a filter (Search's format)
   */
  look?: 'underline' | 'pill';
  /** `start`: the tabs at their own width from the left (the info page's Episodes and About), not filling the row */
  align?: 'fill' | 'start';
  /** `pill` only: the track's fill, for a row on a surface the default track would vanish into (the reader's bar) */
  trackClassName?: string;
  testID?: string;
}

// The indicator box's radius (its class below must spell it out for uniwind), which the TV ring follows
const PILL_RADIUS = 7;
const PILL = {
  list: 'rounded-[9px] bg-surface p-0.5',
  indicator: 'rounded-[7px] bg-foreground/20',
  trigger: 'flex-1 px-1 py-1.5',
  label: 'text-center text-[13px] font-semibold',
};

/** The tabs alone, the chosen one underlined: for a row that switches what one view shows (Search's format) */
export const TabRow = ({
  tabs,
  value,
  onChange,
  scrollable,
  focusFirst = false,
  look = 'underline',
  align = 'fill',
  trackClassName,
  testID,
}: TabRowProps) => {
  const pill = look === 'pill';
  const atStart = align === 'start';
  const triggers = tabs.map((tab, index) => (
    <FocusableTrigger
      key={tab.key}
      testID={testID ? `${testID}-option` : 'horizontal-tab'}
      value={tab.key}
      isFirst={focusFirst && index === 0}
      focusRadius={pill ? PILL_RADIUS : 10}
      className={
        pill ? PILL.trigger : atStart ? 'flex-row items-center gap-1.5 py-3' : scrollable ? 'px-4 py-2' : 'flex-1 py-2'
      }>
      <Tabs.Label
        className={pill ? PILL.label : atStart ? 'text-[15px] font-semibold' : 'text-center text-base font-semibold'}>
        {tab.label}
      </Tabs.Label>
      {tab.badge ? (
        <Text className="text-xs font-semibold text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
          {tab.badge}
        </Text>
      ) : null}
    </FocusableTrigger>
  ));
  const tabsRow = (
    <>
      <Tabs.Indicator className={pill ? PILL.indicator : undefined} />
      {triggers}
    </>
  );

  return (
    <Tabs
      testID={testID}
      value={value}
      onValueChange={onChange}
      variant={pill ? 'primary' : 'secondary'}
      // TV: room for the focus ring, which an edge-to-edge row would clip (heroui's list ignores padding)
      className={cn('w-full', isTV && !pill && 'pt-1.5', isTV && !pill && !atStart && 'px-4')}>
      <Tabs.List className={pill ? cn(PILL.list, trackClassName) : atStart ? 'justify-start gap-6 px-4' : undefined}>
        {scrollable ? <Tabs.ScrollView scrollAlign="center">{tabsRow}</Tabs.ScrollView> : tabsRow}
      </Tabs.List>
    </Tabs>
  );
};

/** Tabs over their contents; the first is open to start with */
export const HorizontalTabs = ({
  items,
  scrollable,
}: {
  items: TabItem[];
  /** Each tab keeps its own width and the row scrolls, for more tabs than fit side by side */
  scrollable?: boolean;
}) => {
  const [selectedTab, setSelectedTab] = useState('');
  const selectionShown = items.some((item) => item.key === selectedTab);
  // Items can arrive after mount, or a tab can leave: the first tab stands in, and a selection whose tab left is
  // forgotten, so the view doesn't jump back to it when the tab returns
  if (selectedTab && !selectionShown) setSelectedTab('');
  const activeTab = selectionShown ? selectedTab : (items[0]?.key ?? '');

  return (
    <>
      <TabRow tabs={items} value={activeTab} onChange={setSelectedTab} scrollable={scrollable} focusFirst />

      {items.map((item) => (
        <Activity key={item.key} mode={activeTab === item.key ? 'visible' : 'hidden'}>
          <View className="flex-1 h-full w-full">{item.content}</View>
        </Activity>
      ))}
    </>
  );
};
