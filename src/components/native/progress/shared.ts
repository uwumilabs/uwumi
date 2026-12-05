/** A 0–100 value as the 0–1 fraction native progress views take */
export const progressFraction = (value = 0) => Math.max(0, Math.min(100, value)) / 100;

/**
 * The track under the bar, see-through so it shows on whatever it sits on (a solid grey vanished on surfaces of the
 * same grey, as a toast's): the text colour faded, or white on a picture
 */
export const progressTrack = (theme: { foreground: string }, overImage?: boolean) =>
  overImage ? 'rgba(255,255,255,0.25)' : `${theme.foreground}33`;
