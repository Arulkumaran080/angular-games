import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, output, viewChild } from '@angular/core';

export interface Stroke {
    color: string;
    /** Points as fractions of the pad's width and height, so the drawing survives resizes. */
    points: [number, number][];
}

/** Square paper the players draw on. Each pointer press, drag and lift becomes one stroke. */
@Component({
    selector: 'app-sketch-pad',
    host: { style: 'display: block' },
    styles: `
        canvas {
            display: block;
            width: 100%;
            aspect-ratio: 1;
            border-radius: var(--radius-lg);
            background: #fbf6ea;
            box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08), 0 18px 36px -20px rgb(0 0 0 / 0.8);
            touch-action: none;
            cursor: crosshair;
        }
        canvas.locked { cursor: default; }
    `,
    template: `
        <canvas #canvas role="img" [attr.aria-label]="label()" [class.locked]="!enabled()"
            (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="up($event)"></canvas>
    `,
})
export class SketchPadComponent {
    readonly strokes = input.required<Stroke[]>();
    readonly color = input('#1b1b2a');
    readonly enabled = input(true);
    readonly label = input('Drawing');
    readonly drawn = output<Stroke>();

    private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly destroyRef = inject(DestroyRef);
    private current: Stroke | null = null;
    private pointerId: number | null = null;

    constructor() {
        effect(() => {
            this.strokes();
            this.render();
        });

        afterNextRender(() => {
            const element = this.canvasRef()!.nativeElement;
            const observer = new ResizeObserver(() => this.resize());
            observer.observe(element);
            this.resize();
            this.destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    protected down(event: PointerEvent): void {
        if (!this.enabled() || this.pointerId !== null) return;
        event.preventDefault();
        this.pointerId = event.pointerId;
        this.canvasRef()?.nativeElement.setPointerCapture(event.pointerId);
        this.current = { color: this.color(), points: [this.point(event)] };
        this.render();
    }

    protected move(event: PointerEvent): void {
        if (!this.current || event.pointerId !== this.pointerId) return;
        const events = event.getCoalescedEvents?.() ?? [event];
        for (const e of events.length ? events : [event]) this.current.points.push(this.point(e));
        this.render();
    }

    protected up(event: PointerEvent): void {
        if (!this.current || event.pointerId !== this.pointerId) return;
        const stroke = this.current;
        this.current = null;
        this.pointerId = null;
        // A tap still counts: it becomes a dot.
        this.drawn.emit(stroke);
    }

    private point(event: PointerEvent): [number, number] {
        const rect = this.canvasRef()!.nativeElement.getBoundingClientRect();
        const clamp = (value: number) => Math.min(1, Math.max(0, value));
        return [clamp((event.clientX - rect.left) / rect.width), clamp((event.clientY - rect.top) / rect.height)];
    }

    private resize(): void {
        const element = this.canvasRef()?.nativeElement;
        if (!element) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 3);
        const size = Math.round(element.clientWidth * ratio);
        if (size && element.width !== size) {
            element.width = size;
            element.height = size;
        }
        this.render();
    }

    private render(): void {
        const element = this.canvasRef()?.nativeElement;
        const context = element?.getContext('2d');
        if (!element || !context) return;
        const size = element.width;
        context.clearRect(0, 0, size, size);
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.lineWidth = Math.max(3, size * 0.012);
        for (const stroke of this.current ? [...this.strokes(), this.current] : this.strokes()) {
            context.strokeStyle = stroke.color;
            context.fillStyle = stroke.color;
            const [first, ...rest] = stroke.points;
            if (!first) continue;
            if (!rest.length) {
                context.beginPath();
                context.arc(first[0] * size, first[1] * size, context.lineWidth / 2, 0, Math.PI * 2);
                context.fill();
                continue;
            }
            context.beginPath();
            context.moveTo(first[0] * size, first[1] * size);
            for (const [x, y] of rest) context.lineTo(x * size, y * size);
            context.stroke();
        }
    }
}
