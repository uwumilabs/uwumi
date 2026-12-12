import React from 'react';
import { ScrollView, Text } from 'react-native';
import { Menu, useMenuContext } from 'react-native-video-toolkit';
import type { ServerFailure } from '@/features/watch/hooks/useServerRotation';
import { MenuRow, menuListStyle } from './MenuRow';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { serverState } from './ServerStatus';

const SERVERS_VIEW = 'servers';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const ServerMenuItem = ({ current }: { current?: string }) => (
  <MenuRow
    testID="video-settings-server"
    navigateTo={SERVERS_VIEW}
    title="Server"
    viewTitle="Servers"
    value={current ?? 'None'}
    icon="server-outline"
  />
);

export const ServerMenuView = ({
  servers,
  labels,
  current,
  failed,
  onPick,
}: {
  servers: string[];
  /** Each server's readable name, by its name */
  labels: Record<string, string>;
  current?: string;
  failed: Record<string, ServerFailure>;
  onPick: (name: string) => void;
}) => {
  const { closeSettings } = useMenuContext();
  const theme = useCurrentTheme();

  return (
    <Menu.SubContent viewId={SERVERS_VIEW}>
      <ScrollView style={menuListStyle}>
        {servers.map((name) => (
          <Menu.CheckboxItem
            key={name}
            testID="video-settings-server-option"
            checked={name === current}
            onCheckedChange={() => {
              if (name === current) return;
              // The player remounts for the new server, so close the menu first
              closeSettings();
              onPick(name);
            }}>
            {labels[name] ?? name}
            {'\n'}
            <Text
              style={{
                fontSize: 12,
                color: failed[name] ? theme.danger : name === current ? theme.accent : theme.subtle,
              }}>
              {capitalize(serverState(failed[name], name === current))}
            </Text>
          </Menu.CheckboxItem>
        ))}
      </ScrollView>
    </Menu.SubContent>
  );
};
