import React from 'react';
import { Database, AlertTriangle } from 'lucide-react';
import { missingSupabaseVars } from '../lib/supabase';
import { HayyeLogo, BotanicalSprig } from './BotanicalDecors';

export const SupabaseMissingView: React.FC = () => {
  return (
    <div className="min-h-dvh bg-[#EFE7D8] flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] rounded-[24px] bg-[#FBF8F2] p-7 shadow-lg border border-[#163A2B]/10 relative overflow-hidden">
        <BotanicalSprig className="w-32 h-32 text-[#163A2B]/8 absolute -top-6 -right-6 pointer-events-none" />
        <HayyeLogo size="md" />

        <div className="mt-6 flex items-center gap-3 text-amber-900 bg-amber-50 border border-amber-200 rounded-[16px] p-4">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700" strokeWidth={1.75} />
          <p className="text-sm font-medium leading-snug">
            Configuração do Supabase pendente para iniciar o aplicativo.
          </p>
        </div>

        <h1 className="font-display text-2xl font-semibold text-[#163A2B] mt-5">
          Variáveis de ambiente ausentes
        </h1>
        <p className="text-sm text-[#163A2B]/75 mt-2 leading-relaxed">
          Para conectar o HAYYE ao seu projeto Supabase existente (catálogo, autenticação, pedidos e storage), defina as seguintes variáveis de ambiente:
        </p>

        <ul className="mt-4 space-y-2">
          {missingSupabaseVars.map((envVar) => (
            <li
              key={envVar}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[14px] bg-[#F6EFE3] text-[#163A2B] text-xs font-mono"
            >
              <Database className="w-4 h-4 text-[#24533F] shrink-0" />
              <span>{envVar}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-[#163A2B]/65 mt-5 leading-relaxed">
          Adicione as variáveis no painel de ambiente (Secrets / <code className="font-mono">.env</code>) com a URL e a chave pública anônima do seu Supabase e recarregue a página.
        </p>
      </div>
    </div>
  );
};
