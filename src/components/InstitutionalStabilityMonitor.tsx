import React from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  EmergencyResolutionRecord,
  NationalMetrics,
  StabilityMetricKey,
  StabilitySeverity,
} from '../types/game';
import { evaluateInstitutionalStability } from '../data/institutionalStability';

interface InstitutionalStabilityMonitorProps {
  metrics: NationalMetrics;
  currentMonth: number;
  addressedStabilityMonths: Partial<Record<StabilityMetricKey, number>>;
  emergencyResolutions: EmergencyResolutionRecord[];
  onTriggerEmergencyCheck: (metricKey: StabilityMetricKey) => void;
}

const SEVERITY_TEXT_CLASS: Record<StabilitySeverity, string> = {
  Nominal: 'text-emerald-700',
  Elevated: 'text-amber-800',
  Severe: 'text-orange-700',
  Critical: 'text-red-700',
};

const BAR_FILL_CLASS: Record<StabilitySeverity, string> = {
  Nominal: 'bg-emerald-600',
  Elevated: 'bg-amber-500',
  Severe: 'bg-orange-600',
  Critical: 'bg-red-700',
};

function SeverityIcon({ severity }: { severity: StabilitySeverity }) {
  if (severity === 'Critical') {
    return <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (severity === 'Severe' || severity === 'Elevated') {
    return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

export const InstitutionalStabilityMonitor: React.FC<
  InstitutionalStabilityMonitorProps
> = ({
  metrics,
  currentMonth,
  addressedStabilityMonths,
  emergencyResolutions,
  onTriggerEmergencyCheck,
}) => {
  const { overallSeverity, statuses, breachedKeys } =
    evaluateInstitutionalStability(metrics);

  const latestResolution =
    emergencyResolutions.length > 0
      ? emergencyResolutions[emergencyResolutions.length - 1]
      : null;

  return (
    <section
      aria-label="Institutional Stability Monitor"
      className={`rounded-xl border bg-white p-5 space-y-4 ${
        breachedKeys.length > 0 ? 'border-red-300' : 'border-[#E4DFD5]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
            <Activity className="h-4 w-4 text-[#0F1F38]" aria-hidden="true" />
            <span>Institutional Stability Monitor</span>
          </h2>
          <span className="text-xs text-stone-500">
            · Historical Guardrail Watch
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-stone-500">
            Threshold breach triggers emergency review
          </span>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${SEVERITY_TEXT_CLASS[overallSeverity]}`}
          >
            <SeverityIcon severity={overallSeverity} />
            <span>
              {overallSeverity === 'Critical'
                ? 'Constitutional Emergency'
                : `${overallSeverity} Stability`}
            </span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:divide-x md:divide-[#EFECE4]">
        {statuses.map((item, idx) => {
          const addressedThisMonth =
            addressedStabilityMonths[item.metricKey] === currentMonth;

          return (
            <div
              key={item.metricKey}
              className={`space-y-2.5 ${idx > 0 ? 'md:pl-5' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-stone-600">
                    {item.label}
                  </p>
                  <p
                    className={`mt-0.5 font-mono-num text-xl font-bold ${
                      item.breached ? 'text-red-800' : 'text-stone-900'
                    }`}
                  >
                    {item.formattedValue}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${SEVERITY_TEXT_CLASS[item.severity]}`}
                >
                  <SeverityIcon severity={item.severity} />
                  <span>{item.severity}</span>
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-stone-500">
                  <span>Limit: {item.thresholdLabel}</span>
                  <span
                    className={
                      item.breached
                        ? 'font-semibold text-red-700'
                        : 'text-stone-600'
                    }
                  >
                    {item.marginLabel}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200"
                  role="progressbar"
                  aria-label={`${item.label} proximity to historical danger threshold`}
                  aria-valuenow={item.proximityPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full transition-all duration-200 ${BAR_FILL_CLASS[item.severity]}`}
                    style={{ width: `${item.proximityPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-stone-500">
                <span>{item.historicalReference}</span>
                {item.breached && (
                  <button
                    type="button"
                    onClick={() => onTriggerEmergencyCheck(item.metricKey)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2.5 py-1 font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap"
                  >
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {addressedThisMonth
                        ? 'Re-open Crisis Action'
                        : 'Address Now'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {latestResolution && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE4] pt-3 text-xs text-stone-600">
          <span>
            <strong className="text-stone-800">
              Last Emergency Response (Month{' '}
              {String(latestResolution.month).padStart(2, '0')}):
            </strong>{' '}
            {latestResolution.chosenOptionTitle}
            {latestResolution.customDirectiveNote
              ? ` · “${latestResolution.customDirectiveNote}”`
              : ''}
          </span>
          <span className="font-mono-num text-stone-500">
            Post-action reading: {latestResolution.resolvedValueLabel}
            {latestResolution.stillBreached ? ' · Watch Ongoing' : ' · Stabilized'}
          </span>
        </div>
      )}
    </section>
  );
};
