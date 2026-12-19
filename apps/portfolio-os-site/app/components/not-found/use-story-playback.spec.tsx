import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useStoryPlayback } from './use-story-playback';

import type { StoryClip } from './story-manifest';

const clip = (id: string, repeats = 1): StoryClip => ({
  id,
  label: `Clip ${id}`,
  src: `/video/${id}.mp4`,
  poster: `/video/${id}.jpg`,
  width: 480,
  height: 270,
  duration: 1,
  repeats,
});

const CLIPS = [clip('a', 2), clip('b'), clip('c')];

let playMock: ReturnType<typeof vi.fn>;
let pauseMock: ReturnType<typeof vi.fn>;

function Harness({ reducedMotion }: { reducedMotion: boolean | undefined }) {
  const p = useStoryPlayback({ clips: CLIPS, reducedMotion, switchMs: 50 });
  return (
    <div>
      <video
        data-testid="video"
        ref={p.videoRef}
        src={p.clip.src}
        {...p.mediaProps}
      />
      <output data-testid="state">{`${p.index}|${p.status}|${p.isPlaying}`}</output>
      <button onClick={p.toggle}>{p.isPlaying ? 'Pause' : 'Play'}</button>
      <button onClick={p.previous}>Previous</button>
      <button onClick={p.next}>Next</button>
    </div>
  );
}

const state = () => screen.getByTestId('state').textContent;
const video = () => screen.getByTestId('video') as HTMLVideoElement;
const flush = () => act(async () => undefined);

const endCurrentClip = async () => {
  Object.defineProperty(video(), 'ended', {
    configurable: true,
    get: () => true,
  });
  fireEvent.ended(video());
  Object.defineProperty(video(), 'ended', {
    configurable: true,
    get: () => false,
  });
  await flush();
};

describe('useStoryPlayback', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    playMock = vi.fn(() => Promise.resolve());
    pauseMock = vi.fn();
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      value: playMock,
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
      configurable: true,
      value: pauseMock,
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'load', {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('waits for the motion preference before starting', async () => {
    const { rerender } = render(<Harness reducedMotion={undefined} />);
    await flush();
    expect(playMock).not.toHaveBeenCalled();
    expect(state()).toBe('0|idle|false');

    rerender(<Harness reducedMotion={false} />);
    await flush();
    expect(playMock).toHaveBeenCalledTimes(1);
    expect(state()).toBe('0|playing|true');
  });

  it('starts on a still frame with an explicit Play under reduced motion', async () => {
    render(<Harness reducedMotion />);
    await flush();
    expect(playMock).not.toHaveBeenCalled();
    expect(state()).toBe('0|paused|false');

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await flush();
    expect(playMock).toHaveBeenCalledTimes(1);
    expect(state()).toBe('0|playing|true');
  });

  it('honours intentional repeats before advancing on media completion', async () => {
    render(<Harness reducedMotion={false} />);
    await flush();

    video().currentTime = 0.9;
    await endCurrentClip();
    expect(state()).toBe('0|playing|true');
    expect(video().currentTime).toBe(0);
    expect(playMock).toHaveBeenCalledTimes(2);

    await endCurrentClip();
    expect(state()).toBe('1|playing|true');
    expect(video().getAttribute('src')).toBe('/video/b.mp4');
  });

  it('ignores a completion event from a superseded source', async () => {
    render(<Harness reducedMotion={false} />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await flush();
    // A late `ended` arrives after the new source loaded, when `ended` is false again.
    fireEvent.ended(video());
    await flush();
    expect(state()).toBe('1|playing|true');
  });

  it('pause freezes progression and play resumes from the paused position', async () => {
    render(<Harness reducedMotion={false} />);
    await flush();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await flush();
    expect(pauseMock).toHaveBeenCalled();
    expect(state()).toBe('0|paused|false');

    video().currentTime = 0.42;
    fireEvent.ended(video());
    await flush();
    expect(state()).toBe('0|paused|false');

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await flush();
    expect(video().currentTime).toBe(0.42);
    expect(state()).toBe('0|playing|true');
  });

  it('keeps the paused state when skipping and handles rapid skips once each', async () => {
    render(<Harness reducedMotion={false} />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await flush();
    const playsBefore = playMock.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await flush();

    expect(state()).toBe('2|paused|false');
    expect(playMock.mock.calls.length).toBe(playsBefore);
  });

  it('surfaces a usable Play control when autoplay is blocked', async () => {
    playMock.mockImplementationOnce(() =>
      Promise.reject(new DOMException('blocked', 'NotAllowedError'))
    );
    render(<Harness reducedMotion={false} />);
    await flush();
    expect(state()).toBe('0|blocked|false');

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    await flush();
    expect(state()).toBe('0|playing|true');
  });

  it('reports media failures and lets the visitor move on', async () => {
    render(<Harness reducedMotion={false} />);
    await flush();
    fireEvent.error(video());
    await flush();
    expect(state()).toBe('0|error|false');

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await flush();
    expect(state()).toBe('1|paused|false');
  });

  it('clears its switch timer on unmount', async () => {
    const { unmount } = render(<Harness reducedMotion={false} />);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
