import React, { Fragment } from 'react';
import { Text, View } from 'react-native';
import { MediaType } from '@/constants/types';
import { ROW } from '@/components/tv/TVRow';
import { Image } from '@/components/ui/Image';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { useHomeHeroStore } from '@/features/home/stores/useHomeHeroStore';
import { CardChip } from '@/components/media/CardList';

// The share of the screen the hero takes; the focused row fills the rest
const HERO_HEIGHT = 0.5;

const KeyHint = ({ keyLabel, label }: { keyLabel: string; label: string }) => (
  <HUXStack className="items-center gap-1.5">
    <View className="rounded-md border border-foreground/40 px-1.5 py-0.5">
      <Text className="text-xs text-foreground">{keyLabel}</Text>
    </View>
    <Text className="text-xs text-muted">{label}</Text>
  </HUXStack>
);

/** TV home: the focused card's title, details and synopsis over its backdrop, as TV apps show the focused title */
export const HomeHero = ({ mediaType }: { mediaType: MediaType }) => {
  const hero = useHomeHeroStore((state) => state.heroes[mediaType]);
  const theme = useCurrentTheme();
  const { height } = useShownWindowDimensions();

  return (
    <View testID="home-hero" style={{ height: height * HERO_HEIGHT }} className="justify-center">
      {hero?.image && (
        <View className="absolute bottom-0 right-0 top-0 w-[68%]">
          <Image source={hero.image} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          {/* Fades into the screen to the left and below, so the text stays readable */}
          <LinearGradient
            colors={[theme.screenBackground, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.6, y: 0 }}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
          <LinearGradient
            colors={['transparent', theme.screenBackground]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0, y: 1 }}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
        </View>
      )}
      {hero && (
        <View style={{ paddingLeft: ROW.padding * 2, maxWidth: '62%' }} className="gap-2">
          {hero.rank ? (
            <View className="flex-row">
              <CardChip tone="rank" label={`#${hero.rank} ${hero.kicker}`} />
            </View>
          ) : (
            <Text className="text-xs font-bold uppercase tracking-widest text-warning">{hero.kicker}</Text>
          )}
          <Text className="text-4xl font-extrabold text-foreground" numberOfLines={2}>
            {hero.title}
          </Text>
          {(hero.meta.length > 0 || !!hero.status) && (
            <HUXStack className="items-center gap-2.5">
              {hero.meta.map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && <Text className="text-base text-subtle">|</Text>}
                  <Text className="text-base text-foreground">{part}</Text>
                </Fragment>
              ))}
              {!!hero.status && (
                <>
                  {hero.meta.length > 0 && <Text className="text-base text-subtle">|</Text>}
                  <Text className="text-base" style={{ color: theme.success }}>
                    {hero.status}
                  </Text>
                </>
              )}
            </HUXStack>
          )}
          {!!hero.description && (
            <Text className="text-sm leading-5 text-muted" numberOfLines={2}>
              {hero.description}
            </Text>
          )}
          <HUXStack className="mt-1 gap-4">
            <KeyHint keyLabel="OK" label={hero.holdHint ? 'Play' : 'Open'} />
            {hero.holdHint && <KeyHint keyLabel="Hold OK" label={hero.holdHint} />}
          </HUXStack>
        </View>
      )}
    </View>
  );
};
