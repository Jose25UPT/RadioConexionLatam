import { useEffect, useRef } from 'react';

const GAP = 14;

/** Onda de la señal: sube junto al cursor y se agita mientras suena la radio. */
export default function SignalWave() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const area = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !area || !ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let pointer = -1;
    let energy = 0;
    let reach = 0;

    const draw = (time: number) => {
      const { clientWidth: width, clientHeight: height } = canvas;
      const t = time / 1000;
      const playing = document.body.classList.contains('rc-playing');
      energy += ((playing ? 1 : 0) - energy) * 0.05;
      reach += ((pointer >= 0 ? 1 : 0) - reach) * 0.08;

      ctx.clearRect(0, 0, width, height);
      const paint = ctx.createLinearGradient(0, 0, width, 0);
      paint.addColorStop(0, '#C026D3');
      paint.addColorStop(0.55, '#F0ABFC');
      paint.addColorStop(1, '#FCD34D');
      ctx.fillStyle = paint;

      for (let x = GAP / 2; x < width; x += GAP) {
        const idle = 0.1 + 0.07 * Math.sin(x * 0.012 + t * 1.1) + 0.04 * Math.sin(x * 0.045 - t * 1.7);
        const beat = energy * 0.45 * Math.abs(Math.sin(x * 0.09 + t * 5) * Math.sin(x * 0.021 - t * 2.3));
        const near = reach * 0.6 * Math.exp(-(((x - pointer) / 110) ** 2));
        const bar = Math.max(3, Math.min(1, idle + beat + near) * height);
        ctx.globalAlpha = Math.min(1, 0.35 + bar / height);
        ctx.fillRect(x - 1.5, height - bar, 3, bar);
      }
      if (!still) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw(0);
    };
    const move = (e: PointerEvent) => {
      pointer = e.clientX - canvas.getBoundingClientRect().left;
    };
    const leave = () => {
      pointer = -1;
    };

    // Solo consume batería mientras se ve en pantalla.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(draw);
    });
    const sized = new ResizeObserver(resize);
    sized.observe(canvas);
    seen.observe(canvas);
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full sm:h-28" />
  );
}
