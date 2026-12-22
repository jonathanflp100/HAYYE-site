import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

const TONE_CLASSES: Record<Tone, string> = {
  success: 'text-emerald-800',
  warning: 'text-amber-800',
  danger: 'text-red-800',
  neutral: 'text-[#163A2B]/75',
};

export const StatusText: React.FC<{
  label: string;
  tone?: Tone;
}> = ({ label, tone = 'neutral' }) => {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}>
      {tone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
      {tone === 'warning' && <Clock className="w-3.5 h-3.5 shrink-0" />}
      {tone === 'danger' && <XCircle className="w-3.5 h-3.5 shrink-0" />}
      {tone === 'neutral' && <AlertCircle className="w-3.5 h-3.5 shrink-0 opacity-65" />}
      <span>{label}</span>
    </span>
  );
};
