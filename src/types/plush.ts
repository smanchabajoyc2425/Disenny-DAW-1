export type PlushCategory =
  | 'Kawaii y Personajes'
  | 'Animales Reales'
  | 'Anime y Gaming'
  | 'Coleccionismo'
  | 'Clásicos y Diseño';

export type StockStatus = 'En stock' | 'Pocas unidades' | 'Bajo pedido';

export interface Store {
  id: string;
  name: string;
  city: string;
  country: string;
  neighborhood: string;
  address: string;
  hours: string;
  storeType: 'Tienda Kawaii y Cómic' | 'Juguetería Especializada' | 'Grandes Almacenes' | 'Tienda Oficial';
  websiteUrl: string;
}

export interface StoreAvailability {
  storeId: string;
  stockStatus: StockStatus;
  priceEur: number;
  note?: string;
  updatedAt: string;
}

export interface Plushie {
  id: string;
  name: string;
  brand: string;
  franchise: string;
  category: PlushCategory;
  originCountry: string;
  sizeCm: number;
  material: string;
  releaseYear: number;
  referencePriceEur: number;
  description: string;
  imageUrl?: string;
  svgPreset: string;
  accentHex: string;
  secondaryHex: string;
  availability: StoreAvailability[];
  isUserAdded?: boolean;
}

export type DrawFrequency = 'manual' | 'interval';

export interface GroupMember {
  id: string;
  name: string;
  color: string;
  wishlistPlushIds: string[];
  joinedAt: string;
}

export interface DrawAssignment {
  giverId: string;
  receiverId: string;
}

export interface DrawRecord {
  round: number;
  executedAt: string;
  triggerType: 'manual' | 'automatico';
  assignments: DrawAssignment[];
}

export interface ChatMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  attachedPlushId?: string;
  isSystem?: boolean;
  createdAt: string;
}

export interface SecretSantaGroup {
  id: string;
  code: string;
  name: string;
  city: string;
  budgetEur: number;
  drawFrequency: DrawFrequency;
  intervalMinutes: number;
  nextDrawAt: number | null;
  currentRound: number;
  members: GroupMember[];
  currentDraw: DrawRecord | null;
  drawHistoryCount: number;
  messages: ChatMessage[];
  createdAt: string;
}
