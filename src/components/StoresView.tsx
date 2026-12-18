import React, { useMemo, useState } from 'react';
import { Clock, ExternalLink, MapPin } from 'lucide-react';
import type { Plushie, Store } from '../types/plush.ts';

interface StoresViewProps {
  stores: Store[];
  plushies: Plushie[];
  initialCity?: string;
  onSelectPlush: (plush: Plushie) => void;
}

export const StoresView: React.FC<StoresViewProps> = ({
  stores,
  plushies,
  initialCity = 'Barcelona',
  onSelectPlush,
}) => {
  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [selectedType, setSelectedType] = useState<string>('Todas');

  const cities = useMemo(() => {
    const unique = Array.from(new Set(stores.map((s) => s.city)));
    return ['Todas', 'Barcelona', ...unique.filter((c) => c !== 'Barcelona')];
  }, [stores]);

  const storeTypes = useMemo(() => {
    return ['Todas', ...Array.from(new Set(stores.map((s) => s.storeType)))];
  }, [stores]);

  const filteredStores = useMemo(() => {
    return stores.filter((store) => {
      if (selectedCity !== 'Todas' && store.city !== selectedCity) return false;
      if (selectedType !== 'Todas' && store.storeType !== selectedType) return false;
      return true;
    });
  }, [stores, selectedCity, selectedType]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-zinc-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#BE185D]">Directorio de Tiendas Físicas y Oficiales</p>
          <h1 className="font-display text-3xl font-bold text-zinc-900">
            Dónde comprar peluches en Barcelona y en el mundo
          </h1>
          <p className="text-sm text-zinc-600">
            Explora jugueterías especializadas, tiendas kawaii y grandes almacenes con su stock
            actualizado del catálogo universal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            aria-label="Filtrar tiendas por ciudad"
            className="h-10 px-3.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-[#BE185D]"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                Ciudad: {c}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filtrar por tipo de tienda"
            className="h-10 px-3.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-[#BE185D]"
          >
            {storeTypes.map((t) => (
              <option key={t} value={t}>
                Tipo: {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredStores.map((store) => {
          const stockedPlushies = plushies
            .map((p) => ({
              plush: p,
              avail: p.availability.find((a) => a.storeId === store.id),
            }))
            .filter((item): item is { plush: Plushie; avail: NonNullable<typeof item.avail> } => Boolean(item.avail));

          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${store.name} ${store.address}`,
          )}`;

          return (
            <article
              key={store.id}
              className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">
                      {store.city} <span aria-hidden="true">·</span> {store.storeType}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-zinc-900 mt-0.5">
                      {store.name}
                    </h2>
                  </div>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#BE185D] border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0"
                  >
                    Abrir mapa
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                <div className="space-y-1.5 text-xs text-zinc-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                    <span>
                      {store.address} ({store.neighborhood})
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                    <span>{store.hours}</span>
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-100 space-y-2.5">
                <p className="text-xs font-semibold text-zinc-900">
                  Peluches disponibles ({stockedPlushies.length})
                </p>
                {stockedPlushies.length === 0 ? (
                  <p className="text-xs text-zinc-500">Sin peluches registrados en esta tienda todavía.</p>
                ) : (
                  <ul className="divide-y divide-zinc-100">
                    {stockedPlushies.map(({ plush, avail }) => (
                      <li key={plush.id} className="py-2 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectPlush(plush)}
                          className="text-xs font-medium text-zinc-800 hover:text-[#BE185D] text-left truncate cursor-pointer"
                        >
                          {plush.name}
                        </button>
                        <div className="flex items-center gap-3 text-xs whitespace-nowrap shrink-0">
                          <span
                            className={
                              avail.stockStatus === 'En stock'
                                ? 'text-emerald-700 font-medium'
                                : avail.stockStatus === 'Pocas unidades'
                                ? 'text-amber-700 font-medium'
                                : 'text-zinc-500'
                            }
                          >
                            {avail.stockStatus}
                          </span>
                          <span className="font-semibold text-zinc-900 tabular-nums">
                            {avail.priceEur.toFixed(2)} €
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
