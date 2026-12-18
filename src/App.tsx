import { useCallback, useEffect, useState } from 'react';
import type { DrawFrequency, Plushie, SecretSantaGroup, StockStatus, Store } from './types/plush.ts';
import { Navbar, type AppSection } from './components/Navbar.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { StoresView } from './components/StoresView.tsx';
import { SecretSantaView } from './components/SecretSantaView.tsx';
import { WishlistView } from './components/WishlistView.tsx';
import { PlushDetailModal } from './components/PlushDetailModal.tsx';
import { AddPlushModal } from './components/AddPlushModal.tsx';

const WISHLIST_STORAGE_KEY = 'peluchepedia_wishlist_v1';
const PROFILE_STORAGE_KEY = 'peluchepedia_profile_v1';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('catalog');
  const [plushies, setPlushies] = useState<Plushie[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [groups, setGroups] = useState<SecretSantaGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);

  const [selectedPlushId, setSelectedPlushId] = useState<string | null>(null);
  const [showAddPlushModal, setShowAddPlushModal] = useState(false);
  const [storesInitialCity, setStoresInitialCity] = useState<string>('Barcelona');
  const [pendingSharePlushId, setPendingSharePlushId] = useState<string | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['pusheen-classic'];
    } catch {
      return ['pusheen-classic'];
    }
  });

  const [profile, setProfile] = useState<{ name: string; color: string }>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as { name: string; color: string }) : { name: 'Àlex', color: '#BE185D' };
    } catch {
      return { name: 'Àlex', color: '#BE185D' };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const handleUpdateProfile = (name: string, color: string) => {
    const next = { name, color };
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const loadInitialData = useCallback(async () => {
    try {
      const [catRes, grpRes] = await Promise.all([fetch('/api/catalog'), fetch('/api/groups')]);
      if (catRes.ok) {
        const catData = (await catRes.json()) as { plushies: Plushie[]; stores: Store[] };
        setPlushies(catData.plushies);
        setStores(catData.stores);
      }
      if (grpRes.ok) {
        const grpData = (await grpRes.json()) as SecretSantaGroup[];
        setGroups(grpData);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Real-time WebSocket synchronization
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        if (!unmounted) setWsConnected(true);
      };

      ws.onclose = () => {
        if (!unmounted) {
          setWsConnected(false);
          reconnectTimer = setTimeout(connect, 2500);
        }
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data as string) as { type: string; payload: unknown };
          if (parsed.type === 'catalog:updated') {
            const p = parsed.payload as { plushies: Plushie[]; stores: Store[] };
            setPlushies(p.plushies);
            setStores(p.stores);
          } else if (parsed.type === 'groups:list') {
            setGroups(parsed.payload as SecretSantaGroup[]);
          } else if (parsed.type === 'group:updated') {
            const updated = parsed.payload as SecretSantaGroup;
            setGroups((prev) => {
              const exists = prev.some((g) => g.id === updated.id);
              return exists ? prev.map((g) => (g.id === updated.id ? updated : g)) : [updated, ...prev];
            });
          } else if (parsed.type === 'message:created') {
            const { groupId, message } = parsed.payload as {
              groupId: string;
              message: SecretSantaGroup['messages'][number];
            };
            setGroups((prev) =>
              prev.map((g) => {
                if (g.id !== groupId) return g;
                if (g.messages.some((m) => m.id === message.id)) return g;
                return { ...g, messages: [...g.messages, message] };
              }),
            );
          }
        } catch {
          // ignore malformed event
        }
      };
    };

    connect();
    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  const handleToggleWishlist = (plushId: string) => {
    setWishlistIds((prev) =>
      prev.includes(plushId) ? prev.filter((id) => id !== plushId) : [...prev, plushId],
    );
  };

  const handleCreatePlush = async (payload: Partial<Plushie>) => {
    const res = await fetch('/api/catalog/plushies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      throw new Error(err.error || 'No se pudo guardar el peluche.');
    }
    const created = (await res.json()) as Plushie;
    setPlushies((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]));
  };

  const handleAddAvailability = async (
    plushId: string,
    payload: { storeId: string; stockStatus: StockStatus; priceEur: number; note?: string },
  ) => {
    const res = await fetch(`/api/catalog/plushies/${plushId}/availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = (await res.json()) as Plushie;
      setPlushies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
  };

  const handleCreateGroup = async (payload: {
    name: string;
    city: string;
    budgetEur: number;
    drawFrequency: DrawFrequency;
    intervalMinutes: number;
    creatorName: string;
    creatorColor: string;
  }) => {
    const res = await fetch('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { group: SecretSantaGroup; error?: string };
    if (!res.ok) throw new Error(data.error || 'No se pudo crear el grupo');
    setGroups((prev) => (prev.some((g) => g.id === data.group.id) ? prev : [data.group, ...prev]));
    return data.group;
  };

  const handleJoinGroup = async (code: string, memberName: string, memberColor: string) => {
    const res = await fetch('/api/groups/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, memberName, memberColor }),
    });
    const data = (await res.json()) as { group: SecretSantaGroup; memberId: string; error?: string };
    if (!res.ok) throw new Error(data.error || 'Código no válido');
    setGroups((prev) => prev.map((g) => (g.id === data.group.id ? data.group : g)));
    return data;
  };

  const handleToggleGroupWishlist = async (groupId: string, memberId: string, plushId: string) => {
    const res = await fetch(`/api/groups/${groupId}/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId, plushId }),
    });
    if (res.ok) {
      const updated = (await res.json()) as SecretSantaGroup;
      setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    }
  };

  const handleRunDraw = async (groupId: string) => {
    const res = await fetch(`/api/groups/${groupId}/draw`, { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { group: SecretSantaGroup };
      setGroups((prev) => prev.map((g) => (g.id === data.group.id ? data.group : g)));
    }
  };

  const handleUpdateSchedule = async (groupId: string, drawFrequency: DrawFrequency, intervalMinutes: number) => {
    const res = await fetch(`/api/groups/${groupId}/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drawFrequency, intervalMinutes }),
    });
    if (res.ok) {
      const updated = (await res.json()) as SecretSantaGroup;
      setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    }
  };

  const handleSendMessage = async (
    groupId: string,
    payload: { senderId: string; senderName: string; senderColor: string; text: string; attachedPlushId?: string },
  ) => {
    await fetch(`/api/groups/${groupId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const selectedPlush = selectedPlushId ? plushies.find((p) => p.id === selectedPlushId) || null : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FA]">
      <Navbar
        activeSection={activeSection}
        onNavigate={(section) => setActiveSection(section)}
        onOpenAddPlush={() => setShowAddPlushModal(true)}
        wishlistCount={wishlistIds.length}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-zinc-500">
            Cargando catálogo universal de peluches...
          </div>
        ) : activeSection === 'catalog' ? (
          <CatalogView
            plushies={plushies}
            stores={stores}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onSelectPlush={(p) => setSelectedPlushId(p.id)}
            onNavigateSecretSanta={() => setActiveSection('secret-santa')}
            onNavigateStores={(city) => {
              if (city) setStoresInitialCity(city);
              setActiveSection('stores');
            }}
          />
        ) : activeSection === 'stores' ? (
          <StoresView
            stores={stores}
            plushies={plushies}
            initialCity={storesInitialCity}
            onSelectPlush={(p) => setSelectedPlushId(p.id)}
          />
        ) : activeSection === 'secret-santa' ? (
          <SecretSantaView
            groups={groups}
            plushies={plushies}
            stores={stores}
            wsConnected={wsConnected}
            userName={profile.name}
            userColor={profile.color}
            pendingSharePlushId={pendingSharePlushId}
            onClearPendingShare={() => setPendingSharePlushId(null)}
            onUpdateProfile={handleUpdateProfile}
            onCreateGroup={handleCreateGroup}
            onJoinGroup={handleJoinGroup}
            onToggleGroupWishlist={handleToggleGroupWishlist}
            onRunDraw={handleRunDraw}
            onUpdateSchedule={handleUpdateSchedule}
            onSendMessage={handleSendMessage}
            onSelectPlush={(p) => setSelectedPlushId(p.id)}
          />
        ) : (
          <WishlistView
            plushies={plushies}
            stores={stores}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onSelectPlush={(p) => setSelectedPlushId(p.id)}
            onNavigateCatalog={() => setActiveSection('catalog')}
            onNavigateSecretSanta={() => setActiveSection('secret-santa')}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>Peluchepedia · Catálogo universal de peluches, tiendas locales y sorteos de amigo invisible.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveSection('catalog')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('stores')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Tiendas en Barcelona
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('secret-santa')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Amigo Invisible
            </button>
          </div>
        </div>
      </footer>

      {selectedPlush && (
        <PlushDetailModal
          plush={selectedPlush}
          stores={stores}
          isSaved={wishlistIds.includes(selectedPlush.id)}
          onClose={() => setSelectedPlushId(null)}
          onToggleWishlist={handleToggleWishlist}
          onAddAvailability={handleAddAvailability}
          onShareInGroup={(plushId) => {
            setPendingSharePlushId(plushId);
            setSelectedPlushId(null);
            setActiveSection('secret-santa');
          }}
        />
      )}

      {showAddPlushModal && (
        <AddPlushModal
          stores={stores}
          onClose={() => setShowAddPlushModal(false)}
          onCreatePlush={handleCreatePlush}
        />
      )}
    </div>
  );
}
