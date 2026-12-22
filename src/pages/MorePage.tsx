import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Bot,
  ChevronRight,
  ClipboardList,
  HeartHandshake,
  HelpCircle,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';

export const MorePage: React.FC = () => {
  const { profile } = useAuth();
  const isApprovedProfessional =
    profile?.role === 'profissional' && profile?.professional_status === 'aprovado';

  const items = [
    ...(isApprovedProfessional
      ? [
          {
            to: '/rewards',
            label: 'Rewards',
            description: 'Reconhecimento e benefícios exclusivos para profissionais',
            icon: Award,
            highlight: true,
          },
        ]
      : []),
    {
      to: '/conteudos',
      label: 'Conteúdos',
      description: 'Artigos, guias e estudos sobre saúde integrativa',
      icon: BookOpen,
    },
    {
      to: '/assistente',
      label: 'Assistente',
      description: 'Apoio inteligente para dúvidas sobre bem-estar',
      icon: Bot,
    },
    {
      to: '/hayye-care',
      label: 'HAYYE Care',
      description: 'Programa de acompanhamento contínuo',
      icon: HeartHandshake,
    },
    {
      to: '/historias',
      label: 'Histórias',
      description: 'Relatos reais de quem cuida da saúde com a HAYYE',
      icon: Sparkles,
    },
    {
      to: '/pedidos',
      label: 'Meus pedidos',
      description: 'Histórico de compras, itens e códigos de rastreio',
      icon: ClipboardList,
    },
    {
      to: '/perfil',
      label: 'Perfil',
      description: 'Seus dados, endereços e cadastro profissional',
      icon: User,
    },
    {
      to: '/ajuda',
      label: 'Ajuda',
      description: 'Perguntas frequentes e atendimento humano',
      icon: HelpCircle,
    },
  ];

  return (
    <AppShell title="Mais">
      <div className="px-4 pt-4 pb-8 space-y-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center justify-between gap-3.5 rounded-[20px] p-4 transition-colors ${
                item.highlight
                  ? 'bg-[#163A2B] text-[#FBF8F2] shadow-[0_8px_20px_rgba(22,58,43,0.14)]'
                  : 'bg-[#F6EFE3] text-[#163A2B] hover:bg-[#EFE4D1]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    item.highlight
                      ? 'bg-[#C9A35A] text-[#163A2B]'
                      : 'bg-[#FBF8F2] text-[#24533F]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.7} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{item.label}</p>
                  <p
                    className={`text-xs truncate ${
                      item.highlight ? 'text-[#FBF8F2]/75' : 'text-[#163A2B]/65'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 shrink-0 ${
                  item.highlight ? 'text-[#C9A35A]' : 'text-[#163A2B]/50'
                }`}
              />
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
};
