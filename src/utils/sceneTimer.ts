import { Timer } from 'three';

/**
 * Shared Three.js `Timer` wrapper replacing the deprecated `THREE.Clock`.
 * Supports the Page Visibility API so switching tabs never causes physics spikes.
 */
class SceneTimer {
  private timer: Timer;
  private connected = false;
  private lastDelta = 0.016;
  private elapsed = 0;

  constructor() {
    this.timer = new Timer();
  }

  public connect(): void {
    if (this.connected || typeof document === 'undefined') return;
    this.timer.connect(document);
    this.connected = true;
  }

  public disconnect(): void {
    if (!this.connected) return;
    this.timer.disconnect();
    this.connected = false;
  }

  public reset(): void {
    this.timer.reset();
    this.lastDelta = 0.016;
    this.elapsed = 0;
  }

  /** Advance the shared timer once per rendered frame. */
  public update(timestamp?: number): void {
    this.timer.update(timestamp);
    this.lastDelta = Math.min(Math.max(this.timer.getDelta(), 0), 0.05);
    this.elapsed = this.timer.getElapsed();
  }

  /** Clamped frame delta in seconds (0..0.05 s) for stable Earth physics. */
  public getDelta(): number {
    return this.lastDelta;
  }

  /** Elapsed simulation time in seconds. */
  public getElapsed(): number {
    return this.elapsed;
  }

  public dispose(): void {
    this.disconnect();
    this.timer.dispose();
  }
}

export const sceneTimer = new SceneTimer();
