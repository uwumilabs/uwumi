import React from 'react';
import { View } from 'react-native';
import { cn } from '@/components/ui/heroui';
import { Host, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { progressFraction } from './shared';
import type { ProgressLineProps, ProgressProps } from './Progress';

export const ProgressLine = ({ value, indeterminate }: ProgressLineProps) => {
  const currentTheme = useCurrentTheme();
  return (
    <LinearProgressIndicator
      progress={indeterminate ? null : progressFraction(value)}
      color={currentTheme.accent}
      trackColor={currentTheme.default}
      modifiers={[fillMaxWidth()]}
    />
  );
};

export const Progress: React.FC<ProgressProps> = ({ className, value }) => (
  <View className={cn('self-stretch', className)}>
    <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
      <ProgressLine value={value} />
    </Host>
  </View>
);
