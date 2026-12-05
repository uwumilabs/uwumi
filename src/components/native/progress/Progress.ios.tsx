import React from 'react';
import { View } from 'react-native';
import { cn } from '@/components/ui/heroui';
import { Host, ProgressView } from '@expo/ui/swift-ui';
import { background, controlSize, progressViewStyle, shapes, tint } from '@expo/ui/swift-ui/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { progressFraction, progressTrack } from './shared';
import type { ProgressLineProps, ProgressProps } from './Progress';

// A linear ProgressView without a value stays still, so unknown progress is iOS's spinner
export const ProgressLine = ({ value, indeterminate, overImage }: ProgressLineProps) => {
  const currentTheme = useCurrentTheme();
  if (indeterminate) {
    return (
      <ProgressView modifiers={[progressViewStyle('circular'), controlSize('small'), tint(currentTheme.accent)]} />
    );
  }
  return (
    <ProgressView
      value={progressFraction(value)}
      modifiers={[
        progressViewStyle('linear'),
        tint(currentTheme.accent),
        background(progressTrack(currentTheme, overImage), shapes.capsule()),
      ]}
    />
  );
};

export const Progress: React.FC<ProgressProps> = ({ className, value, overImage }) => (
  <View className={cn('self-stretch justify-center', className)}>
    <Host matchContents={{ vertical: true }} ignoreSafeArea="container" style={{ width: '100%' }}>
      <ProgressLine value={value} overImage={overImage} />
    </Host>
  </View>
);
