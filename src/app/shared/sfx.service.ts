import { Service } from '@angular/core';

type Tone = { freq: number; duration: number; type?: OscillatorType; gain?: number; slideTo?: number; delay?: number };

/**
 * Tiny synthesised sound effects and haptics for the party games. Nothing is downloaded:
 * every sound is a short oscillator burst. Silently does nothing where Web Audio is missing.
 */
@Service()
export class SfxService {
    private context: AudioContext | null = null;

    /** Call from a tap handler first: iOS only lets audio start inside a user gesture. */
    unlock(): void {
        const context = this.ctx();
        if (context?.state === 'suspended') void context.resume();
    }

    tick(urgent = false): void {
        this.play([{ freq: urgent ? 1320 : 880, duration: 0.05, type: 'square', gain: 0.08 }]);
    }

    countdown(final = false): void {
        this.play([{ freq: final ? 1046 : 659, duration: final ? 0.35 : 0.15, type: 'triangle', gain: 0.25 }]);
    }

    correct(): void {
        this.play([
            { freq: 784, duration: 0.1, type: 'triangle', gain: 0.25 },
            { freq: 1175, duration: 0.18, type: 'triangle', gain: 0.25, delay: 0.09 },
        ]);
        this.vibrate(40);
    }

    pass(): void {
        this.play([{ freq: 440, duration: 0.22, type: 'sawtooth', gain: 0.1, slideTo: 220 }]);
        this.vibrate([20, 40, 20]);
    }

    boom(): void {
        this.play([
            { freq: 120, duration: 0.9, type: 'sawtooth', gain: 0.35, slideTo: 30 },
            { freq: 60, duration: 1.1, type: 'square', gain: 0.25, slideTo: 20 },
        ]);
        this.noise(0.8);
        this.vibrate([300, 80, 300]);
    }

    fanfare(): void {
        [523, 659, 784, 1046].forEach((freq, index) =>
            this.play([{ freq, duration: 0.18, type: 'triangle', gain: 0.22, delay: index * 0.12 }]),
        );
        this.vibrate([30, 60, 30]);
    }

    vibrate(pattern: number | number[]): void {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
    }

    private play(tones: Tone[]): void {
        const context = this.ctx();
        if (!context) return;
        const now = context.currentTime;
        for (const tone of tones) {
            const start = now + (tone.delay ?? 0);
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.type = tone.type ?? 'sine';
            osc.frequency.setValueAtTime(tone.freq, start);
            if (tone.slideTo) osc.frequency.exponentialRampToValueAtTime(tone.slideTo, start + tone.duration);
            gain.gain.setValueAtTime(tone.gain ?? 0.2, start);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
            osc.connect(gain).connect(context.destination);
            osc.start(start);
            osc.stop(start + tone.duration + 0.05);
        }
    }

    private noise(duration: number): void {
        const context = this.ctx();
        if (!context) return;
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
        const source = context.createBufferSource();
        const gain = context.createGain();
        gain.gain.value = 0.5;
        source.buffer = buffer;
        source.connect(gain).connect(context.destination);
        source.start();
    }

    private ctx(): AudioContext | null {
        if (this.context) return this.context;
        if (typeof AudioContext === 'undefined') return null;
        this.context = new AudioContext();
        return this.context;
    }
}
