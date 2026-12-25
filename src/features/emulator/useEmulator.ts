import { useState, useEffect, useCallback } from 'react';
import { EmulatorManager } from './EmulatorManager';
import {
  EmulatorStatus,
  EmulatorLogEntry,
  DownloadProgress,
  ScreenDimensions,
} from './types';

export function useEmulator() {
  const manager = EmulatorManager.getInstance();
  const [status, setStatus] = useState<EmulatorStatus>(manager.getStatus());
  const [logs, setLogs] = useState<EmulatorLogEntry[]>(manager.getLogs());
  const [progress, setProgress] = useState<DownloadProgress | null>(manager.getDownloadProgress());
  const [screenDimensions, setScreenDimensions] = useState<ScreenDimensions>(
    manager.getScreenDimensions()
  );
  const [error, setError] = useState<string | null>(manager.getLastError());

  useEffect(() => {
    const unsubState = manager.onStateChange((newStatus) => {
      setStatus(newStatus);
      setError(manager.getLastError());
    });

    const unsubLog = manager.onLog((newLog) => {
      setLogs((prev) => [...prev.slice(-200), newLog]);
    });

    const unsubProgress = manager.onProgress((newProgress) => {
      setProgress(newProgress);
    });

    const unsubScreen = manager.onScreenSize((dims) => {
      setScreenDimensions(dims);
    });

    return () => {
      unsubState();
      unsubLog();
      unsubProgress();
      unsubScreen();
    };
  }, [manager]);

  const boot = useCallback(() => manager.boot(), [manager]);
  const bootWithSnapshotFastResume = useCallback(
    () => manager.bootWithSnapshotFastResume(),
    [manager]
  );
  const stop = useCallback(() => manager.stop(), [manager]);
  const restart = useCallback(() => manager.restart(), [manager]);
  const destroy = useCallback(() => manager.destroy(), [manager]);
  const lockMouse = useCallback(() => manager.lockMouse(), [manager]);
  const goFullscreen = useCallback(() => manager.goFullscreen(), [manager]);

  const captureAndSaveSnapshot = useCallback(
    (name: string, description?: string, tags?: string[]) =>
      manager.captureAndSaveSnapshot(name, description, tags),
    [manager]
  );
  const restoreSnapshotById = useCallback(
    (id: string) => manager.restoreSnapshotById(id),
    [manager]
  );
  const gracefulShutdown = useCallback(
    (timeoutMs?: number) => manager.gracefulShutdown(timeoutMs),
    [manager]
  );
  const safeRestart = useCallback(
    (mode?: 'guest-reboot' | 'emulator-reset') => manager.safeRestart(mode),
    [manager]
  );

  return {
    status,
    logs,
    progress,
    screenDimensions,
    error,
    isOperationLocked: manager.getIsOperationLocked(),
    activeOperation: manager.getActiveOperation(),
    boot,
    bootWithSnapshotFastResume,
    stop,
    restart,
    destroy,
    lockMouse,
    goFullscreen,
    captureAndSaveSnapshot,
    restoreSnapshotById,
    gracefulShutdown,
    safeRestart,
  };
}
