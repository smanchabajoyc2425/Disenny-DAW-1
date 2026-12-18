import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { PlushCategory, Plushie, Store } from '../types/plush.ts';

interface AddPlushModalProps {
  stores: Store[];
  onClose: () => void;
  onCreatePlush: (payload: Partial<Plushie>) => Promise<void>;
}

const PRESET_OPTIONS = [
  { id: 'custom-bear', label: 'Osito Clásico' },
  { id: 'pusheen-sirena', label: 'Gato Redondo / Kawaii' },
  { id: 'bunny-cream', label: 'Conejito Orejas Largas' },
  { id: 'axolotl', label: 'Ajolote / Squishmallow' },
  { id: 'totoro', label: 'Criatura Bosque / Ghibli' },
  { id: 'pikachu', label: 'Personaje Anime / Gaming' },
];

export const AddPlushModal: React.FC<AddPlushModalProps> = ({ stores, onClose, onCreatePlush }) => {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [franchise, setFranchise] = useState('');
  const [category, setCategory] = useState<PlushCategory>('Kawaii y Personajes');
  const [originCountry, setOriginCountry] = useState('Japón');
  const [sizeCm, setSizeCm] = useState('25');
  const [referencePriceEur, setReferencePriceEur] = useState('24.95');
  const [description, setDescription] = useState('');
  const [svgPreset, setSvgPreset] = useState('custom-bear');
  const [accentHex, setAccentHex] = useState('#BE185D');
  const [initialStoreId, setInitialStoreId] = useState('bcn-norma');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim()) {
      setError('Indica al menos el nombre y la marca del peluche.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const price = Number(referencePriceEur) || 25;
      await onCreatePlush({
        name: name.trim(),
        brand: brand.trim(),
        franchise: franchise.trim() || 'Edición Mundial',
        category,
        originCountry: originCountry.trim() || 'Internacional',
        sizeCm: Number(sizeCm) || 25,
        referencePriceEur: price,
        description: description.trim() || `${name.trim()} de ${brand.trim()} registrado en el catálogo universal.`,
        svgPreset,
        accentHex,
        secondaryHex: '#F4F4F5',
        availability: initialStoreId
          ? [
              {
                storeId: initialStoreId,
                stockStatus: 'En stock',
                priceEur: price,
                note: 'Añadido por la comunidad',
                updatedAt: new Date().toISOString().slice(0, 10),
              },
            ]
          : [],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el peluche.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-plush-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-zinc-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 id="add-plush-title" className="font-display text-lg font-bold text-zinc-900">
            Añadir peluche al catálogo universal
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nombre del peluche *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Pochacco Edición Verano"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Marca / Fabricante *</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej: Sanrio, GUND, Jellycat..."
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Colección / Franquicia</label>
              <input
                type="text"
                value={franchise}
                onChange={(e) => setFranchise(e.target.value)}
                placeholder="Ej: Sanrio Characters"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PlushCategory)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              >
                <option value="Kawaii y Personajes">Kawaii y Personajes</option>
                <option value="Anime y Gaming">Anime y Gaming</option>
                <option value="Animales Reales">Animales Reales</option>
                <option value="Coleccionismo">Coleccionismo</option>
                <option value="Clásicos y Diseño">Clásicos y Diseño</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">País de origen</label>
              <input
                type="text"
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                placeholder="Ej: Japón, Reino Unido, España"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Tamaño (cm)</label>
              <input
                type="number"
                min="5"
                max="200"
                value={sizeCm}
                onChange={(e) => setSizeCm(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg tabular-nums focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Precio ref. (€)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={referencePriceEur}
                onChange={(e) => setReferencePriceEur(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg tabular-nums focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Silueta visual</label>
              <select
                value={svgPreset}
                onChange={(e) => setSvgPreset(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              >
                {PRESET_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Color principal</label>
              <div className="flex items-center gap-2 h-10">
                {['#BE185D', '#3B82F6', '#D97706', '#0F766E', '#64748B', '#7C3AED'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentHex(hex)}
                    aria-label={`Seleccionar color ${hex}`}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      accentHex === hex ? 'border-zinc-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Tienda donde está disponible (opcional)
              </label>
              <select
                value={initialStoreId}
                onChange={(e) => setInitialStoreId(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              >
                <option value="">Sin tienda específica por ahora</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">Descripción</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Material, edición, detalles especiales..."
                className="w-full p-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Publicando...' : 'Publicar en el catálogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
