import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { INITIAL_GROUPS, INITIAL_PLUSHIES, INITIAL_STORES } from './src/data/catalogSeed.ts';
import type {
  ChatMessage,
  DrawAssignment,
  DrawRecord,
  Plushie,
  SecretSantaGroup,
  Store,
} from './src/types/plush.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

interface PersistedState {
  plushies: Plushie[];
  stores: Store[];
  groups: SecretSantaGroup[];
}

function loadState(): PersistedState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.plushies) && Array.isArray(parsed.stores) && Array.isArray(parsed.groups)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading persisted store, seeding defaults:', err);
  }
  const initial: PersistedState = {
    plushies: INITIAL_PLUSHIES,
    stores: INITIAL_STORES,
    groups: INITIAL_GROUPS,
  };
  saveState(initial);
  return initial;
}

function saveState(next: PersistedState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(next, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving persisted store:', err);
  }
}

const state: PersistedState = loadState();

function createDerangement(memberIds: string[]): DrawAssignment[] {
  if (memberIds.length < 2) {
    return [];
  }
  const receivers = [...memberIds];
  for (let attempt = 0; attempt < 200; attempt++) {
    for (let i = receivers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = receivers[i];
      receivers[i] = receivers[j];
      receivers[j] = tmp;
    }
    const valid = memberIds.every((giver, idx) => giver !== receivers[idx]);
    if (valid) {
      return memberIds.map((giverId, idx) => ({
        giverId,
        receiverId: receivers[idx],
      }));
    }
  }
  // Fallback cyclic shift guarantees no self-assignment
  return memberIds.map((giverId, idx) => ({
    giverId,
    receiverId: memberIds[(idx + 1) % memberIds.length],
  }));
}

function makeGroupCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 4; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PLU-${part}`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  function broadcast(event: { type: string; payload: unknown }) {
    const serialized = JSON.stringify(event);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    });
  }

  function executeDrawForGroup(group: SecretSantaGroup, triggerType: 'manual' | 'automatico'): DrawRecord | null {
    if (group.members.length < 2) {
      return null;
    }
    const assignments = createDerangement(group.members.map((m) => m.id));
    const nextRound = group.currentRound + 1;
    const drawRecord: DrawRecord = {
      round: nextRound,
      executedAt: new Date().toISOString(),
      triggerType,
      assignments,
    };
    group.currentRound = nextRound;
    group.currentDraw = drawRecord;
    group.drawHistoryCount += 1;
    if (group.drawFrequency === 'interval') {
      group.nextDrawAt = Date.now() + group.intervalMinutes * 60 * 1000;
    } else {
      group.nextDrawAt = null;
    }

    const sysMsg: ChatMessage = {
      id: makeId('msg'),
      groupId: group.id,
      senderId: 'system',
      senderName: 'Sistema de Sorteo',
      senderColor: '#475569',
      text:
        triggerType === 'automatico'
          ? `Sorteo automático ejecutado (Ronda #${nextRound}). Ya puedes abrir tu tarjeta secreta para ver a quién le regalas un peluche.`
          : `Sorteo realizado (Ronda #${nextRound}). Ya puedes descubrir en secreto tu Amigo Invisible y ver su lista de peluches.`,
      isSystem: true,
      createdAt: new Date().toISOString(),
    };
    group.messages.push(sysMsg);
    if (group.messages.length > 200) {
      group.messages = group.messages.slice(-200);
    }

    saveState(state);
    broadcast({ type: 'group:updated', payload: group });
    return drawRecord;
  }

  // Real-time scheduler checking every 5 seconds for interval-based Secret Santa groups
  setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const group of state.groups) {
      if (
        group.drawFrequency === 'interval' &&
        group.nextDrawAt !== null &&
        group.nextDrawAt <= now &&
        group.members.length >= 2
      ) {
        executeDrawForGroup(group, 'automatico');
        changed = true;
      } else if (
        group.drawFrequency === 'interval' &&
        group.nextDrawAt !== null &&
        group.nextDrawAt <= now &&
        group.members.length < 2
      ) {
        // Postpone if fewer than 2 members
        group.nextDrawAt = now + group.intervalMinutes * 60 * 1000;
        changed = true;
      }
    }
    if (changed) {
      saveState(state);
    }
  }, 5000);

  // Catalog API
  app.get('/api/catalog', (_req, res) => {
    res.json({ plushies: state.plushies, stores: state.stores });
  });

  app.post('/api/catalog/plushies', (req, res) => {
    const body = req.body as Partial<Plushie>;
    if (!body.name?.trim() || !body.brand?.trim()) {
      res.status(400).json({ error: 'El nombre y la marca del peluche son obligatorios.' });
      return;
    }
    const newPlush: Plushie = {
      id: makeId('plush'),
      name: body.name.trim().slice(0, 120),
      brand: body.brand.trim().slice(0, 80),
      franchise: (body.franchise || 'Edición Mundial').trim().slice(0, 80),
      category: body.category || 'Coleccionismo',
      originCountry: (body.originCountry || 'Internacional').trim().slice(0, 60),
      sizeCm: Number(body.sizeCm) > 0 ? Number(body.sizeCm) : 25,
      material: (body.material || 'Felpa suave de colección').trim().slice(0, 120),
      releaseYear: Number(body.releaseYear) || 2026,
      referencePriceEur: Number(body.referencePriceEur) > 0 ? Number(body.referencePriceEur) : 25,
      description: (body.description || 'Peluche añadido por la comunidad al catálogo universal.').trim().slice(0, 400),
      svgPreset: body.svgPreset || 'custom-bear',
      accentHex: body.accentHex || '#BE185D',
      secondaryHex: body.secondaryHex || '#FBCFE8',
      availability: Array.isArray(body.availability) ? body.availability : [],
      isUserAdded: true,
    };
    state.plushies.unshift(newPlush);
    saveState(state);
    broadcast({ type: 'catalog:updated', payload: { plushies: state.plushies, stores: state.stores } });
    res.status(201).json(newPlush);
  });

  app.post('/api/catalog/plushies/:id/availability', (req, res) => {
    const plush = state.plushies.find((p) => p.id === req.params.id);
    if (!plush) {
      res.status(404).json({ error: 'Peluche no encontrado.' });
      return;
    }
    const { storeId, stockStatus, priceEur, note } = req.body as {
      storeId?: string;
      stockStatus?: 'En stock' | 'Pocas unidades' | 'Bajo pedido';
      priceEur?: number;
      note?: string;
    };
    const storeExists = state.stores.some((s) => s.id === storeId);
    if (!storeId || !storeExists) {
      res.status(400).json({ error: 'Tienda no válida.' });
      return;
    }
    const existingIdx = plush.availability.findIndex((a) => a.storeId === storeId);
    const entry = {
      storeId,
      stockStatus: stockStatus || 'En stock',
      priceEur: Number(priceEur) > 0 ? Number(priceEur) : plush.referencePriceEur,
      note: note?.trim().slice(0, 120) || undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (existingIdx >= 0) {
      plush.availability[existingIdx] = entry;
    } else {
      plush.availability.push(entry);
    }
    saveState(state);
    broadcast({ type: 'catalog:updated', payload: { plushies: state.plushies, stores: state.stores } });
    res.json(plush);
  });

  // Secret Santa Groups API
  app.get('/api/groups', (_req, res) => {
    res.json(state.groups);
  });

  app.post('/api/groups', (req, res) => {
    const { name, city, budgetEur, drawFrequency, intervalMinutes, creatorName, creatorColor } = req.body as {
      name?: string;
      city?: string;
      budgetEur?: number;
      drawFrequency?: 'manual' | 'interval';
      intervalMinutes?: number;
      creatorName?: string;
      creatorColor?: string;
    };
    if (!name?.trim() || !creatorName?.trim()) {
      res.status(400).json({ error: 'El nombre del grupo y tu nombre son obligatorios.' });
      return;
    }
    const freq = drawFrequency === 'interval' ? 'interval' : 'manual';
    const mins = Math.max(1, Number(intervalMinutes) || 10080);
    const creatorId = makeId('mem');
    const groupId = makeId('grp');
    const group: SecretSantaGroup = {
      id: groupId,
      code: makeGroupCode(),
      name: name.trim().slice(0, 80),
      city: (city || 'Barcelona').trim().slice(0, 50),
      budgetEur: Number(budgetEur) > 0 ? Number(budgetEur) : 25,
      drawFrequency: freq,
      intervalMinutes: mins,
      nextDrawAt: freq === 'interval' ? Date.now() + mins * 60 * 1000 : null,
      currentRound: 0,
      drawHistoryCount: 0,
      createdAt: new Date().toISOString(),
      members: [
        {
          id: creatorId,
          name: creatorName.trim().slice(0, 50),
          color: creatorColor || '#BE185D',
          wishlistPlushIds: [],
          joinedAt: new Date().toISOString(),
        },
      ],
      currentDraw: null,
      messages: [
        {
          id: makeId('msg'),
          groupId,
          senderId: 'system',
          senderName: 'Sistema de Sorteo',
          senderColor: '#475569',
          text: `Grupo "${name.trim()}" creado por ${creatorName.trim()}. Comparte el código para que se unan tus amigos y elegid vuestros peluches deseados.`,
          isSystem: true,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    state.groups.unshift(group);
    saveState(state);
    broadcast({ type: 'groups:list', payload: state.groups });
    res.status(201).json({ group, memberId: creatorId });
  });

  app.post('/api/groups/join', (req, res) => {
    const { code, memberName, memberColor } = req.body as {
      code?: string;
      memberName?: string;
      memberColor?: string;
    };
    const normalizedCode = (code || '').trim().toUpperCase();
    const group = state.groups.find((g) => g.code.toUpperCase() === normalizedCode);
    if (!group) {
      res.status(404).json({ error: 'No existe ningún grupo con ese código.' });
      return;
    }
    if (!memberName?.trim()) {
      res.status(400).json({ error: 'Escribe tu nombre para unirte al grupo.' });
      return;
    }
    const existingMember = group.members.find(
      (m) => m.name.toLowerCase() === memberName.trim().toLowerCase(),
    );
    if (existingMember) {
      res.json({ group, memberId: existingMember.id });
      return;
    }
    const newMember = {
      id: makeId('mem'),
      name: memberName.trim().slice(0, 50),
      color: memberColor || '#1D4ED8',
      wishlistPlushIds: [],
      joinedAt: new Date().toISOString(),
    };
    group.members.push(newMember);
    group.messages.push({
      id: makeId('msg'),
      groupId: group.id,
      senderId: 'system',
      senderName: 'Sistema de Sorteo',
      senderColor: '#475569',
      text: `${newMember.name} se ha unido al grupo de Amigo Invisible.`,
      isSystem: true,
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    broadcast({ type: 'group:updated', payload: group });
    res.json({ group, memberId: newMember.id });
  });

  app.post('/api/groups/:groupId/wishlist', (req, res) => {
    const group = state.groups.find((g) => g.id === req.params.groupId);
    if (!group) {
      res.status(404).json({ error: 'Grupo no encontrado.' });
      return;
    }
    const { memberId, plushId } = req.body as { memberId?: string; plushId?: string };
    const member = group.members.find((m) => m.id === memberId);
    if (!member || !plushId) {
      res.status(400).json({ error: 'Miembro o peluche no válido.' });
      return;
    }
    const exists = member.wishlistPlushIds.includes(plushId);
    if (exists) {
      member.wishlistPlushIds = member.wishlistPlushIds.filter((id) => id !== plushId);
    } else {
      member.wishlistPlushIds = [...member.wishlistPlushIds, plushId].slice(0, 10);
    }
    saveState(state);
    broadcast({ type: 'group:updated', payload: group });
    res.json(group);
  });

  app.post('/api/groups/:groupId/schedule', (req, res) => {
    const group = state.groups.find((g) => g.id === req.params.groupId);
    if (!group) {
      res.status(404).json({ error: 'Grupo no encontrado.' });
      return;
    }
    const { drawFrequency, intervalMinutes } = req.body as {
      drawFrequency?: 'manual' | 'interval';
      intervalMinutes?: number;
    };
    const freq = drawFrequency === 'interval' ? 'interval' : 'manual';
    const mins = Math.max(1, Number(intervalMinutes) || 10080);
    group.drawFrequency = freq;
    group.intervalMinutes = mins;
    group.nextDrawAt = freq === 'interval' ? Date.now() + mins * 60 * 1000 : null;
    group.messages.push({
      id: makeId('msg'),
      groupId: group.id,
      senderId: 'system',
      senderName: 'Sistema de Sorteo',
      senderColor: '#475569',
      text:
        freq === 'interval'
          ? `Sorteo programado automáticamente cada ${mins >= 1440 ? `${Math.round(mins / 1440)} días` : mins >= 60 ? `${Math.round(mins / 60)} h` : `${mins} min`}.`
          : 'Modo de sorteo cambiado a manual (cuando tú decidas).',
      isSystem: true,
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    broadcast({ type: 'group:updated', payload: group });
    res.json(group);
  });

  app.post('/api/groups/:groupId/draw', (req, res) => {
    const group = state.groups.find((g) => g.id === req.params.groupId);
    if (!group) {
      res.status(404).json({ error: 'Grupo no encontrado.' });
      return;
    }
    if (group.members.length < 2) {
      res.status(400).json({ error: 'Se necesitan al menos 2 participantes para realizar el sorteo.' });
      return;
    }
    const draw = executeDrawForGroup(group, 'manual');
    res.json({ group, draw });
  });

  app.post('/api/groups/:groupId/messages', (req, res) => {
    const group = state.groups.find((g) => g.id === req.params.groupId);
    if (!group) {
      res.status(404).json({ error: 'Grupo no encontrado.' });
      return;
    }
    const { senderId, senderName, senderColor, text, attachedPlushId } = req.body as {
      senderId?: string;
      senderName?: string;
      senderColor?: string;
      text?: string;
      attachedPlushId?: string;
    };
    if (!text?.trim() && !attachedPlushId) {
      res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      return;
    }
    const msg: ChatMessage = {
      id: makeId('msg'),
      groupId: group.id,
      senderId: senderId || 'guest',
      senderName: (senderName || 'Amigo').trim().slice(0, 50),
      senderColor: senderColor || '#BE185D',
      text: (text || '').trim().slice(0, 500),
      attachedPlushId: attachedPlushId || undefined,
      createdAt: new Date().toISOString(),
    };
    group.messages.push(msg);
    if (group.messages.length > 200) {
      group.messages = group.messages.slice(-200);
    }
    saveState(state);
    broadcast({ type: 'message:created', payload: { groupId: group.id, message: msg } });
    res.status(201).json(msg);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(3000, '0.0.0.0', () => {
    console.log('Peluchepedia server listening on http://localhost:3000');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
