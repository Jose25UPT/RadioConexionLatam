import type { ReactNode } from 'react';

interface DeviceFrameProps {
  children: ReactNode;
}

/** Marco de dispositivo para las vistas previas sociales. */
export default function DeviceFrame({ children }: DeviceFrameProps) {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      {/* Halo */}
      <div className="pointer-events-none absolute -inset-3 rounded-[52px] bg-gradient-to-b from-white/[0.06] to-transparent blur-xl" />

      {/* Cuerpo */}
      <div className="relative rounded-[44px] border border-white/10 bg-gradient-to-b from-ink-800 to-ink-950 p-[7px] shadow-lift">
        {/* Botones laterales */}
        <div className="absolute -left-[3px] top-28 h-14 w-[3px] rounded-l bg-ink-700" />
        <div className="absolute -left-[3px] top-44 h-8 w-[3px] rounded-l bg-ink-700" />
        <div className="absolute -right-[3px] top-36 h-16 w-[3px] rounded-r bg-ink-700" />

        {/* Pantalla */}
        <div className="relative overflow-hidden rounded-[37px] bg-ink-950">
          <div className="absolute left-1/2 top-2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-ink-950 ring-1 ring-white/[0.06]" />
          <div className="relative h-[620px] overflow-hidden pt-8">
            <div className="no-scrollbar h-full overflow-y-auto">{children}</div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-2">
            <span className="h-1 w-24 rounded-full bg-white/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
