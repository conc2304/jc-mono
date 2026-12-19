#!/usr/bin/env node
// Converts the 404 TV story GIFs into muted H.264 MP4 clips plus first-frame posters,
// and writes the manifest consumed by app/components/not-found/story-manifest.ts.
// Source GIFs are read-only inputs and are never modified.
//
// Usage (from apps/portfolio-os-site): node ./scripts/convert-404-story.mjs
// Requires ffmpeg/ffprobe with libx264 on PATH.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const gifDir = join(appRoot, 'public/gifs');
const outDir = join(appRoot, 'public/video/404-story');
const manifestPath = join(
  appRoot,
  'app/components/not-found/story-manifest.generated.json'
);

const MAX_WIDTH = 640;
// GIFs loop forever; a clip repeats until it has been on screen for at least this long.
const MIN_DWELL_SECONDS = 6;

// Same order as the original GifPlayer story in components/404/retro-video-panel.tsx.
const STORY = [
  ['404.gif', 'A dithered 404 error signal'],
  ['computer-terminal.gif', 'A flickering computer terminal'],
  // Full-frame dither noise compresses badly, so this clip trades a little fidelity for size.
  [
    'dithered-road-loop.gif',
    'A dithered road rushing toward the horizon',
    { maxWidth: 480, crf: 34 },
  ],
  ['clouds-passing.gif', 'Clouds drifting past'],
  ['fly-into-space.gif', 'Flying up into space'],
  ['rocket-takeoff.gif', 'A rocket taking off'],
  ['hands-flying-through-space.gif', 'Hands flying through space'],
  ['space-planet-fly-through.gif', 'Flying past a planet'],
  [
    'black and white art GIF by Mathew Lucas .gif',
    'Black and white art loop by Mathew Lucas',
  ],
  ['animation loop GIF by Winston Duke.gif', 'Animation loop by Winston Duke'],
  [
    'black and white loop GIF by Doze Studio.gif',
    'Black and white loop by Doze Studio',
  ],
  ['Lizard.gif', 'A lizard'],
  ['pedro-racoon-dancing.gif', 'Pedro the raccoon dancing'],
  ['the-end.gif', 'The end'],
  ['rick-roll.gif', 'Never gonna give you up'],
];

const slugify = (file) =>
  file
    .replace(/\.gif$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const probe = (file) => {
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-count_frames',
      '-show_entries',
      'stream=width,height,nb_read_frames:format=duration',
      '-of',
      'json',
      file,
    ],
    { encoding: 'utf8' }
  );
  const json = JSON.parse(out);
  const stream = json.streams[0];
  return {
    width: stream.width,
    height: stream.height,
    frames: Number(stream.nb_read_frames),
    duration: Number(json.format.duration),
  };
};

const ffmpeg = (args) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

mkdirSync(outDir, { recursive: true });

const clips = STORY.map(([file, label, options = {}]) => {
  const { maxWidth = MAX_WIDTH, crf = 26 } = options;
  const scale = `scale='trunc(min(${maxWidth},iw)/2)*2':-2:flags=lanczos`;
  const id = slugify(file);
  const input = join(gifDir, file);
  const video = join(outDir, `${id}.mp4`);
  const poster = join(outDir, `${id}-poster.jpg`);

  ffmpeg([
    '-i',
    input,
    '-an',
    // Keep the GIF's own per-frame delays instead of resampling to a constant rate.
    '-fps_mode',
    'passthrough',
    '-vf',
    `${scale},format=yuv420p`,
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    String(crf),
    '-movflags',
    '+faststart',
    video,
  ]);
  ffmpeg(['-i', input, '-frames:v', '1', '-vf', scale, '-q:v', '4', poster]);

  const source = probe(input);
  const output = probe(video);
  const repeats = Math.max(1, Math.ceil(MIN_DWELL_SECONDS / output.duration));

  return {
    id,
    label,
    src: `/video/404-story/${id}.mp4`,
    poster: `/video/404-story/${id}-poster.jpg`,
    sourceGif: `/gifs/${file}`,
    width: output.width,
    height: output.height,
    duration: Number(output.duration.toFixed(3)),
    frames: output.frames,
    repeats,
    sourceFrames: source.frames,
    sourceDuration: Number(source.duration.toFixed(3)),
    sourceBytes: statSync(input).size,
    videoBytes: statSync(video).size,
    posterBytes: statSync(poster).size,
  };
});

writeFileSync(
  manifestPath,
  `${JSON.stringify({ minDwellSeconds: MIN_DWELL_SECONDS, clips }, null, 2)}\n`
);

const sum = (key) => clips.reduce((total, clip) => total + clip[key], 0);
console.table(
  clips.map(
    ({
      id,
      sourceFrames,
      frames,
      sourceDuration,
      duration,
      sourceBytes,
      videoBytes,
      repeats,
    }) => ({
      id,
      frames: `${sourceFrames} -> ${frames}`,
      seconds: `${sourceDuration} -> ${duration}`,
      bytes: `${sourceBytes} -> ${videoBytes}`,
      repeats,
    })
  )
);
console.log(
  `GIF ${sum('sourceBytes')} B -> MP4 ${sum('videoBytes')} B + posters ${sum(
    'posterBytes'
  )} B`
);
