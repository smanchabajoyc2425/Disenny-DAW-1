import React from 'react';
import { Plus } from 'lucide-react';

export type AppSection = 'catalog' | 'stores' | 'secret-santa' | 'wishlist';

interface NavbarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenAddPlush: () => void;
  wishlistCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  onNavigate,
  onOpenAddPlush,
  wishlistCount,
}) => {
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'catalog', label: 'Catálogo' },
    { id: 'stores', label: 'Tiendas' },
    { id: 'secret-santa', label: 'Amigo Invisible' },
    { id: 'wishlist', label: wishlistCount > 0 ? `Mi Lista (${wishlistCount})` : 'Mi Lista' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F8F8FA]/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 hover:text-[#BE185D] transition-colors cursor-pointer"
        >
          Peluchepedia
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#BE185D] border-[#BE185D]'
                    : 'text-zinc-600 border-transparent hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddPlush}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Añadir peluche
          </button>
        </div>
      </div>

      {/* Mobile navigation bar */}
      <nav
        aria-label="Navegación móvil"
        className="flex md:hidden items-center justify-between px-4 py-2 border-t border-zinc-200/80 bg-white overflow-x-auto gap-4"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive
                  ? 'text-[#BE185D] border-[#BE185D]'
                  : 'text-zinc-600 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
