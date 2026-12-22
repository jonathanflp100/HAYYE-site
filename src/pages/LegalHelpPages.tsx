import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, ShieldCheck, FileText, HelpCircle } from 'lucide-react';
import { HayyeLogo } from '../components/BotanicalDecors';

const PublicInfoLayout: React.FC<{
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, children }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] flex flex-col md:shadow-[0_24px_64px_rgba(22,58,43,0.12)]">
        <header className="sticky top-0 z-20 h-14 px-4 bg-[#FBF8F2]/95 backdrop-blur-md border-b border-[#163A2B]/10 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3]"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
          <HayyeLogo size="sm" />
        </header>

        <main className="flex-1 px-6 py-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F6EFE3] text-[#163A2B] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#163A2B]">{title}</h1>
          </div>
          <div className="space-y-4 text-sm text-[#163A2B]/80 leading-relaxed">{children}</div>
        </main>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => (
  <PublicInfoLayout title="Termos de Uso" icon={<FileText className="w-5 h-5" />}>
    <p>
      Bem-vindo à <strong>HAYYE</strong>. Ao criar sua conta e utilizar nossa plataforma, você concorda com estes Termos de Uso.
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      1. Finalidade e Orientação
    </h2>
    <p>
      A HAYYE oferece suplementos integrativos, conteúdos educativos e ferramentas de acompanhamento. Nenhum produto ou conteúdo disponibilizado no aplicativo substitui avaliação médica, nutricional ou prescrição de profissional habilitado.
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      2. Cadastro e Indicações
    </h2>
    <p>
      As informações fornecidas no cadastro devem ser verdadeiras e atualizadas. O vínculo de indicação direta é registrado no momento do cadastro quando informado um código válido, respeitando as regras vigentes da plataforma.
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      3. Perfis Profissionais
    </h2>
    <p>
      O acesso à tabela de valores diferenciados para profissionais de saúde depende de verificação documental e aprovação cadastral pela equipe HAYYE.
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      4. Pedidos e Pagamentos
    </h2>
    <p>
      Todos os valores finais, descontos e totais são calculados e validados no servidor no momento da criação do pedido.
    </p>
  </PublicInfoLayout>
);

export const PrivacyPage: React.FC = () => (
  <PublicInfoLayout title="Política de Privacidade" icon={<ShieldCheck className="w-5 h-5" />}>
    <p>
      A sua privacidade é fundamental para a <strong>HAYYE</strong>. Tratamos seus dados pessoais em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      1. Dados Coletados
    </h2>
    <p>
      Coletamos apenas os dados necessários para o funcionamento da conta, processamento de pedidos, entrega e validação de registro profissional (nome, e-mail, telefone, data de nascimento, localização, endereços e documento profissional quando enviado).
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      2. Armazenamento e Segurança
    </h2>
    <p>
      Documentos de comprovação profissional são armazenados em área privada com acesso restrito ao titular e à equipe de verificação. Seus dados nunca são comercializados a terceiros.
    </p>
    <h2 className="font-display text-xl font-semibold text-[#163A2B] pt-2">
      3. Direitos do Titular
    </h2>
    <p>
      Você pode solicitar a atualização ou exclusão de seus dados pessoais a qualquer momento através dos nossos canais de atendimento.
    </p>
  </PublicInfoLayout>
);

export const HelpPage: React.FC = () => (
  <PublicInfoLayout title="Ajuda e Suporte" icon={<HelpCircle className="w-5 h-5" />}>
    <p>
      Estamos aqui para apoiar você em cada etapa da sua jornada na HAYYE.
    </p>
    <div className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3">
      <h2 className="font-display text-xl font-semibold text-[#163A2B]">
        Dúvidas frequentes
      </h2>
      <div>
        <p className="font-semibold text-[#163A2B]">Como funciona a instalação no celular?</p>
        <p className="text-xs text-[#163A2B]/75 mt-1">
          No Android, toque em "Instalar app" no banner superior ou no menu do navegador. No iPhone (Safari), toque em Compartilhar e depois em "Adicionar à Tela de Início".
        </p>
      </div>
      <div>
        <p className="font-semibold text-[#163A2B]">Sou profissional de saúde, como valido meu cadastro?</p>
        <p className="text-xs text-[#163A2B]/75 mt-1">
          Após entrar na conta, acesse Perfil &gt; "Sou profissional de saúde", preencha seu conselho e envie seu documento para análise.
        </p>
      </div>
      <div>
        <p className="font-semibold text-[#163A2B]">Como acompanho meu pedido?</p>
        <p className="text-xs text-[#163A2B]/75 mt-1">
          Em "Meus pedidos", você visualiza a linha do tempo completa de atualização e o código de rastreio assim que despachado.
        </p>
      </div>
    </div>

    <div className="rounded-[20px] border border-[#163A2B]/12 p-5 flex items-start gap-3">
      <Mail className="w-5 h-5 text-[#24533F] shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-[#163A2B]">Atendimento humano</p>
        <p className="text-xs text-[#163A2B]/75 mt-1">
          Para suporte sobre pedidos, cadastro ou dúvidas técnicas, escreva para{' '}
          <a href="mailto:suporte@hayye.com.br" className="font-semibold text-[#163A2B] underline">
            suporte@hayye.com.br
          </a>
          .
        </p>
      </div>
    </div>
  </PublicInfoLayout>
);
