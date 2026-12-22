import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { HayyeLogo } from '../components/BotanicalDecors';

export const ResetPasswordPage: React.FC = () => {
  const { user, clearPasswordRecovery } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    if (password.length < 6) {
      showToast('A nova senha deve ter pelo menos 6 caracteres.', 'error');
      return;
    }

    if (password !== confirm) {
      showToast('As senhas não coincidem.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        showToast(error.message || 'Não foi possível atualizar a senha.', 'error');
        return;
      }

      clearPasswordRecovery();
      showToast('Senha atualizada com sucesso!', 'success');
      navigate(user ? '/inicio' : '/entrar', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] flex flex-col md:shadow-[0_24px_64px_rgba(22,58,43,0.12)]">
        <header className="px-6 pt-8 pb-3">
          <HayyeLogo size="sm" />
        </header>

        <div className="px-6 py-4 flex-1">
          <h1 className="font-display text-3xl font-semibold text-[#163A2B]">
            Definir nova senha
          </h1>
          <p className="text-sm text-[#163A2B]/70 mt-1">
            Escolha uma nova senha segura para sua conta HAYYE.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="new-pass">
                Nova senha
              </label>
              <div className="relative">
                <input
                  id="new-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-11 pl-4 pr-11 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] focus:outline-none focus:border-[#24533F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Alternar visibilidade da senha"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#163A2B]/60"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="confirm-pass">
                Confirmar nova senha
              </label>
              <input
                id="confirm-pass"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] focus:outline-none focus:border-[#24533F]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/entrar" className="text-xs font-medium text-[#24533F] underline underline-offset-2">
              Voltar para Entrar
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
