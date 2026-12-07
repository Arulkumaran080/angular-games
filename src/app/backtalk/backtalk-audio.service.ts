import { Service, signal } from '@angular/core';

/** Longest clip we record, so nobody fills the phone with a speech. */
export const MAX_CLIP_SECONDS = 6;

/** Samples quieter than this count as silence when trimming a clip's ends. */
const SILENCE_THRESHOLD = 0.02;
/** Silence kept before and after the sound, so words don't start abruptly. */
const SILENCE_PADDING_SECONDS = 0.08;

export type RecordingError = 'unsupported' | 'denied' | 'failed';

type AudioSessionType = 'auto' | 'playback' | 'play-and-record';

/**
 * Safari's Audio Session API (iOS 16.4+). 'play-and-record' while the mic is open, 'playback'
 * otherwise: that sends clips to the loudspeaker instead of the quiet earpiece and plays them
 * even when the ring/silent switch is on silent.
 */
function setAudioSession(type: AudioSessionType): void {
    const session = (navigator as Navigator & { audioSession?: { type: AudioSessionType } }).audioSession;
    if (session) session.type = type;
}

/**
 * Records short microphone clips and plays them forwards or backwards.
 * One clip records and one clip plays at a time.
 */
@Service()
export class BacktalkAudioService {
    readonly recording = signal(false);
    /** Seconds recorded so far in the current take. */
    readonly elapsed = signal(0);
    /** Id of the clip that is playing, or null. */
    readonly playingId = signal<string | null>(null);

    private context: AudioContext | null = null;
    private recorder: MediaRecorder | null = null;
    private stream: MediaStream | null = null;
    private chunks: Blob[] = [];
    private timer: ReturnType<typeof setInterval> | null = null;
    private stopTimer: ReturnType<typeof setTimeout> | null = null;
    private finish: ((buffer: AudioBuffer | null) => void) | null = null;
    private source: AudioBufferSourceNode | null = null;

    get supported(): boolean {
        return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
    }

    /**
     * Starts recording. Resolves with the trimmed clip once `stopRecording()` is called
     * or the time limit is reached; resolves null if nothing usable was captured.
     * Rejects with a RecordingError if the microphone can't be used.
     */
    async record(): Promise<AudioBuffer | null> {
        if (!this.supported) throw 'unsupported' satisfies RecordingError;
        this.stopPlayback();
        setAudioSession('play-and-record');
        this.audioContext();

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true },
            });
        } catch (error) {
            setAudioSession('playback');
            const denied = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
            throw (denied ? 'denied' : 'failed') satisfies RecordingError;
        }

        return new Promise((resolve) => {
            this.finish = resolve;
            this.chunks = [];
            const recorder = new MediaRecorder(this.stream!);
            this.recorder = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) this.chunks.push(event.data);
            };
            recorder.onstop = () => void this.decodeTake(recorder.mimeType);

            recorder.start();
            this.recording.set(true);
            this.elapsed.set(0);
            const startedAt = performance.now();
            this.timer = setInterval(() => this.elapsed.set((performance.now() - startedAt) / 1000), 100);
            this.stopTimer = setTimeout(() => this.stopRecording(), MAX_CLIP_SECONDS * 1000);
        });
    }

    stopRecording(): void {
        if (this.recorder?.state === 'recording') this.recorder.stop();
        this.clearTimers();
        this.recording.set(false);
    }

    /** Plays a clip; calling again with the playing clip's id stops it. */
    play(id: string, buffer: AudioBuffer): void {
        const wasPlaying = this.playingId() === id;
        this.stopPlayback();
        if (wasPlaying) return;

        setAudioSession('playback');
        const context = this.audioContext();
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => {
            if (this.source === source) {
                this.source = null;
                this.playingId.set(null);
            }
        };
        this.source = source;
        this.playingId.set(id);
        source.start();
    }

    stopPlayback(): void {
        const source = this.source;
        this.source = null;
        this.playingId.set(null);
        source?.stop();
    }

    /** Stops everything and lets go of the microphone. */
    release(): void {
        if (this.recorder?.state === 'recording') {
            this.recorder.onstop = null;
            this.recorder.stop();
        }
        this.clearTimers();
        this.recording.set(false);
        this.releaseStream();
        this.stopPlayback();
        this.finish?.(null);
        this.finish = null;
    }

    reverse(buffer: AudioBuffer): AudioBuffer {
        const reversed = this.audioContext().createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
            reversed.copyToChannel(buffer.getChannelData(channel).slice().reverse(), channel);
        }
        return reversed;
    }

    /** Loudest sample in each of `count` equal slices, from 0 to 1, for drawing a waveform. */
    peaks(buffer: AudioBuffer, count: number): number[] {
        const data = buffer.getChannelData(0);
        const size = Math.max(1, Math.floor(data.length / count));
        const peaks: number[] = [];
        for (let i = 0; i < count; i++) {
            let max = 0;
            for (let j = i * size; j < Math.min((i + 1) * size, data.length); j++) {
                max = Math.max(max, Math.abs(data[j]));
            }
            peaks.push(max);
        }
        const loudest = Math.max(...peaks, 0.01);
        return peaks.map((peak) => peak / loudest);
    }

    private async decodeTake(mimeType: string): Promise<void> {
        const resolve = this.finish;
        this.finish = null;
        this.releaseStream();
        if (!resolve) return;

        try {
            const blob = new Blob(this.chunks, { type: mimeType });
            const decoded = await this.audioContext().decodeAudioData(await blob.arrayBuffer());
            resolve(this.trimSilence(decoded));
        } catch {
            resolve(null);
        }
    }

    /** Cuts quiet lead-in and tail, otherwise the reversed clip starts with dead air. */
    private trimSilence(buffer: AudioBuffer): AudioBuffer | null {
        const data = buffer.getChannelData(0);
        let start = 0;
        while (start < data.length && Math.abs(data[start]) < SILENCE_THRESHOLD) start++;
        let end = data.length - 1;
        while (end > start && Math.abs(data[end]) < SILENCE_THRESHOLD) end--;
        if (end - start < buffer.sampleRate * 0.1) return null;

        const padding = Math.round(buffer.sampleRate * SILENCE_PADDING_SECONDS);
        start = Math.max(0, start - padding);
        end = Math.min(data.length, end + padding);

        const trimmed = this.audioContext().createBuffer(buffer.numberOfChannels, end - start, buffer.sampleRate);
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
            trimmed.copyToChannel(buffer.getChannelData(channel).slice(start, end), channel);
        }
        return trimmed;
    }

    private audioContext(): AudioContext {
        this.context ??= new AudioContext();
        if (this.context.state === 'suspended') void this.context.resume();
        return this.context;
    }

    private releaseStream(): void {
        this.stream?.getTracks().forEach((track) => track.stop());
        this.stream = null;
        this.recorder = null;
        setAudioSession('playback');
    }

    private clearTimers(): void {
        if (this.timer) clearInterval(this.timer);
        if (this.stopTimer) clearTimeout(this.stopTimer);
        this.timer = null;
        this.stopTimer = null;
    }
}
