import { act, renderHook } from '@testing-library/react';

import { usePendingBootLaunch } from './use-pending-boot-launch';

describe('usePendingBootLaunch', () => {
  it('navigates immediately when boot is already complete', () => {
    const navigate = jest.fn();
    const { result } = renderHook(() =>
      usePendingBootLaunch({ isComplete: true, navigate })
    );

    act(() => {
      result.current.requestInternal('projects', '/home/projects');
    });

    expect(navigate).toHaveBeenCalledWith('/home/projects');
    expect(result.current.pendingId).toBeNull();
  });

  it('queues the latest internal selection until boot completes, then navigates once', () => {
    const navigate = jest.fn();
    const { result, rerender } = renderHook(
      ({ isComplete }) => usePendingBootLaunch({ isComplete, navigate }),
      { initialProps: { isComplete: false } }
    );

    act(() => {
      result.current.requestInternal('projects', '/home/projects');
      result.current.requestInternal('resume', '/home/resume');
    });

    expect(result.current.pendingId).toBe('resume');
    expect(navigate).not.toHaveBeenCalled();

    rerender({ isComplete: true });

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/home/resume');
    expect(result.current.pendingId).toBeNull();
  });

  it('clears a pending selection without navigating', () => {
    const navigate = jest.fn();
    const { result, rerender } = renderHook(
      ({ isComplete }) => usePendingBootLaunch({ isComplete, navigate }),
      { initialProps: { isComplete: false } }
    );

    act(() => {
      result.current.requestInternal('projects', '/home/projects');
    });
    act(() => {
      result.current.clearPending();
    });

    expect(result.current.pendingId).toBeNull();

    rerender({ isComplete: true });
    expect(navigate).not.toHaveBeenCalled();
  });
});
