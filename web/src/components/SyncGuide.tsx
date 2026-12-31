import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, HelpCircle, X } from 'lucide-react';
import {
  getSyncGuideScenario,
  SYNC_GUIDE_SCENARIOS,
} from '../sync/guide';

interface Props {
  onClose: () => void;
  onOpenPairing?: () => void;
}

export default function SyncGuide({ onClose, onOpenPairing }: Props) {
  const [scenarioId, setScenarioId] = useState<string>(SYNC_GUIDE_SCENARIOS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const scenario = getSyncGuideScenario(scenarioId);
  const step = scenario.steps[stepIndex] ?? scenario.steps[0];

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  function changeScenario(id: string) {
    setScenarioId(id);
    setStepIndex(0);
  }

  function goToStep(index: number) {
    setStepIndex(Math.max(0, Math.min(index, scenario.steps.length - 1)));
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-guide-title"
        className="relative w-full md:max-w-xl max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl md:rounded-2xl shadow-2xl"
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <HelpCircle size={19} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="sync-guide-title" className="text-base font-semibold text-gray-900">
              Guide de synchronisation
            </h2>
            <p className="text-xs text-gray-500">Une étape à la fois, sans manipuler tes clés</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 active:bg-gray-100"
            aria-label="Fermer le guide"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-5">
          <div>
            <label htmlFor="sync-guide-scenario" className="block text-xs font-medium text-gray-600 mb-1.5">
              Je veux…
            </label>
            <select
              id="sync-guide-scenario"
              value={scenarioId}
              onChange={event => changeScenario(event.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-gray-200 rounded-xl outline-none focus:border-indigo-500"
            >
              {SYNC_GUIDE_SCENARIOS.map(item => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">{scenario.description}</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-indigo-700">
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 font-semibold">
              Étape {stepIndex + 1} / {scenario.steps.length}
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${((stepIndex + 1) / scenario.steps.length) * 100}%` }}
              />
            </div>
          </div>

          <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">{step.title}</h3>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{step.body}</p>
            {step.command && (
              <pre className="overflow-x-auto rounded-xl bg-gray-900 text-gray-100 p-3 text-xs leading-relaxed">
                <code>{step.command}</code>
              </pre>
            )}
            {step.warning && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 leading-relaxed">
                <strong>Attention :</strong> {step.warning}
              </div>
            )}
          </section>

          {scenario.id === 'new-desktop' && onOpenPairing && (
            <button
              type="button"
              onClick={onOpenPairing}
              className="w-full min-h-[44px] rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-sm font-semibold"
            >
              Ouvrir Jumelage QR dans la PWA
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToStep(stepIndex - 1)}
              disabled={stepIndex === 0}
              className="min-h-[44px] px-4 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40"
            >
              <ArrowLeft size={16} /> Précédent
            </button>
            <div className="flex-1" />
            {stepIndex < scenario.steps.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center gap-1.5"
              >
                Suivant <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center gap-1.5"
              >
                <Check size={16} /> Terminer
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
