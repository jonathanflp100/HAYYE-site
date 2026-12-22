import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ExternalLink, Instagram, Menu, MessageCircle, X, Youtube } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { buildWhatsappSupportHref } from '../../lib/siteConfig';
import { HayyeLogo } from '../BotanicalDecors';

const PRIMARY_NAV = [
  { to: '/produtos', label: 'Produtos' },
  { to: '/indique', label: 'Indique' },
  { to: '/rewards', label: 'Rewards' },
  { to: '/conteudos', label: 'Conteúdos' },
  { to: '/sobre', label: 'Sobre' },
];

const SECONDARY_NAV = [
  { to: '/cursos', label: 'Cursos' },
  { to: '/profissionais', label: 'Para profissionais' },
  { to: '/historias', label: 'Histórias' },
  { to: '/contato', label: 'Contato' },
];

export const SiteLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, appLink } = useSiteSettings();
  const [mobileOpen, setMobileOpen] = useState(false);

  const whatsappHref = buildWhatsappSupportHref(settings.support_whatsapp);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F2] text-[#163A2B]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#FBF8F2]/95 backdrop-blur-md border-b border-[#163A2B]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-[72px] flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0 focus:outline-none">
            <HayyeLogo variant="dark" size="md" />
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#163A2B]/80"
          >
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 transition-colors hover:text-[#163A2B] hover:underline underline-offset-4 ${
                    isActive ? 'text-[#163A2B] font-semibold underline' : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={appLink('/')}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-cta-gradient text-[#163A2B] text-xs sm:text-sm font-semibold px-4 sm:px-5 h-10 rounded-full inline-flex items-center gap-1.5 shadow-sm transition-transform active:scale-[0.99] whitespace-nowrap shrink-0"
            >
              Baixar o app
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
              className="lg:hidden p-2 rounded-lg border border-[#163A2B]/15 text-[#163A2B] bg-white cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#163A2B]/10 bg-[#FBF8F2] px-4 py-4 space-y-1">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-[#163A2B] text-[#FBF8F2]'
                      : 'text-[#163A2B] hover:bg-[#F6EFE3]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#163A2B] text-[#FBF8F2] border-t border-[#C9A35A]/20 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-4 space-y-4">
              <HayyeLogo variant="light" size="md" />
              <p className="text-sm text-[#FBF8F2]/75 leading-relaxed max-w-sm">
                Saúde integrativa com suplementação de alta pureza, educação continuada e acompanhamento prático no seu celular.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram da HAYYE"
                  className="w-9 h-9 rounded-full border border-[#FBF8F2]/20 flex items-center justify-center text-[#FBF8F2]/80 hover:text-[#C9A35A] hover:border-[#C9A35A] transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube da HAYYE"
                  className="w-9 h-9 rounded-full border border-[#FBF8F2]/20 flex items-center justify-center text-[#FBF8F2]/80 hover:text-[#C9A35A] hover:border-[#C9A35A] transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp da HAYYE"
                    className="w-9 h-9 rounded-full border border-[#FBF8F2]/20 flex items-center justify-center text-[#FBF8F2]/80 hover:text-[#C9A35A] hover:border-[#C9A35A] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#C9A35A]">
                Explorar
              </h3>
              <ul className="space-y-2 text-sm text-[#FBF8F2]/80">
                <li><Link to="/produtos" className="hover:text-[#C9A35A]">Produtos</Link></li>
                <li><Link to="/cursos" className="hover:text-[#C9A35A]">Cursos (Academy)</Link></li>
                <li><Link to="/conteudos" className="hover:text-[#C9A35A]">Conteúdos</Link></li>
                <li><Link to="/historias" className="hover:text-[#C9A35A]">Histórias HAYYE</Link></li>
                <li><Link to="/sobre" className="hover:text-[#C9A35A]">Dra. Maryanne e equipe</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#C9A35A]">
                Programas & Contato
              </h3>
              <ul className="space-y-2 text-sm text-[#FBF8F2]/80">
                <li><Link to="/indique" className="hover:text-[#C9A35A]">Indique e ganhe</Link></li>
                <li><Link to="/rewards" className="hover:text-[#C9A35A]">HAYYE Rewards</Link></li>
                <li><Link to="/profissionais" className="hover:text-[#C9A35A]">Para profissionais</Link></li>
                <li><Link to="/contato" className="hover:text-[#C9A35A]">Contato</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#C9A35A]">
                Aplicativo
              </h3>
              <a
                href={appLink('/')}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-cta-gradient text-[#163A2B] text-xs font-semibold px-4 h-9 rounded-full inline-flex items-center gap-1.5"
              >
                Acessar app PWA
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <ul className="space-y-2 text-xs text-[#FBF8F2]/70 pt-2">
                <li><Link to="/termos" className="hover:text-[#C9A35A]">Termos de uso</Link></li>
                <li><Link to="/privacidade" className="hover:text-[#C9A35A]">Política de privacidade</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-[#FBF8F2]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FBF8F2]/65">
            <p>
              Aviso de saúde: os suplementos e conteúdos apresentados pela HAYYE têm caráter informativo e de bem-estar, não substituindo diagnóstico, prescrição ou acompanhamento médico e nutricional individualizado.
            </p>
            <span className="shrink-0">© {new Date().getFullYear()} HAYYE. Todos os direitos reservados.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
