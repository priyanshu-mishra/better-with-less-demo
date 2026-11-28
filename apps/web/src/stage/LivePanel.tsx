import { useEffect, useState } from 'react';
import { Button } from '@/design/Button';
import { EmptyModule } from '@/design/EmptyModule';
import { ProvenanceTag } from '@/design/ProvenanceTag';
import { useLive } from '@/data/live';
import { OverlayField } from './OverlayField';
import { usePresenter } from './PresenterProvider';

/** The optional live engine (FastAPI). The static programme never needs it. */
export function LivePanel({ placement }: { placement: 'stage' | 'viewport' }) {
  const p = usePresenter();
  const live = useLive();
  const [url, setUrl] = useState(live.baseUrl);
  useEffect(() => setUrl(live.baseUrl), [live.baseUrl]);

  return (
    <OverlayField label="live engine" onClose={p.closeOverlay} placement={placement}>
      <div className="flex flex-wrap items-center gap-m2">
        <ProvenanceTag prov={live.online ? 'live' : 'pending'}>{live.online ? 'online' : 'offline'}</ProvenanceTag>
        {live.checking && <span className="label text-muted">checking</span>}
      </div>
      <p className="text-[16px] leading-[24px]">
        The programme runs entirely from saved results. When the PyTorch engine is running, receipts you type run on the real models, in real time.
      </p>
      <form
        className="flex flex-col gap-m2"
        onSubmit={(e) => {
          e.preventDefault();
          live.setBaseUrl(url);
        }}
      >
        <label className="flex flex-col gap-m1">
          <span className="label">engine address</span>
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            spellCheck={false}
            className="min-h-[56px] border-2 border-ink bg-paper px-m2 font-mono text-mono text-ink"
          />
        </label>
        <div className="flex flex-wrap gap-m2">
          <Button type="submit">use this address</Button>
          <Button variant="secondary" onClick={() => void live.recheck()}>
            check again
          </Button>
        </div>
      </form>
      {live.online ? (
        <dl className="flex flex-col gap-m1 text-[16px] leading-[24px]">
          <div className="flex gap-m2"><dt className="label w-[160px] text-muted">device</dt><dd>{live.health.device}</dd></div>
          <div className="flex gap-m2"><dt className="label w-[160px] text-muted">catalogue</dt><dd>{live.health.catalog_size ?? 'unknown'}</dd></div>
          <div className="flex gap-m2"><dt className="label w-[160px] text-muted">ping</dt><dd>{live.health.latency_ms} ms</dd></div>
          <div className="flex gap-m2"><dt className="label w-[160px] text-muted">models</dt><dd>{live.health.models_loaded?.join(', ') || 'none reported'}</dd></div>
        </dl>
      ) : (
        <EmptyModule label="live engine offline" reason={`nothing answered at ${live.baseUrl}. Start the server, or paste a Colab tunnel address.`} />
      )}
    </OverlayField>
  );
}
