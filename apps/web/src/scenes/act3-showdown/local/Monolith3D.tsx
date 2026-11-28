import { useState, type CSSProperties, type ReactNode } from 'react';
import { params, times } from '@/data';
import { Glyph } from '@/design';
import { useScene } from '@/stage/SceneContext';
import { useReducedMotion } from '@/stage/useReducedMotion';
import './Monolith3D.css';

interface CubePalette {
  front: string;
  back: string;
  right: string;
  left: string;
  top: string;
  bottom: string;
}

const LLM_PALETTE: CubePalette = {
  front: '#002EFF',
  right: '#001EA8',
  left: '#001578',
  top: '#002D49',
  back: '#00198C',
  bottom: '#00123A',
};

const WRITER_PALETTE: CubePalette = {
  front: '#FE7C3E',
  right: '#D95F24',
  left: '#B84B17',
  top: '#E86B2E',
  back: '#B84B17',
  bottom: '#943A0B',
};

function Cube3D({
  size,
  palette,
  style,
  frontContent,
}: {
  size: number;
  palette: CubePalette;
  style?: CSSProperties;
  frontContent?: ReactNode;
}) {
  const half = size / 2;
  return (
    <div className="monolith-cube" style={{ width: size, height: size, ...style }}>
      <div
        className="monolith-face grid place-items-center text-white"
        style={{ backgroundColor: palette.front, transform: `translateZ(${half}px)` }}
      >
        {frontContent}
      </div>
      <div
        className="monolith-face"
        style={{ backgroundColor: palette.back, transform: `rotateY(180deg) translateZ(${half}px)` }}
      />
      <div
        className="monolith-face"
        style={{ backgroundColor: palette.right, transform: `rotateY(90deg) translateZ(${half}px)` }}
      />
      <div
        className="monolith-face"
        style={{ backgroundColor: palette.left, transform: `rotateY(-90deg) translateZ(${half}px)` }}
      />
      <div
        className="monolith-face"
        style={{ backgroundColor: palette.top, transform: `rotateX(90deg) translateZ(${half}px)` }}
      />
      <div
        className="monolith-face"
        style={{ backgroundColor: palette.bottom, transform: `rotateX(-90deg) translateZ(${half}px)` }}
      />
    </div>
  );
}

export interface Monolith3DProps {
  llmParams: number;
  writerParams: number;
}

/** True-volume 3D isometric parameter monolith comparison: Qwen2.5-0.5B vs The Writer. */
export function Monolith3D({ llmParams, writerParams }: Monolith3DProps) {
  const { active } = useScene();
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const ratio = llmParams / writerParams;
  const bigPx = 124;
  const smallPx = Math.max(16, Math.round(bigPx / Math.cbrt(ratio)));
  const scaleText = times(llmParams, writerParams);
  const orbiting = active && !reducedMotion && !paused;

  const rigH = 148;
  const floorDepth = 152;
  const floorBottomOffset = 10;
  const floorTop = rigH - floorBottomOffset - floorDepth / 2 + 1;

  return (
    <div className="flex flex-col gap-m2">
      <div className="relative flex min-h-[204px] flex-col items-stretch justify-between gap-m2 border-2 @q-s/scene:flex-row @q-s/scene:items-center @q-s/scene:gap-m3 border-ink bg-paper px-m3 py-m2">
        <div
          className="monolith-stage flex h-[236px] min-w-0 flex-none @q-s/scene:flex-1 items-center justify-center overflow-hidden @q-s/scene:h-[184px] @q-s/scene:overflow-visible"
          role="img"
          aria-label={`3D true-volume parameter comparison: Qwen2.5-0.5B-Instruct (${params(llmParams)} parameters) is ${scaleText} the volume of The Writer (${params(writerParams)} parameters)`}
        >
          <div
            className="monolith-rig relative"
            data-orbit={orbiting ? 'on' : 'off'}
            style={{ width: 236, height: rigH }}
          >
            <div
              className="monolith-floor"
              aria-hidden="true"
              style={{ left: 0, top: floorTop, width: 236, height: floorDepth }}
            />
            <Cube3D
              size={bigPx}
              palette={LLM_PALETTE}
              style={{ left: 22, bottom: floorBottomOffset }}
              frontContent={<Glyph name="llm" size={52} />}
            />
            <Cube3D
              size={smallPx}
              palette={WRITER_PALETTE}
              style={{ left: 184, bottom: floorBottomOffset }}
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-m2 @q-s/scene:flex-col @q-s/scene:items-end @q-s/scene:self-stretch @q-s/scene:py-[2px]">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={reducedMotion}
            className="label inline-flex min-h-[36px] items-center border-2 border-ink bg-paper px-m2 text-ink transition-colors duration-d1 ease-programme hover:bg-sage hover:text-navy focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ink disabled:cursor-not-allowed disabled:border-dashed disabled:border-muted disabled:text-muted"
          >
            {paused || reducedMotion ? 'Orbit 3D' : 'Pause motion'}
          </button>

          <div className="flex flex-col items-end border-2 border-ink bg-paper px-m2 py-m1 text-right">
            <span className="text-[36px] font-semibold leading-none tracking-tight tabular-nums text-ink">
              {scaleText}
            </span>
            <span className="label text-muted">3d volume</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-m2">
        <div className="flex min-w-0 items-start gap-m1">
          <span
            className="mt-[4px] h-[16px] w-[16px] shrink-0 border-2 border-ink"
            style={{ backgroundColor: '#002EFF' }}
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-col">
            <span className="text-[19px] font-semibold leading-tight text-ink">Qwen2.5-0.5B-Instruct</span>
            <span className="label flex items-center gap-[4px] text-muted">
              <Glyph name="chip" size={20} />
              {params(llmParams)} parameters
            </span>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-m1">
          <span
            className="mt-[4px] h-[16px] w-[16px] shrink-0 border-2 border-ink"
            style={{ backgroundColor: '#FE7C3E' }}
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-col">
            <span className="text-[19px] font-semibold leading-tight text-ink">The Writer</span>
            <span className="label flex items-center gap-[4px] text-muted">
              <Glyph name="chip" size={20} />
              {params(writerParams)} parameters
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
