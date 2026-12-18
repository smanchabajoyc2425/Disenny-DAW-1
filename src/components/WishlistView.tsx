import React from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import type { Plushie, Store } from '../types/plush.ts';
import { PlushVisual } from './PlushVisual.tsx';

interface WishlistViewProps {
  plushies: Plushie[];
  stores: Store[];
  wishlistIds: string[];
  onToggleWishlist: (plushId: string) => void;
  onSelectPlush: (plush: Plushie) => void;
  onNavigateCatalog: () => void;
  onNavigateSecretSanta: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  plushies,
  stores,
  wishlistIds,
  onToggleWishlist,
  onSelectPlush,
  onNavigateCatalog,
  onNavigateSecretSanta,
}) => {
  const savedPlushies = plushies.filter((p) => wishlistIds.includes(p.id));
  const storeById = new Map(stores.map((s) => [s.id, s]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#BE185D]">Colección Personal</p>
          <h1 className="font-display text-3xl font-bold text-zinc-900">Mi lista de peluches</h1>
          <p className="text-sm text-zinc-600">
            Guarda los peluches que buscas en Barcelona o usa tu lista para tu próximo Amigo Invisible.
          </p>
        </div>

        {savedPlushies.length > 0 && (
          <button
            type="button"
            onClick={onNavigateSecretSanta}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Usar en Amigo Invisible
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {savedPlushies.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-zinc-900">Tu lista está vacía</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Pulsa el corazón en cualquier peluche del catálogo universal para guardarlo aquí y consultar sus
            tiendas cuando quieras.
          </p>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 cursor-pointer"
          >
            Explorar catálogo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedPlushies.map((plush) => {
            const bcnCount = plush.availability.filter((a) => storeById.get(a.storeId)?.city === 'Barcelona').length;
            return (
              <article
                key={plush.id}
                className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div
                  onClick={() => onSelectPlush(plush)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPlush(plush);
                    }
                  }}
                  className="aspect-[4/3] w-full bg-[#F4F4F5] cursor-pointer"
                >
                  <PlushVisual plush={plush} />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">
                      {plush.brand} <span aria-hidden="true">·</span> {plush.sizeCm} cm
                    </p>
                    <div className="flex items-start justify-between gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => onSelectPlush(plush)}
                        className="text-base font-semibold text-zinc-900 hover:text-[#BE185D] text-left cursor-pointer"
                      >
                        {plush.name}
                      </button>
                      <span className="text-sm font-semibold text-zinc-900 tabular-nums shrink-0">
                        {plush.referencePriceEur.toFixed(2)} €
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-600">
                      {bcnCount > 0 ? `${bcnCount} tiendas en Barcelona` : `${plush.availability.length} tiendas`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(plush.id)}
                      aria-label={`Quitar ${plush.name} de mi lista`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Quitar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
