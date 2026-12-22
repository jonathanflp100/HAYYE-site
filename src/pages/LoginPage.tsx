import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { BotanicalSprig, HayyeLogo } from '../components/BotanicalDecors';

export const LoginPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/inicio" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        showToast('E-mail ou senha inválidos. Verifique seus dados.', 'error');
        return;
      }

      showToast('Bem-vindo de volta!', 'success');
      navigate('/inicio', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] relative overflow-hidden flex flex-col md:shadow-[0_24px_64px_rgba(22,58,43,0.12)]">
        <BotanicalSprig className="w-40 h-40 text-[#163A2B]/6 absolute -top-6 -right-8 pointer-events-none" />

        <header className="px-4 pt-6 pb-3 flex items-center gap-3 relative z-10">
          <Link
            to="/boas-vindas"
            aria-label="Voltar"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <HayyeLogo size="sm" />
        </header>

        <div className="px-6 py-6 flex-1 flex flex-col justify-between relative z-10">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#163A2B]">Entrar</h1>
            <p className="text-sm text-[#163A2B]/70 mt-1">
              Acesse sua conta para acompanhar pedidos e cuidados.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="login-email">
                  E-mail
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#163A2B]/80" htmlFor="login-password">
                    Senha
                  </label>
                  <Link
                    to="/recuperar-senha"
                    className="text-xs font-medium text-[#24533F] hover:text-[#163A2B] underline underline-offset-2"
                  >
                    Esqueci minha senha
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sua senha"
                    className="w-full h-11 pl-4 pr-11 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#163A2B]/60 hover:text-[#163A2B]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-[20px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-transform active:scale-[0.99] mt-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          </div>

          <div className="pt-8 pb-4 text-center space-y-3">
            <p className="text-xs text-[#163A2B]/70">
              Ainda não tem conta?{' '}
              <Link to="/cadastro" className="font-semibold text-[#163A2B] underline underline-offset-2">
                Criar conta
              </Link>
            </p>
            <Link
              to="/ajuda"
              className="inline-block text-xs text-[#163A2B]/60 hover:text-[#163A2B]"
            >
              Precisa de ajuda?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
