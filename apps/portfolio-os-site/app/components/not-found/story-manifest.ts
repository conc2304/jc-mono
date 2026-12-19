import manifest from './story-manifest.generated.json';

export interface StoryClip {
  id: string;
  label: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  duration: number;
  /** Plays this many times back to back before the story advances (GIFs looped indefinitely). */
  repeats: number;
}

// Regenerate with `node ./scripts/convert-404-story.mjs` from apps/portfolio-os-site.
export const STORY_CLIPS: StoryClip[] = manifest.clips.map(
  ({ id, label, src, poster, width, height, duration, repeats }) => ({
    id,
    label,
    src,
    poster,
    width,
    height,
    duration,
    repeats,
  })
);
