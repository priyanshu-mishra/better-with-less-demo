import { useMemo } from "react";
import { useMedia } from "@/stage/useReducedMotion";
import { EmptyModule, SceneFrame } from "@/design";
import { Assembly } from "@/design/assembly";
import { LogRuler } from "@/design/charts";
import { ms } from "@/data/format";
import { getEval, getPreset, presetModel, quizPresets } from "@/data/selectors";
import { QUIZ } from "@/data/quiz";
import { params } from "@/data/format";
import type { SceneProps } from "@/types";
import { BpeRow } from "./local/BpeRow";
import { Tally } from "./local/Tally";

const WRITER = "prop_decoder";

/**
 * Act 0. Four real-style bank receipts run through our trained Writer with real traces, misses included.
 * Step 0 shows Q1 alone, steps 1 to 4 play Q1 to Q4 through the Assembly, step 5 is the computed tally.
 */
export default function Open({ step, mode, active }: SceneProps) {
  const present = mode === "present";
  const narrow = useMedia("(max-width: 700px)");
  const mid = useMedia("(max-width: 1100px)");
  const asmSize = present ? "hero" : narrow ? "sm" : mid ? "md" : "hero";
  const presets = quizPresets();
  const writerRow = getEval(WRITER);
  const pm = writerRow?.params_m;

  const quizIndex = step <= 0 ? 0 : Math.min(step, 4) - 1;
  const preset = presets?.[quizIndex] ?? getPreset(QUIZ[quizIndex].presetId);
  const showTally = step >= 5;

  // The ruler shows the Writer's measured latency for the receipt on screen, against the 100 ms budget.
  const marks = useMemo(() => {
    if (step < 1 || step > 4) return [];
    const t = presetModel(preset?.id ?? "", WRITER, "base");
    return t
      ? [
          {
            id: preset!.id,
            label: `q${QUIZ[quizIndex].q}`,
            value: t.latency_ms,
            valueLabel: ms(t.latency_ms),
            modelId: WRITER,
          },
        ]
      : [];
  }, [preset, step, quizIndex]);

  const footerExtra = (
    <span className="text-label wdth-75 font-semibold text-muted">
      working replication of Ding et al. (2025) · our{" "}
      {pm != null ? `${params(pm)}-parameter ` : ""}Writer, trained by us
    </span>
  );

  if (!presets || presets.length === 0 || !preset) {
    return (
      <SceneFrame
        display
        lead="the quiz traces are missing from this build."
        footerExtra={footerExtra}
      >
        <EmptyModule
          label="quiz traces"
          reason="shared/precomputed_traces.json has no quiz presets"
          className="flex-1"
        />
      </SceneFrame>
    );
  }

  return (
    <SceneFrame
      display={false}
      footerExtra={footerExtra}
      figureClassName={present ? "justify-between gap-m2" : "gap-m3"}
      phd={
        <>
          <p className="mb-m1 text-body">
            what the writer actually reads: the{" "}
            <span className="font-semibold">bpe-500 tokens</span> of{" "}
            {preset.raw_text}. ␣ marks a space.
          </p>
          <BpeRow tokens={preset.tokenization?.bpe_500} />
        </>
      }
    >
      {showTally ? (
        <Tally presets={presets} modelId={WRITER} />
      ) : (
        <>
          <Assembly
            key={preset.id}
            preset={preset}
            modelId={WRITER}
            variant="base"
            size={asmSize}
            play={active && step >= 1}
            rest={step === 0 ? "start" : "end"}
            showPictogram
          />
          <div className="-mb-m1 flex shrink-0 flex-col gap-m2 @q-l/scene:flex-row @q-l/scene:items-end @q-l/scene:gap-m6">
            <p
              className={`shrink-0 text-ink @q-l/scene:order-2 @q-l/scene:max-w-none ${
                step === 0
                  ? "max-w-[38ch] text-body leading-snug @q-l/scene:w-[46%]"
                  : "max-w-[24ch] text-lead @q-l/scene:w-[34%]"
              }`}
            >
              {step === 0
                ? `live PyTorch demo · can you decode this raw card receipt? press → to watch our ${pm != null ? `${params(pm)}-parameter ` : ""}Writer read four real-style test receipts.`
                : `the trap: ${QUIZ[quizIndex].trap}.`}
            </p>
            <div className="min-w-0 flex-1 @q-l/scene:order-1">
              <LogRuler
                marks={marks}
                domain={[1, 1000]}
                sla={100}
                slaLabel="100 ms budget"
                labelPx={present ? 18 : 14}
                summary={`The Writer's measured latency per quiz receipt so far, against the 100 millisecond budget. ${marks.map((m) => `${m.label} ${m.valueLabel}`).join(", ") || "none played yet"}.`}
              />
            </div>
          </div>
        </>
      )}
    </SceneFrame>
  );
}
