import { EmptyModule, Metric, ProvenanceTag, SceneFrame } from '@/design';
import { MathBlock } from '@/design/MathBlock';
import { Pictogram } from '@/design/pictograms';
import { useReducedMotion } from '@/stage/useReducedMotion';
import { businessMetrics, paperMeta, splits } from '@/data/selectors';
import { int } from '@/data/format';
import type { SceneProps } from '@/types';

const millions = (n: number) => `${Number.isInteger(n / 1e6) ? n / 1e6 : (n / 1e6).toFixed(1)}M`;

/** Act 1, scene 1: the scale of the problem. Everything here is the paper's (paper_data.json). */
export default function Problem({ step, mode }: SceneProps) {
  const present = mode === 'present';
  const reduced = useReducedMotion();
  const scale = paperMeta()?.production_scale;
  const sp = splits();
  const biz = businessMetrics();

  const rulesSplit = sp?.find((s) => s.id === 'rulebased');
  const esdRdSplit = sp?.find((s) => s.id === 'esd_rd');
  const esdZsSplit = sp?.find((s) => s.id === 'esd_zs');
  const rawSplit = sp?.find((s) => s.id === 'rawcleansed');

  const rules = rulesSplit?.traffic_pct;
  const esd = sp ? sp.filter((s) => s.id.startsWith('esd')).reduce((n, s) => n + s.traffic_pct, 0) : undefined;
  const raw = rawSplit?.traffic_pct;

  const leads = [
    'every swipe arrives as a messy string, and has to become one merchant out of millions.',
    `out of 100 receipts, ${raw ?? '?'} arrive raw: the old system could not match them.`,
    'unmatched receipts turn into inquiry calls.',
  ];

  const tex =
    rulesSplit && esdRdSplit && esdZsSplit && rawSplit
      ? String.raw`\text{WA} = ${rulesSplit.weight}\,A_{\text{rule}} + ${esdRdSplit.weight}\,A_{\text{ESD\_RD}} + ${esdZsSplit.weight}\,A_{\text{ESD\_ZS}} + ${rawSplit.weight}\,A_{\text{raw}}`
      : null;

  return (
    <SceneFrame
      lead={leads[Math.min(step, 2)]}
      phd={
        <>
          <p className="mb-m1">the paper scores every model with one weighted accuracy, weighted by how much traffic each split carries.</p>
          {tex ? <MathBlock tex={tex} /> : <EmptyModule label="weighted accuracy formula" reason="dataset_splits weights missing" />}
        </>
      }
    >
      {!scale || !sp || rules == null || esd == null || raw == null ? (
        <EmptyModule label="the paper's production numbers" reason="paper_data.json is missing production_scale or dataset_splits" className="flex-1" />
      ) : step === 0 ? (
        <div className="grid flex-1 content-center gap-m6 @q-m/scene:grid-cols-3">
          {(
            [
              ['pos', `${millions(scale.daily_transactions)}+`, 'transactions a day'],
              ['catalogue', millions(scale.merchant_catalog_size), 'merchants to choose from'],
              ['clock', String(scale.latency_sla_ms), 'ms to answer, each'],
            ] as const
          ).map(([glyph, value, label]) => (
            <div key={glyph} className="flex flex-col items-start gap-m3 border-t-2 border-ink pt-m3">
              <span className="inline-grid place-items-center border-2 border-ink bg-sage p-m2 text-navy">
                <Pictogram name={glyph} size={present ? 96 : 48} decorative />
              </span>
              <Metric value={value} label={label} prov="paper" large />
            </div>
          ))}
        </div>
      ) : step === 1 ? (
        <HundredReceipts rules={rules} esd={esd} raw={raw} ruleCount={scale.legacy_rule_count} reduced={reduced} present={present} />
      ) : (
        <div className="grid flex-1 content-center gap-m6 @q-m/scene:grid-cols-2">
          <div className="flex flex-col gap-m3 border-t-2 border-ink pt-m3">
            {biz ? (
              <>
                <Metric value={`+${biz.after.all - biz.before.all} pp`} label={`coverage after deployment: ${biz.before.all}% to ${biz.after.all}%`} prov="paper" large />
                <p className="max-w-[34ch] text-body">the extra {biz.after.raw}% is rawcleansed traffic the old system never matched. more matches means fewer inquiry calls.</p>
              </>
            ) : (
              <EmptyModule label="coverage" reason="table_4_business_metrics missing" />
            )}
          </div>
          <div className="flex flex-col gap-m3 border-t-2 border-ink pt-m3">
            {biz ? (
              <>
                <Metric value={`$${(biz.after.annual_savings_usd / 1e6).toFixed(1)}M`} unit="a year" label="the authors' estimate of savings" prov="paper" large />
                <p className="max-w-[34ch] text-body">an estimate from the authors, not something we measured.</p>
              </>
            ) : (
              <EmptyModule label="savings" reason="table_4_business_metrics missing" />
            )}
          </div>
        </div>
      )}
    </SceneFrame>
  );
}

/** 100 modules, one per receipt: rules (ink), string distance (silver), rawcleansed (hatch). Fills in order. */
function HundredReceipts({ rules, esd, raw, ruleCount, reduced, present }: { rules: number; esd: number; raw: number; ruleCount: number; reduced: boolean; present: boolean }) {
  const nRules = Math.round(rules);
  const nEsd = Math.round(esd);
  const cells = Array.from({ length: 100 }, (_, i) => (i < nRules ? 'rule' : i < nRules + nEsd ? 'esd' : 'raw'));
  return (
    <div className="flex flex-1 flex-col gap-m4 @q-l/scene:flex-row @q-l/scene:items-center @q-l/scene:gap-m8">
      <div
        role="img"
        aria-label={`out of 100 receipts: ${nRules} handled by rules, ${nEsd} by string distance, ${raw} rawcleansed`}
        className="grid shrink-0 grid-cols-10 gap-[4px]"
        style={{ width: present ? 408 : 'min(100%, 360px)', aspectRatio: '1' }}
      >
        {cells.map((c, i) => (
          <span
            key={i}
            className={`border-2 border-ink ${c === 'rule' ? 'bg-ink' : c === 'esd' ? 'bg-baseline' : 'hatch bg-paper'}`}
            style={reduced ? undefined : { animation: `fill-in 220ms var(--ease) ${i * 14}ms both` }}
          />
        ))}
        <style>{`@keyframes fill-in { from { opacity: 0; transform: scale(0.4) } to { opacity: 1; transform: none } }`}</style>
      </div>
      <ul className="flex min-w-0 flex-col gap-m3 text-body">
        <Legend swatch="bg-ink" n={nRules} label="handled by rules" note={`about ${int(ruleCount)} hand-written patterns`} />
        <Legend swatch="bg-baseline" n={nEsd} label="handled by string distance" note="close-enough spelling matches" />
        <Legend swatch="hatch bg-paper" n={raw} label="rawcleansed: the hard 20%" note="raw, uncleaned descriptors the old system could not match" />
        <li>
          <ProvenanceTag prov="paper" />
        </li>
      </ul>
    </div>
  );
}

function Legend({ swatch, n, label, note }: { swatch: string; n: number; label: string; note: string }) {
  return (
    <li className="flex items-start gap-m2">
      <span aria-hidden className={`mt-[6px] h-m4 w-m4 shrink-0 border-2 border-ink ${swatch}`} />
      <span>
        <span className="text-heading tabular-nums">{n}</span> <span className="font-semibold">{label}</span>
        <span className="block text-muted">{note}</span>
      </span>
    </li>
  );
}
