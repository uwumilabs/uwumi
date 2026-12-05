import React from 'react';
import { View } from 'react-native';
import { cn } from '@/components/ui/heroui';
import { Host, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { progressFraction, progressTrack } from './shared';
import type { ProgressLineProps, ProgressProps } from './Progress';

/** A flat bar, as the app draws progress everywhere: no gap before the track and no dot at its end (Material 3's) */
export const ProgressLine = ({ value, indeterminate, overImage }: ProgressLineProps) => {
  const currentTheme = useCurrentTheme();
  return (
    <LinearProgressIndicator
      progress={indeterminate ? null : progressFraction(value)}
      color={currentTheme.accent}
      trackColor={progressTrack(currentTheme, overImage)}
      gapSize={0}
      drawStopIndicator={{ stopSize: 0 }}
      modifiers={[fillMaxWidth()]}
    />
  );
};

export const Progress: React.FC<ProgressProps> = ({ className, value, overImage }) => (
  <View className={cn('self-stretch justify-center', className)}>
    <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
      <ProgressLine value={value} overImage={overImage} />
    </Host>
  </View>
);
