export type TiltAction = 'correct' | 'pass';

interface OrientationPermission {
    requestPermission?: () => Promise<'granted' | 'denied'>;
}

/** How far the screen must face the floor or ceiling (gravity along the screen normal, 0–1). */
const TRIGGER = 0.62;
/** The phone has to come back near upright before the next tilt counts. */
const NEUTRAL = 0.35;

/**
 * Turns "phone on your forehead" tilts into actions.
 *
 * Uses the share of gravity along the screen's normal, cos(beta)·cos(gamma), which is the same in
 * portrait and landscape: about 0 when the phone stands upright on a forehead, toward −1 when the
 * screen tips to face the floor (a nod: correct) and toward +1 when it faces the ceiling (head back: pass).
 */
export class TiltSensor {
    private armed = false;
    private listening = false;
    private readonly handler = (event: DeviceOrientationEvent) => this.read(event);

    constructor(private readonly onAction: (action: TiltAction) => void) {}

    static get available(): boolean {
        return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    }

    /**
     * Asks for motion access where the browser requires it (iOS). Must be called straight from a tap,
     * before any other await, or Safari refuses.
     */
    static async requestAccess(): Promise<boolean> {
        if (!TiltSensor.available) return false;
        const ctor = DeviceOrientationEvent as unknown as OrientationPermission;
        if (typeof ctor.requestPermission !== 'function') return true;
        try {
            return (await ctor.requestPermission()) === 'granted';
        } catch {
            return false;
        }
    }

    start(): void {
        if (this.listening || !TiltSensor.available) return;
        this.armed = false;
        this.listening = true;
        window.addEventListener('deviceorientation', this.handler);
    }

    stop(): void {
        this.listening = false;
        window.removeEventListener('deviceorientation', this.handler);
    }

    private read(event: DeviceOrientationEvent): void {
        if (event.beta === null || event.gamma === null) return;
        const rad = Math.PI / 180;
        const facing = Math.cos(event.beta * rad) * Math.cos(event.gamma * rad);

        if (Math.abs(facing) < NEUTRAL) {
            this.armed = true;
            return;
        }
        if (!this.armed) return;
        if (facing <= -TRIGGER) {
            this.armed = false;
            this.onAction('correct');
        } else if (facing >= TRIGGER) {
            this.armed = false;
            this.onAction('pass');
        }
    }
}
