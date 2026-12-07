interface WakeLockSentinelLike { release(): Promise<void>; }
interface WakeLockLike { request(type: 'screen'): Promise<WakeLockSentinelLike>; }

/** Keeps the screen awake during timed play, where the browser allows it. Fails quietly. */
export class ScreenWakeLock {
    private sentinel: WakeLockSentinelLike | null = null;

    async acquire(): Promise<void> {
        const wakeLock = (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock;
        if (!wakeLock || this.sentinel) return;
        try {
            this.sentinel = await wakeLock.request('screen');
        } catch {
            this.sentinel = null;
        }
    }

    release(): void {
        void this.sentinel?.release().catch(() => undefined);
        this.sentinel = null;
    }
}
