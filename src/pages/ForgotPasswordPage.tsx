import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../hooks/useToast';
import { HayyeLogo } from '../components/BotanicalDecors';

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/nova-senha`,
      });

      if (error) {
        showToast(error.message || 'Não foi possível enviar o e-mail.', 'error');
        return;
      }

      setSent(true);
      showToast('Link de recuperação enviado!', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] flex flex-col md:shadow-[0_24px_64px_rgba(22,58,43,0.12)]">
        <header className="px-4 pt-6 pb-3 flex items-center gap-3">
          <Link
            to="/entrar"
            aria-label="Voltar"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <HayyeLogo size="sm" />
        </header>

        <div className="px-6 py-6 flex-1">
          {sent ? (
            <div className="mt-8 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#F6EFE3] flex items-center justify-center mb-4">
                <MailCheck className="w-7 h-7 text-[#163A2B]" strokeWidth={1.6} />
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#163A2B]">
                Verifique seu e-mail
              </h1>
              <p className="text-sm text-[#163A2B]/75 mt-2 max-w-[300px] leading-relaxed">
                Se houver uma conta associada a <strong>{email}</strong>, você receberá as instruções para definir uma nova senha.
              </p>
              <Link
                to="/entrar"
                className="mt-7 w-full h-12 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] font-semibold text-sm flex items-center justify-center"
              >
                Voltar para Entrar
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#163A2B]">
                Recuperar senha
              </h1>
              <p className="text-sm text-[#163A2B]/70 mt-1 leading-relaxed">
                Informe o e-mail cadastrado para receber o link de redefinição de senha.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="rec-email">
                    E-mail
                  </label>
                  <input
                    id="rec-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Enviando...' : 'Enviar link de recuperação'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
