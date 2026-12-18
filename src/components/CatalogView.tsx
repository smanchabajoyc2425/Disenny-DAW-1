import React, { useMemo, useState } from 'react';
import { Heart, MapPin, Search, SlidersHorizontal, ArrowRight } from 'lucide-react';
import type { PlushCategory, Plushie, Store } from '../types/plush.ts';
import { PlushVisual } from './PlushVisual.tsx';

interface CatalogViewProps {
  plushies: Plushie[];
  stores: Store[];
  wishlistIds: string[];
  onToggleWishlist: (plushId: string) => void;
  onSelectPlush: (plush: Plushie) => void;
  onNavigateSecretSanta: () => void;
  onNavigateStores: (city?: string) => void;
}

const CATEGORIES: ('Todos' | PlushCategory)[] = [
  'Todos',
  'Kawaii y Personajes',
  'Anime y Gaming',
  'Animales Reales',
  'Coleccionismo',
  'Clásicos y Diseño',
];

export const CatalogView: React.FC<CatalogViewProps> = ({
  plushies,
  stores,
  wishlistIds,
  onToggleWishlist,
  onSelectPlush,
  onNavigateSecretSanta,
  onNavigateStores,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | PlushCategory>('Todos');
  const [selectedCity, setSelectedCity] = useState<string>('Todas');
  const [selectedOrigin, setSelectedOrigin] = useState<string>('Todos');

  const storeById = useMemo(() => {
    const map = new Map<string, Store>();
    stores.forEach((s) => map.set(s.id, s));
    return map;
  }, [stores]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(stores.map((s) => s.city)));
    const ordered = ['Barcelona', ...unique.filter((c) => c !== 'Barcelona')];
    return ['Todas', ...ordered];
  }, [stores]);

  const origins = useMemo(() => {
    const unique = Array.from(new Set(plushies.map((p) => p.originCountry))).sort();
    return ['Todos', ...unique];
  }, [plushies]);

  const filteredPlushies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plushies.filter((plush) => {
      if (selectedCategory !== 'Todos' && plush.category !== selectedCategory) {
        return false;
      }
      if (selectedOrigin !== 'Todos' && plush.originCountry !== selectedOrigin) {
        return false;
      }
      if (selectedCity !== 'Todas') {
        const hasCity = plush.availability.some((a) => storeById.get(a.storeId)?.city === selectedCity);
        if (!hasCity) return false;
      }
      if (q) {
        const storeMatches = plush.availability.some((a) => {
          const st = storeById.get(a.storeId);
          return st && (st.name.toLowerCase().includes(q) || st.city.toLowerCase().includes(q));
        });
        const textMatch =
          plush.name.toLowerCase().includes(q) ||
          plush.brand.toLowerCase().includes(q) ||
          plush.franchise.toLowerCase().includes(q) ||
          plush.originCountry.toLowerCase().includes(q) ||
          plush.description.toLowerCase().includes(q);
        if (!textMatch && !storeMatches) return false;
      }
      return true;
    });
  }, [plushies, searchQuery, selectedCategory, selectedCity, selectedOrigin, storeById]);

  const barcelonaStoreCount = useMemo(
    () => stores.filter((s) => s.city === 'Barcelona').length,
    [stores],
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Editorial Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium text-[#BE185D] tracking-wide">
                Archivo Mundial · Barcelona y Tiendas Internacionales
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-zinc-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Todos los peluches del mundo y en qué tienda encontrarlos hoy
              </h1>
              <p className="text-base text-zinc-600 max-w-xl leading-relaxed">
                Consulta ediciones de Pusheen, Jellycat, Sanrio, Studio Ghibli, Pokémon o IKEA con
                disponibilidad real por ciudad —como Barcelona, Madrid o Tokio— y organiza sorteos
                de amigo invisible con tu grupo.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar Pusheen, Totoro, Barcelona..."
                    aria-label="Buscar peluches o ciudades"
                    className="w-full h-11 pl-10 pr-4 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#BE185D]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCity('Barcelona')}
                  className="inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  Ver en Barcelona
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('Pusheen');
                    setSelectedCity('Barcelona');
                  }}
                  className="hover:text-[#BE185D] underline underline-offset-4 cursor-pointer"
                >
                  Ejemplo: Pusheen en Barcelona
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onNavigateSecretSanta}
                  className="inline-flex items-center gap-1 hover:text-[#BE185D] font-medium text-zinc-700 cursor-pointer"
                >
                  Ir al chat y sorteo Amigo Invisible
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[260px] lg:min-h-full bg-[#F4F4F5] relative">
            <img
              src="/src/assets/images/hero_plushie_archive_1797595603775.jpg"
              alt="Selección curada de peluches Pusheen, Jellycat, tiburón Blåhaj y capibara"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="bg-white border border-zinc-200 rounded-xl px-5 py-4">
            <p className="text-xs text-zinc-500">Peluches catalogados</p>
            <p className="text-2xl font-display font-bold text-zinc-900 tabular-nums mt-1">
              {plushies.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateStores('Barcelona')}
            className="bg-white border border-zinc-200 rounded-xl px-5 py-4 text-left hover:border-zinc-300 transition-colors cursor-pointer"
          >
            <p className="text-xs text-zinc-500">Tiendas en Barcelona</p>
            <p className="text-2xl font-display font-bold text-zinc-900 tabular-nums mt-1">
              {barcelonaStoreCount}
            </p>
          </button>
          <div className="bg-white border border-zinc-200 rounded-xl px-5 py-4">
            <p className="text-xs text-zinc-500">Ciudades conectadas</p>
            <p className="text-2xl font-display font-bold text-zinc-900 tabular-nums mt-1">
              {cities.length - 1}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateSecretSanta}
            className="bg-white border border-zinc-200 rounded-xl px-5 py-4 text-left hover:border-zinc-300 transition-colors cursor-pointer"
          >
            <p className="text-xs text-zinc-500">Amigo Invisible</p>
            <p className="text-sm font-semibold text-[#BE185D] mt-2 inline-flex items-center gap-1.5">
              Crear grupo o entrar al chat
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </p>
          </button>
        </div>
      </section>

      {/* Filters & Universal Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
          {/* Interactive Category Segmented Controls */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'bg-white text-zinc-600 border border-zinc-200 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* City and Origin Selectors */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-zinc-500" aria-hidden="true" />
              <label htmlFor="city-filter" className="text-xs text-zinc-500 whitespace-nowrap">
                Ciudad:
              </label>
              <select
                id="city-filter"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="h-9 px-3 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-[#BE185D]"
              >
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-zinc-500" aria-hidden="true" />
              <label htmlFor="origin-filter" className="text-xs text-zinc-500 whitespace-nowrap">
                Origen:
              </label>
              <select
                id="origin-filter"
                value={selectedOrigin}
                onChange={(e) => setSelectedOrigin(e.target.value)}
                className="h-9 px-3 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-900 focus:outline-none focus:border-[#BE185D]"
              >
                {origins.map((origin) => (
                  <option key={origin} value={origin}>
                    {origin}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <p>
            Mostrando <span className="font-semibold text-zinc-900 tabular-nums">{filteredPlushies.length}</span>{' '}
            peluches
            {selectedCity !== 'Todas' ? ` disponibles en ${selectedCity}` : ' de todo el mundo'}
          </p>
          {(searchQuery || selectedCategory !== 'Todos' || selectedCity !== 'Todas' || selectedOrigin !== 'Todos') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Todos');
                setSelectedCity('Todas');
                setSelectedOrigin('Todos');
              }}
              className="text-[#BE185D] font-medium hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {filteredPlushies.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-zinc-900">
              No encontramos peluches con esos filtros
            </p>
            <p className="text-sm text-zinc-500 max-w-md mx-auto">
              Prueba buscando otro personaje o añade este peluche al catálogo universal con el botón superior.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlushies.map((plush) => {
              const isSaved = wishlistIds.includes(plush.id);
              const matchingStores = plush.availability
                .map((a) => ({ avail: a, store: storeById.get(a.storeId) }))
                .filter((x): x is { avail: (typeof plush.availability)[number]; store: Store } => Boolean(x.store));

              const bcnStores = matchingStores.filter((x) => x.store.city === 'Barcelona');
              const primaryStoreLine =
                selectedCity !== 'Todas'
                  ? matchingStores
                      .filter((x) => x.store.city === selectedCity)
                      .map((x) => x.store.name)
                      .slice(0, 2)
                      .join(', ')
                  : bcnStores.length > 0
                  ? `${bcnStores.length} ${bcnStores.length === 1 ? 'tienda' : 'tiendas'} en Barcelona (${bcnStores[0].store.name})`
                  : matchingStores.length > 0
                  ? `${matchingStores[0].store.name} (${matchingStores[0].store.city})`
                  : 'Sin tiendas registradas aún';

              return (
                <article
                  key={plush.id}
                  className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* Visual lead: 65-75% of card height, clean 4:3 */}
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
                    className="relative aspect-[4/3] w-full bg-[#F4F4F5] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE185D]"
                  >
                    <PlushVisual plush={plush} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(plush.id);
                      }}
                      aria-label={isSaved ? `Quitar ${plush.name} de mi lista` : `Guardar ${plush.name} en mi lista`}
                      className={`absolute top-3 right-3 w-10 h-10 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-[#BE185D] border-[#BE185D] text-white'
                          : 'bg-white/90 border-zinc-200 text-zinc-600 hover:text-[#BE185D]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Clean Metadata: Unboxed text with typographic separators */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-zinc-500 truncate">
                        {plush.brand} <span aria-hidden="true">·</span> {plush.originCountry}{' '}
                        <span aria-hidden="true">·</span> {plush.sizeCm} cm
                      </p>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-semibold text-zinc-900 leading-snug">
                          <button
                            type="button"
                            onClick={() => onSelectPlush(plush)}
                            className="text-left hover:text-[#BE185D] transition-colors cursor-pointer"
                          >
                            {plush.name}
                          </button>
                        </h3>
                        <span className="text-[15px] font-semibold text-zinc-900 tabular-nums whitespace-nowrap shrink-0">
                          {plush.referencePriceEur.toFixed(2)} €
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                      <p className="text-xs text-zinc-600 truncate">
                        <span className="font-medium text-zinc-900">Disponibilidad:</span> {primaryStoreLine}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectPlush(plush)}
                        className="text-xs font-semibold text-[#BE185D] hover:text-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Ver tiendas
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
