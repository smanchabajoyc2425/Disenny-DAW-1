import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, Heart, MapPin, Plus, Store as StoreIcon, X } from 'lucide-react';
import type { Plushie, StockStatus, Store } from '../types/plush.ts';
import { PlushVisual } from './PlushVisual.tsx';

interface PlushDetailModalProps {
  plush: Plushie;
  stores: Store[];
  isSaved: boolean;
  onClose: () => void;
  onToggleWishlist: (plushId: string) => void;
  onAddAvailability: (
    plushId: string,
    payload: { storeId: string; stockStatus: StockStatus; priceEur: number; note?: string },
  ) => Promise<void>;
  onShareInGroup: (plushId: string) => void;
}

export const PlushDetailModal: React.FC<PlushDetailModalProps> = ({
  plush,
  stores,
  isSaved,
  onClose,
  onToggleWishlist,
  onAddAvailability,
  onShareInGroup,
}) => {
  const [cityFilter, setCityFilter] = useState<string>('Todas');
  const [showAddStoreForm, setShowAddStoreForm] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState(stores[0]?.id || '');
  const [stockStatus, setStockStatus] = useState<StockStatus>('En stock');
  const [storePrice, setStorePrice] = useState(String(plush.referencePriceEur));
  const [storeNote, setStoreNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const storeById = useMemo(() => {
    const map = new Map<string, Store>();
    stores.forEach((s) => map.set(s.id, s));
    return map;
  }, [stores]);

  const enrichedAvailability = useMemo(() => {
    return plush.availability
      .map((avail) => ({
        avail,
        store: storeById.get(avail.storeId),
      }))
      .filter((item): item is { avail: (typeof plush.availability)[number]; store: Store } => Boolean(item.store))
      .sort((a, b) => {
        if (a.store.city === 'Barcelona' && b.store.city !== 'Barcelona') return -1;
        if (b.store.city === 'Barcelona' && a.store.city !== 'Barcelona') return 1;
        return a.store.city.localeCompare(b.store.city);
      });
  }, [plush.availability, storeById]);

  const availableCities = useMemo(() => {
    const unique = Array.from(new Set(enrichedAvailability.map((e) => e.store.city)));
    return ['Todas', ...unique];
  }, [enrichedAvailability]);

  const visibleAvailability = useMemo(() => {
    if (cityFilter === 'Todas') return enrichedAvailability;
    return enrichedAvailability.filter((e) => e.store.city === cityFilter);
  }, [enrichedAvailability, cityFilter]);

  const handleSaveStoreReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStoreId) return;
    setSubmitting(true);
    try {
      await onAddAvailability(plush.id, {
        storeId: selectedStoreId,
        stockStatus,
        priceEur: Number(storePrice) || plush.referencePriceEur,
        note: storeNote,
      });
      setShowAddStoreForm(false);
      setStoreNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plush-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-zinc-200 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <p className="text-xs text-zinc-500 truncate">
            {plush.brand} <span aria-hidden="true">·</span> {plush.franchise} <span aria-hidden="true">·</span>{' '}
            {plush.originCountry}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha del peluche"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 p-6 sm:p-8">
          {/* Left Sticky Photo & Specs */}
          <div className="md:col-span-5 space-y-5">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4F4F5] border border-zinc-200">
              <PlushVisual plush={plush} />
            </div>

            <div className="bg-[#F8F8FA] border border-zinc-200 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-zinc-500">Categoría</span>
                <span className="font-medium text-zinc-900 text-right">{plush.category}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-500">Tamaño aproximado</span>
                <span className="font-medium text-zinc-900 tabular-nums">{plush.sizeCm} cm</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-500">Año de lanzamiento</span>
                <span className="font-medium text-zinc-900 tabular-nums">{plush.releaseYear}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-500">Material</span>
                <span className="font-medium text-zinc-900 text-right">{plush.material}</span>
              </div>
            </div>
          </div>

          {/* Right Purchase & Store Availability Module */}
          <div className="md:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <h2 id="plush-detail-title" className="font-display text-2xl sm:text-3xl font-bold text-zinc-900">
                  {plush.name}
                </h2>
                <span className="text-xl font-display font-bold text-zinc-900 tabular-nums whitespace-nowrap">
                  {plush.referencePriceEur.toFixed(2)} €
                </span>
              </div>
              <p className="text-sm text-zinc-600 leading-relaxed">{plush.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleWishlist(plush.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                    : 'bg-[#BE185D] text-white hover:bg-[#9D174D]'
                }`}
              >
                {isSaved ? <Check className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                {isSaved ? 'Guardado en Mi Lista' : 'Añadir a Mi Lista'}
              </button>

              <button
                type="button"
                onClick={() => onShareInGroup(plush.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                Proponer en Amigo Invisible
              </button>
            </div>

            {/* Store Availability Section */}
            <div className="pt-5 border-t border-zinc-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-zinc-900">
                    Disponibilidad en tiendas ({enrichedAvailability.length})
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Tiendas físicas y oficiales donde puedes conseguir este peluche
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddStoreForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#BE185D] bg-[#BE185D]/8 rounded-lg hover:bg-[#BE185D]/15 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Reportar tienda
                </button>
              </div>

              {availableCities.length > 2 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {availableCities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setCityFilter(city)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        cityFilter === city
                          ? 'bg-zinc-900 text-white'
                          : 'bg-[#F8F8FA] text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              )}

              {showAddStoreForm && (
                <form
                  onSubmit={handleSaveStoreReport}
                  className="p-4 bg-[#F8F8FA] border border-zinc-200 rounded-xl space-y-3"
                >
                  <p className="text-xs font-semibold text-zinc-900">
                    Actualizar o añadir disponibilidad en tienda
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Tienda</label>
                      <select
                        value={selectedStoreId}
                        onChange={(e) => setSelectedStoreId(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-zinc-200 rounded-lg"
                      >
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.city} — {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Estado de stock</label>
                      <select
                        value={stockStatus}
                        onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-zinc-200 rounded-lg"
                      >
                        <option value="En stock">En stock</option>
                        <option value="Pocas unidades">Pocas unidades</option>
                        <option value="Bajo pedido">Bajo pedido</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Precio en tienda (€)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={storePrice}
                        onChange={(e) => setStorePrice(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-zinc-200 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Nota (sección, planta...)</label>
                      <input
                        type="text"
                        value={storeNote}
                        onChange={(e) => setStoreNote(e.target.value)}
                        placeholder="Ej: Planta 1 · Zona Kawaii"
                        className="w-full h-9 px-2.5 text-xs bg-white border border-zinc-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddStoreForm(false)}
                      className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? 'Guardando...' : 'Guardar disponibilidad'}
                    </button>
                  </div>
                </form>
              )}

              {visibleAvailability.length === 0 ? (
                <div className="p-6 bg-[#F8F8FA] border border-zinc-200 rounded-xl text-center text-xs text-zinc-500">
                  Todavía no hay tiendas registradas para este filtro. Puedes añadir una arriba.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                  {visibleAvailability.map(({ avail, store }) => {
                    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${store.name} ${store.address}`,
                    )}`;
                    return (
                      <div key={store.id} className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-semibold text-zinc-900">{store.name}</span>
                            <span className="text-xs text-zinc-500">
                              <span aria-hidden="true">·</span> {store.city} ({store.neighborhood})
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                            <span>{store.address}</span>
                          </p>
                          <p className="text-xs text-zinc-500">
                            {store.hours}
                            {avail.note ? ` · ${avail.note}` : ''}
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-right">
                            <span className="text-sm font-semibold text-zinc-900 tabular-nums">
                              {avail.priceEur.toFixed(2)} €
                            </span>
                            <p
                              className={`text-xs font-medium ${
                                avail.stockStatus === 'En stock'
                                  ? 'text-emerald-700'
                                  : avail.stockStatus === 'Pocas unidades'
                                  ? 'text-amber-700'
                                  : 'text-zinc-600'
                              }`}
                            >
                              {avail.stockStatus}
                            </p>
                          </div>
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#BE185D] hover:underline"
                          >
                            <StoreIcon className="w-3 h-3" aria-hidden="true" />
                            Ver mapa
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
