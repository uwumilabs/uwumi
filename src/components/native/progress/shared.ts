/** A 0–100 value as the 0–1 fraction native progress views take */
export const progressFraction = (value = 0) => Math.max(0, Math.min(100, value)) / 100;

/** The track under the bar: grey, or see-through on a picture */
export const progressTrack = (theme: { segment: string }, overImage?: boolean) =>
  overImage ? 'rgba(255,255,255,0.25)' : theme.segment;
