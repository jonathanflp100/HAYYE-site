import React, { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useSiteSettings } from '../../hooks/useSiteSettings';

export type LeadInterest = 'contato' | 'profissional' | 'parceria' | 'consulta';

interface LeadFormProps {
  defaultInterest?: LeadInterest;
  lockInterest?: boolean;
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  focusSignal?: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LeadForm: React.FC<LeadFormProps> = ({
  defaultInterest = 'contato',
  lockInterest = false,
  title = 'Envie sua mensagem',
  subtitle = 'Nossa equipe responderá o mais breve possível.',
  submitLabel = 'Enviar mensagem',
  focusSignal = 0,
}) => {
  const { refCode } = useSiteSettings();
  const baseId = useId();
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState<LeadInterest>(defaultInterest);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setInterest(defaultInterest);
  }, [defaultInterest]);

  useEffect(() => {
    if (focusSignal > 0 && !submitted) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 380);
      return () => window.clearTimeout(timer);
    }
  }, [focusSignal, submitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail) {
      toast.error('Preencha seu nome e e-mail.');
      return;
    }

    if (!EMAIL_RE.test(cleanEmail)) {
      toast.error('Informe um endereço de e-mail válido.');
      return;
    }

    if (!supabase) {
      toast.error('Conexão com o serviço indisponível no momento.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('site_leads').insert({
        name: cleanName,
        email: cleanEmail,
        phone: phone.trim() || null,
        interest,
        message: message.trim() || null,
        ref_code: refCode || null,
      });

      if (error) {
        toast.error(error.message || 'Não foi possível enviar seu contato agora.');
        return;
      }

      setSubmitted(true);
      toast.success('Mensagem enviada com sucesso!');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-3xl bg-[#F6EFE3] border border-[#C9A35A]/35 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#163A2B] text-[#C9A35A] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display text-2xl font-semibold text-[#163A2B]">
          Recebemos seu contato
        </h3>
        <p className="text-sm text-[#163A2B]/75 max-w-md mx-auto leading-relaxed">
          Obrigado por falar com a HAYYE. Nossa equipe analisará sua solicitação e retornará pelos dados informados.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="text-xs font-semibold text-[#24533F] underline underline-offset-4 cursor-pointer"
        >
          Enviar outra mensagem
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl bg-white border border-[#163A2B]/10 p-6 sm:p-8 space-y-5 shadow-[0_12px_32px_rgba(22,58,43,0.05)]"
    >
      <div className="space-y-1">
        <h3 className="font-display text-2xl font-semibold text-[#163A2B]">{title}</h3>
        <p className="text-sm text-[#163A2B]/70">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${baseId}-name`}
            className="block text-xs font-medium text-[#163A2B]/80"
          >
            Nome completo *
          </label>
          <input
            ref={nameInputRef}
            id={`${baseId}-name`}
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            className="w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${baseId}-email`}
            className="block text-xs font-medium text-[#163A2B]/80"
          >
            E-mail *
          </label>
          <input
            id={`${baseId}-email`}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className="w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${baseId}-phone`}
            className="block text-xs font-medium text-[#163A2B]/80"
          >
            WhatsApp / Telefone
          </label>
          <input
            id={`${baseId}-phone`}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
            className="w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
          />
        </div>

        {!lockInterest && (
          <div className="space-y-1.5">
            <label
              htmlFor={`${baseId}-interest`}
              className="block text-xs font-medium text-[#163A2B]/80"
            >
              Assunto
            </label>
            <select
              id={`${baseId}-interest`}
              value={interest}
              onChange={(e) => setInterest(e.target.value as LeadInterest)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
            >
              <option value="contato">Contato geral</option>
              <option value="profissional">Sou profissional de saúde</option>
              <option value="consulta">Avaliação / HAYYE Care</option>
              <option value="parceria">Parceria</option>
            </select>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`${baseId}-msg`}
          className="block text-xs font-medium text-[#163A2B]/80"
        >
          Mensagem
        </label>
        <textarea
          id={`${baseId}-msg`}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Como podemos ajudar você?"
          className="w-full p-3.5 rounded-xl bg-[#FBF8F2] border border-[#163A2B]/15 text-sm text-[#163A2B] focus:outline-none focus:ring-2 focus:ring-[#163A2B]/30"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto gold-cta-gradient text-[#163A2B] font-semibold text-sm px-7 h-11 rounded-full inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer whitespace-nowrap"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {submitting ? 'Enviando...' : submitLabel}
      </button>
    </form>
  );
};
