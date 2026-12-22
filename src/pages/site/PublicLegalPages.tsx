import React from 'react';
import { FileText, Scale, ShieldCheck } from 'lucide-react';
import { PageSeo } from '../../components/site/PageSeo';

export const PublicTermsPage: React.FC = () => {
  return (
    <>
      <PageSeo
        title="Termos de uso · HAYYE Saúde Integrativa"
        description="Termos e condições gerais de navegação do site institucional HAYYE (em revisão jurídica)."
        path="/termos"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 space-y-8">
        <div className="space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
            <Scale className="w-3.5 h-3.5 text-amber-700" />
            Em revisão jurídica
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
            Termos de Uso
          </h1>
          <p className="text-sm text-[#163A2B]/65">
            Documento provisório em revisão jurídica para o site institucional informativo da HAYYE.
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-[#163A2B]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              1. Finalidade do site institucional
            </h2>
            <p>
              Este site tem caráter exclusivamente informativo e institucional, apresentando a marca HAYYE, seu catálogo público de suplementos, programas para profissionais e conteúdos educativos. Compras, cadastros de conta e acompanhamento pessoal ocorrem exclusivamente no aplicativo oficial (PWA).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              2. Caráter educativo e ausência de prescrição
            </h2>
            <p>
              As descrições de produtos, vídeos, aulas, receitas e relatos apresentados nesta vitrine não constituem diagnóstico médico, prescrição clínica nem substituem orientação de profissional de saúde habilitado.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              3. Programas de indicação e HAYYE Rewards
            </h2>
            <p>
              As regras de comissão direta de primeiro nível e os critérios de campanha do programa HAYYE Rewards — exclusivo para profissionais aprovados — seguem as condições vigentes publicadas dentro do aplicativo, sem garantia de ganhos fixos.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              4. Propriedade intelectual e alterações
            </h2>
            <p>
              Marcas, textos, fotografias e materiais visuais pertencem à HAYYE ou são exibidos mediante autorização. Este texto provisório encontra-se em revisão jurídica e poderá ser atualizado antes da versão definitiva.
            </p>
          </section>
        </div>
      </div>
    </>
  );
};

export const PublicPrivacyPage: React.FC = () => {
  return (
    <>
      <PageSeo
        title="Política de privacidade · HAYYE Saúde Integrativa"
        description="Política provisória de privacidade e tratamento de dados do site institucional HAYYE (em revisão jurídica)."
        path="/privacidade"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 space-y-8">
        <div className="space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
            Em revisão jurídica
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#163A2B]">
            Política de Privacidade
          </h1>
          <p className="text-sm text-[#163A2B]/65">
            Documento provisório em revisão jurídica em conformidade com os princípios da LGPD.
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-[#163A2B]/10 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-[#163A2B]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              1. Dados coletados neste site
            </h2>
            <p>
              O site institucional não possui área autenticada nem coleta dados de saúde. Quando você preenche voluntariamente um formulário de contato ou interesse profissional, coletamos apenas nome, e-mail, telefone (opcional), assunto e mensagem para retorno da nossa equipe.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              2. Registro do código de indicação (?ref)
            </h2>
            <p>
              Caso você acesse este site por meio de um link de indicação contendo o parâmetro <code>?ref=CODIGO</code>, esse código é salvo localmente no navegador (<code>localStorage</code>) para preservar a atribuição da indicação ao direcioná-lo para o aplicativo.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              3. Relatos e mídias da comunidade
            </h2>
            <p>
              Os depoimentos exibidos em Histórias passam por revisão prévia e dependem de consentimento explícito do autor registrado no aplicativo, preservando o modo de exibição escolhido (nome, iniciais ou anônimo).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#163A2B]">
              4. Direitos do titular e revisão
            </h2>
            <p className="flex items-start gap-2">
              <FileText className="w-4 h-4 text-[#24533F] shrink-0 mt-1" />
              <span>
                Solicitações de acesso, atualização ou exclusão de contatos enviados pelos formulários podem ser feitas pela página Contato. Este texto provisório encontra-se em revisão jurídica.
              </span>
            </p>
          </section>
        </div>
      </div>
    </>
  );
};
