import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getStoredReferral } from '../lib/referral';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { BotanicalSprig, HayyeLogo } from '../components/BotanicalDecors';

export const RegisterPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [country, setCountry] = useState('Brasil');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [refCode, setRefCode] = useState(() => getStoredReferral() || '');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  if (user) {
    return <Navigate to="/inicio" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    if (!acceptedTerms) {
      showToast('Você precisa aceitar os Termos e a Política de Privacidade.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('A senha deve ter pelo menos 6 caracteres.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedRef = refCode.trim().toUpperCase();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            birth_date: birthDate || null,
            country: country.trim() || 'Brasil',
            city: city.trim(),
            ref_code: normalizedRef || null,
            terms_accepted_at: new Date().toISOString(),
          },
        },
      });

      if (error) {
        showToast(error.message || 'Não foi possível criar sua conta.', 'error');
        return;
      }

      if (data.session) {
        showToast('Conta criada com sucesso. Bem-vindo à HAYYE!', 'success');
        navigate('/inicio', { replace: true });
      } else {
        setConfirmationSent(true);
        showToast('Cadastro realizado! Verifique seu e-mail para confirmar.', 'success');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmationSent) {
    return (
      <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
        <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] p-6 flex flex-col justify-center items-center text-center">
          <div className="w-16 h-16 rounded-full bg-[#F6EFE3] border border-[#C9A35A]/40 flex items-center justify-center mb-5">
            <CheckCircle2 className="w-8 h-8 text-[#163A2B]" strokeWidth={1.6} />
          </div>
          <HayyeLogo size="md" />
          <h1 className="font-display text-3xl font-semibold text-[#163A2B] mt-5">
            Confirme seu e-mail
          </h1>
          <p className="text-sm text-[#163A2B]/75 mt-2 max-w-[320px] leading-relaxed">
            Enviamos um link de confirmação para <strong>{email}</strong>. Após confirmar, acesse sua conta normalmente.
          </p>
          <Link
            to="/entrar"
            className="mt-7 w-full h-12 rounded-[20px] gold-cta-gradient text-[#163A2B] font-semibold text-sm flex items-center justify-center"
          >
            Ir para Entrar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] relative overflow-hidden flex flex-col md:shadow-[0_24px_64px_rgba(22,58,43,0.12)]">
        <BotanicalSprig className="w-36 h-36 text-[#163A2B]/6 absolute -top-4 -right-6 pointer-events-none" />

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

        <div className="px-6 pb-10 pt-2 flex-1 relative z-10">
          <h1 className="font-display text-3xl font-semibold text-[#163A2B]">Criar conta</h1>
          <p className="text-sm text-[#163A2B]/70 mt-1">
            Inicie sua jornada de saúde integrativa na HAYYE.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-name">
                Nome completo
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-email">
                E-mail
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-phone">
                  Telefone
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full h-11 px-3.5 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-birth">
                  Nascimento
                </label>
                <input
                  id="reg-birth"
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] focus:outline-none focus:border-[#24533F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-country">
                  País
                </label>
                <input
                  id="reg-country"
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Brasil"
                  className="w-full h-11 px-3.5 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-city">
                  Cidade
                </label>
                <input
                  id="reg-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className="w-full h-11 px-3.5 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm text-[#163A2B] placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-password">
                Senha
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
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

            <div>
              <label className="block text-xs font-medium text-[#163A2B]/80 mb-1.5" htmlFor="reg-ref">
                Código de indicação (opcional)
              </label>
              <input
                id="reg-ref"
                type="text"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value.toUpperCase())}
                placeholder="Ex.: HAYYE123"
                className="w-full h-11 px-4 rounded-[14px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-sm uppercase tracking-wider text-[#163A2B] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#163A2B]/40 focus:outline-none focus:border-[#24533F]"
              />
            </div>

            <label className="flex items-start gap-3 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-[#163A2B] shrink-0"
              />
              <span className="text-xs text-[#163A2B]/80 leading-relaxed">
                Li e aceito os{' '}
                <Link to="/termos" className="font-semibold text-[#163A2B] underline underline-offset-2">
                  Termos de Uso
                </Link>{' '}
                e a{' '}
                <Link to="/privacidade" className="font-semibold text-[#163A2B] underline underline-offset-2">
                  Política de Privacidade
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-[20px] bg-[#163A2B] text-[#FBF8F2] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60 transition-colors mt-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Criando conta...' : 'Criar minha conta'}
            </button>
          </form>

          <p className="text-center text-xs text-[#163A2B]/70 mt-6">
            Já tem uma conta?{' '}
            <Link to="/entrar" className="font-semibold text-[#163A2B] underline underline-offset-2">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
