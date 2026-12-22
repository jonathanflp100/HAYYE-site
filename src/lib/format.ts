import type { OrderStatus, ProfessionalStatus, UserRole } from '../types';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number | null | undefined): string {
  const num = typeof value === 'number' && !Number.isNaN(value) ? value : 0;
  return brlFormatter.format(num);
}

export function formatDateBR(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeBR(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getFirstName(fullName?: string | null): string {
  if (!fullName) return 'Visitante';
  const trimmed = fullName.trim();
  if (!trimmed) return 'Visitante';
  return trimmed.split(/\s+/)[0];
}

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function getRoleLabel(role?: UserRole | null, professionalStatus?: ProfessionalStatus): string {
  if (role === 'profissional') {
    if (professionalStatus === 'aprovado') return 'Profissional de saúde aprovado';
    if (professionalStatus === 'pendente') return 'Profissional (em análise)';
    if (professionalStatus === 'recusado') return 'Profissional (cadastro recusado)';
    return 'Profissional de saúde';
  }
  if (role === 'indicado') return 'Cliente indicado';
  return 'Cliente avulso';
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; bgClass: string; textClass: string; dotClass: string }
> = {
  pagamento_pendente: {
    label: 'Pagamento pendente',
    bgClass: 'bg-amber-50 border border-amber-200',
    textClass: 'text-amber-800',
    dotClass: 'bg-amber-500',
  },
  pago: {
    label: 'Pago',
    bgClass: 'bg-emerald-50 border border-emerald-200',
    textClass: 'text-emerald-800',
    dotClass: 'bg-emerald-600',
  },
  em_separacao: {
    label: 'Em separação',
    bgClass: 'bg-[#F6EFE3] border border-[#C9A35A]/40',
    textClass: 'text-[#163A2B]',
    dotClass: 'bg-[#C9A35A]',
  },
  enviado: {
    label: 'Enviado',
    bgClass: 'bg-sky-50 border border-sky-200',
    textClass: 'text-sky-800',
    dotClass: 'bg-sky-600',
  },
  entregue: {
    label: 'Entregue',
    bgClass: 'bg-[#163A2B]/10 border border-[#163A2B]/20',
    textClass: 'text-[#163A2B]',
    dotClass: 'bg-[#163A2B]',
  },
  cancelado: {
    label: 'Cancelado',
    bgClass: 'bg-rose-50 border border-rose-200',
    textClass: 'text-rose-800',
    dotClass: 'bg-rose-600',
  },
  devolvido: {
    label: 'Devolvido',
    bgClass: 'bg-stone-100 border border-stone-300',
    textClass: 'text-stone-700',
    dotClass: 'bg-stone-500',
  },
};

export const COMMISSION_STATUS_META: Record<
  import('../types').CommissionStatus,
  { label: string; bgClass: string; textClass: string; dotClass: string }
> = {
  pendente: {
    label: 'Pendente',
    bgClass: 'bg-amber-50 border border-amber-200',
    textClass: 'text-amber-800',
    dotClass: 'bg-amber-500',
  },
  aprovada: {
    label: 'Aprovada',
    bgClass: 'bg-sky-50 border border-sky-200',
    textClass: 'text-sky-800',
    dotClass: 'bg-sky-600',
  },
  disponivel: {
    label: 'Disponível',
    bgClass: 'bg-emerald-50 border border-emerald-200',
    textClass: 'text-emerald-800',
    dotClass: 'bg-emerald-600',
  },
  paga: {
    label: 'Paga',
    bgClass: 'bg-[#163A2B]/10 border border-[#163A2B]/20',
    textClass: 'text-[#163A2B]',
    dotClass: 'bg-[#163A2B]',
  },
  estornada: {
    label: 'Estornada',
    bgClass: 'bg-rose-50 border border-rose-200',
    textClass: 'text-rose-800',
    dotClass: 'bg-rose-600',
  },
};

export const PIX_KEY_TYPE_LABELS: Record<import('../types').PixKeyType, string> = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  email: 'E-mail',
  telefone: 'Telefone',
  aleatoria: 'Chave aleatória',
};

