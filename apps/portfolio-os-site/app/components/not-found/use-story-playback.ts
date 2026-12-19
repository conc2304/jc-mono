import {
  type SyntheticEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { StoryClip } from './story-manifest';

export type PlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'blocked'
  | 'error';

interface UseStoryPlaybackOptions {
  clips: StoryClip[];
  /** `undefined` until the preference is known on the client; playback waits for it. */
  reducedMotion: boolean | undefined;
  switchMs?: number;
}

type MediaEvent = SyntheticEvent<HTMLVideoElement>;

export const useStoryPlayback = ({
  clips,
  reducedMotion,
  switchMs = 220,
}: UseStoryPlaybackOptions) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [isSwitching, setIsSwitching] = useState(false);

  const indexRef = useRef(index);
  const wantsPlayRef = useRef(wantsPlay);
  const reducedMotionRef = useRef(reducedMotion);
  const loopsRef = useRef(0);
  // Bumped on every play/pause request so a late play() promise can't overwrite newer state.
  const requestRef = useRef(0);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  indexRef.current = index;
  wantsPlayRef.current = wantsPlay;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    if (reducedMotion === undefined) return;
    setWantsPlay((previous) => (reducedMotion ? false : previous ?? true));
  }, [reducedMotion]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || wantsPlay === null) return;
    const request = ++requestRef.current;

    if (!wantsPlay) {
      video.pause();
      setStatus((current) =>
        current === 'blocked' || current === 'error' ? current : 'paused'
      );
      return;
    }

    setStatus('loading');
    Promise.resolve(video.play())
      .then(() => {
        if (request === requestRef.current) setStatus('playing');
      })
      .catch((error: DOMException | undefined) => {
        if (request !== requestRef.current || error?.name === 'AbortError') {
          return;
        }
        setWantsPlay(false);
        setStatus(error?.name === 'NotAllowedError' ? 'blocked' : 'error');
      });
  }, [index, wantsPlay]);

  // Detached media elements are paused by the browser; only our own async work needs cancelling.
  useEffect(
    () => () => {
      requestRef.current++;
      clearTimeout(switchTimerRef.current);
    },
    []
  );

  const goTo = useCallback(
    (target: number) => {
      const count = clips.length;
      if (count === 0) return;
      loopsRef.current = 0;
      setIndex(((target % count) + count) % count);
      setStatus(wantsPlayRef.current ? 'loading' : 'paused');

      clearTimeout(switchTimerRef.current);
      if (reducedMotionRef.current) return;
      setIsSwitching(true);
      switchTimerRef.current = setTimeout(
        () => setIsSwitching(false),
        switchMs
      );
    },
    [clips.length, switchMs]
  );

  const next = useCallback(() => goTo(indexRef.current + 1), [goTo]);
  const previous = useCallback(() => goTo(indexRef.current - 1), [goTo]);

  const play = useCallback(() => {
    if (status === 'error') videoRef.current?.load();
    setWantsPlay(true);
  }, [status]);

  const pause = useCallback(() => setWantsPlay(false), []);

  const onEnded = useCallback(
    (event: MediaEvent) => {
      const video = event.currentTarget;
      // Loading a new source clears `ended`, so a late event from the previous clip is ignored.
      if (!video.ended || !wantsPlayRef.current) return;

      loopsRef.current += 1;
      const clip = clips[indexRef.current];
      if (clip && loopsRef.current < clip.repeats) {
        video.currentTime = 0;
        const request = requestRef.current;
        Promise.resolve(video.play()).catch(() => {
          if (request === requestRef.current) setStatus('error');
        });
        return;
      }
      next();
    },
    [clips, next]
  );

  const onPlaying = useCallback(() => {
    if (wantsPlayRef.current) setStatus('playing');
  }, []);

  const onError = useCallback(() => {
    requestRef.current++;
    setWantsPlay(false);
    setStatus('error');
  }, []);

  return {
    videoRef,
    clip: clips[index],
    index,
    count: clips.length,
    status,
    isPlaying: wantsPlay === true,
    isSwitching,
    play,
    pause,
    toggle: wantsPlay ? pause : play,
    next,
    previous,
    mediaProps: { onEnded, onPlaying, onError },
  };
};

export type StoryPlayback = ReturnType<typeof useStoryPlayback>;
