import { supabase } from './supabase';
import type {
  ChatMessage,
  ChatParticipant,
  ChatPetSummary,
  Conversation,
  ConversationRow,
  InboxSummaryRow,
  MessageRow,
  PublicProfileRow,
} from '../types/chat';

export type StorageBucketName = 'pets' | 'avatars';
export type BucketVisibility = 'public' | 'private';

type PublicProfilesMap = Map<string, PublicProfileRow>;
type InboxSummariesMap = Map<string, InboxSummaryRow>;

const STORAGE_BUCKET_VISIBILITY: Record<StorageBucketName, BucketVisibility> = {
  pets: 'public',
  avatars: 'public',
};

const SIGNED_URL_EXPIRES_IN_SECONDS = 3600;

interface PetPhotoJoinRow {
  image_path: string | null;
  is_cover: boolean | null;
  position: number | null;
}

interface PetJoinRow {
  id: string;
  name: string | null;
  city: string | null;
  state: string | null;
  image_path: string | null;
  pet_photos?: PetPhotoJoinRow[] | null;
}

interface ConversationWithPetRow extends ConversationRow {
  pets?: PetJoinRow | PetJoinRow[] | null;
}

const CONVERSATION_WITH_PET_SELECT = `
  id,
  pet_id,
  adopter_id,
  owner_id,
  created_at,
  updated_at,
  pets (
    id,
    name,
    city,
    state,
    image_path,
    pet_photos ( image_path, is_cover, position )
  )
`;

function normalizeBucketObjectPath(bucket: StorageBucketName, rawPath: string): string {
  const withoutLeadingSlashes = rawPath.trim().replace(/^\/+/, '');
  const bucketPrefix = `${bucket}/`;
  if (withoutLeadingSlashes.startsWith(bucketPrefix)) {
    return withoutLeadingSlashes.slice(bucketPrefix.length);
  }
  return withoutLeadingSlashes;
}

function getProjectStorageOrigin(bucket: StorageBucketName): string | null {
  try {
    const { data } = supabase.storage.from(bucket).getPublicUrl('__origin_probe__');
    if (!data?.publicUrl) return null;
    return new URL(data.publicUrl).origin;
  } catch {
    return null;
  }
}

function extractProjectStorageObjectPath(
  bucket: StorageBucketName,
  rawUrl: string,
): { isProjectStorageUrl: boolean; objectPath?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { isProjectStorageUrl: false };
  }

  const projectOrigin = getProjectStorageOrigin(bucket);
  if (!projectOrigin || parsed.origin !== projectOrigin) {
    return { isProjectStorageUrl: false };
  }

  const storageMatch = parsed.pathname.match(
    /^\/storage\/v1\/(?:object|render\/image)\/(?:(?:public|sign|authenticated)\/)?([^/]+)\/(.+)$/,
  );

  if (!storageMatch) {
    return { isProjectStorageUrl: true };
  }

  const urlBucket = storageMatch[1];
  const encodedObjectPath = storageMatch[2];

  if (urlBucket !== bucket) {
    return { isProjectStorageUrl: true };
  }

  let decodedPath = encodedObjectPath;
  try {
    decodedPath = decodeURIComponent(encodedObjectPath);
  } catch {
    decodedPath = encodedObjectPath;
  }

  const normalized = normalizeBucketObjectPath(bucket, decodedPath);
  return {
    isProjectStorageUrl: true,
    objectPath: normalized || undefined,
  };
}

export async function resolveStorageImage(
  bucket: StorageBucketName,
  path: string | null | undefined,
): Promise<string | undefined> {
  if (!path) return undefined;
  const trimmed = path.trim();
  if (!trimmed) return undefined;

  let objectPath: string | undefined;

  if (/^https?:\/\//i.test(trimmed)) {
    const extracted = extractProjectStorageObjectPath(bucket, trimmed);
    if (!extracted.isProjectStorageUrl) {
      return trimmed;
    }
    objectPath = extracted.objectPath;
  } else {
    objectPath = normalizeBucketObjectPath(bucket, trimmed) || undefined;
  }

  if (!objectPath) return undefined;

  if (STORAGE_BUCKET_VISIBILITY[bucket] === 'private') {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(objectPath, SIGNED_URL_EXPIRES_IN_SECONDS);

    if (error || !data?.signedUrl) {
      return undefined;
    }
    return data.signedUrl;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl || undefined;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

async function mapPetSummary(
  petRow?: PetJoinRow,
  fallbackPetId?: string,
): Promise<ChatPetSummary> {
  if (!petRow) {
    return {
      id: fallbackPetId ?? '',
      name: 'Pet',
      location: '',
    };
  }

  const cleanName = petRow.name?.trim() || 'Pet';
  const cleanCity = petRow.city?.trim() ?? '';
  const cleanState = petRow.state?.trim().toUpperCase() ?? '';
  const location =
    cleanCity && cleanState ? `${cleanCity} (${cleanState})` : cleanCity || cleanState || '';

  const validPhotos = (petRow.pet_photos ?? []).filter(
    (photo): photo is PetPhotoJoinRow & { image_path: string } =>
      typeof photo.image_path === 'string' && photo.image_path.trim().length > 0,
  );

  const sortedPhotos = [...validPhotos].sort((a, b) => {
    const coverA = Boolean(a.is_cover);
    const coverB = Boolean(b.is_cover);
    if (coverA !== coverB) return coverA ? -1 : 1;
    const posA = typeof a.position === 'number' ? a.position : Number.MAX_SAFE_INTEGER;
    const posB = typeof b.position === 'number' ? b.position : Number.MAX_SAFE_INTEGER;
    return posA - posB;
  });

  const coverPath = sortedPhotos[0]?.image_path ?? petRow.image_path;
  const imageUrl = await resolveStorageImage('pets', coverPath);

  return {
    id: petRow.id,
    name: cleanName,
    location,
    imageUrl,
  };
}

async function mapParticipant(
  profileRow?: PublicProfileRow,
  fallbackId?: string,
): Promise<ChatParticipant> {
  const avatarUrl = await resolveStorageImage('avatars', profileRow?.avatar_path);

  return {
    id: profileRow?.id ?? fallbackId ?? '',
    name: profileRow?.name?.trim() || 'Usuário AdoPet',
    city: profileRow?.city?.trim() || undefined,
    avatarUrl,
  };
}

async function assembleConversation(
  row: ConversationWithPetRow,
  currentUserId: string,
  profilesMap: PublicProfilesMap,
  summary?: InboxSummaryRow,
): Promise<Conversation> {
  const otherUserId = row.adopter_id === currentUserId ? row.owner_id : row.adopter_id;
  const petRow = unwrapSingle(row.pets);

  const [pet, otherParticipant] = await Promise.all([
    mapPetSummary(petRow, row.pet_id),
    mapParticipant(profilesMap.get(otherUserId), otherUserId),
  ]);

  const hasLastMessage =
    summary?.last_message_id !== null &&
    summary?.last_message_id !== undefined &&
    summary.last_message_content !== null &&
    summary.last_message_sender_id !== null &&
    summary.last_message_created_at !== null;

  return {
    id: row.id,
    petId: row.pet_id,
    adopterId: row.adopter_id,
    ownerId: row.owner_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    pet,
    otherParticipant,
    lastMessage: hasLastMessage
      ? {
          id: summary.last_message_id!,
          content: summary.last_message_content!,
          senderId: summary.last_message_sender_id!,
          createdAt: summary.last_message_created_at!,
          readAt: summary.last_message_read_at,
        }
      : undefined,
    unreadCount: Math.max(0, Number(summary?.unread_count ?? 0)),
  };
}

async function fetchProfilesMap(userIds: string[]): Promise<PublicProfilesMap> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const map: PublicProfilesMap = new Map();
  if (uniqueIds.length === 0) return map;

  const { data, error } = await supabase.rpc('get_public_profiles', {
    p_user_ids: uniqueIds,
  });

  if (error || !data) {
    throw new Error('Não foi possível carregar os dados dos participantes.');
  }

  for (const profile of data as PublicProfileRow[]) {
    map.set(profile.id, profile);
  }

  return map;
}

export function mapMessageRow(row: MessageRow, currentUserId: string): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at,
    readAt: row.read_at,
    isMine: row.sender_id === currentUserId,
  };
}

export const chatService = {
  async listConversations(currentUserId: string): Promise<Conversation[]> {
    const [conversationsRes, summariesRes] = await Promise.all([
      supabase
        .from('conversations')
        .select(CONVERSATION_WITH_PET_SELECT)
        .or(`adopter_id.eq.${currentUserId},owner_id.eq.${currentUserId}`)
        .order('updated_at', { ascending: false }),
      supabase.rpc('get_inbox_summaries'),
    ]);

    if (conversationsRes.error || !conversationsRes.data) {
      throw new Error('Não foi possível carregar suas conversas.');
    }

    if (summariesRes.error || !summariesRes.data) {
      throw new Error('Não foi possível carregar o resumo das mensagens.');
    }

    const rows = conversationsRes.data as unknown as ConversationWithPetRow[];
    const summaries = summariesRes.data as InboxSummaryRow[];

    const summariesMap: InboxSummariesMap = new Map();
    for (const item of summaries) {
      summariesMap.set(item.conversation_id, item);
    }

    const otherUserIds = rows.map((row) =>
      row.adopter_id === currentUserId ? row.owner_id : row.adopter_id,
    );
    const profilesMap = await fetchProfilesMap(otherUserIds);

    const mapped = await Promise.all(
      rows.map((row) =>
        assembleConversation(row, currentUserId, profilesMap, summariesMap.get(row.id)),
      ),
    );

    return mapped.sort((a, b) => {
      const timeA = new Date(a.lastMessage?.createdAt ?? a.updatedAt).getTime();
      const timeB = new Date(b.lastMessage?.createdAt ?? b.updatedAt).getTime();
      return timeB - timeA;
    });
  },

  async getUnreadCountForConversation(
    conversationId: string,
    currentUserId: string,
  ): Promise<number> {
    const { count, error } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', currentUserId)
      .is('read_at', null);

    if (error) {
      throw new Error('Não foi possível calcular as mensagens não lidas.');
    }

    return Math.max(0, count ?? 0);
  },

  async getConversationById(conversationId: string, currentUserId: string): Promise<Conversation> {
    const { data, error } = await supabase
      .from('conversations')
      .select(CONVERSATION_WITH_PET_SELECT)
      .eq('id', conversationId)
      .single();

    if (error || !data) {
      throw new Error('Conversa não encontrada.');
    }

    const row = data as unknown as ConversationWithPetRow;
    const otherUserId = row.adopter_id === currentUserId ? row.owner_id : row.adopter_id;

    const [profilesMap, lastMsgRes, unreadCount] = await Promise.all([
      fetchProfilesMap([otherUserId]),
      supabase
        .from('messages')
        .select('id, content, sender_id, created_at, read_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      this.getUnreadCountForConversation(conversationId, currentUserId),
    ]);

    if (lastMsgRes.error) {
      throw new Error('Não foi possível carregar a última mensagem da conversa.');
    }

    const lastMsg = lastMsgRes.data;
    const summary: InboxSummaryRow = {
      conversation_id: conversationId,
      last_message_id: lastMsg?.id ?? null,
      last_message_content: lastMsg?.content ?? null,
      last_message_sender_id: lastMsg?.sender_id ?? null,
      last_message_created_at: lastMsg?.created_at ?? null,
      last_message_read_at: lastMsg?.read_at ?? null,
      unread_count: unreadCount,
    };

    return assembleConversation(row, currentUserId, profilesMap, summary);
  },

  async getOrCreateConversation(
    petId: string,
    adopterId: string,
    ownerId: string,
  ): Promise<Conversation> {
    if (adopterId === ownerId) {
      throw new Error('Você não pode iniciar uma conversa consigo mesmo.');
    }

    const { data: existing, error: findError } = await supabase
      .from('conversations')
      .select('id')
      .eq('pet_id', petId)
      .eq('adopter_id', adopterId)
      .maybeSingle();

    if (findError) {
      throw new Error('Erro ao verificar conversa existente.');
    }

    if (existing) {
      return this.getConversationById(existing.id, adopterId);
    }

    const { data: created, error: createError } = await supabase
      .from('conversations')
      .insert({
        pet_id: petId,
        adopter_id: adopterId,
        owner_id: ownerId,
      })
      .select('id')
      .single();

    if (createError) {
      if (createError.code === '23505') {
        const { data: retryExisting, error: retryError } = await supabase
          .from('conversations')
          .select('id')
          .eq('pet_id', petId)
          .eq('adopter_id', adopterId)
          .single();

        if (!retryError && retryExisting) {
          return this.getConversationById(retryExisting.id, adopterId);
        }
      }
      if (createError.code === '42501') {
        throw new Error(
          'Não foi possível iniciar a conversa. Verifique se o pet ainda está disponível para adoção.',
        );
      }
      throw new Error('Não foi possível iniciar a conversa com o responsável.');
    }

    if (!created) {
      throw new Error('Não foi possível obter a conversa criada.');
    }

    return this.getConversationById(created.id, adopterId);
  },

  async listMessages(conversationId: string, currentUserId: string): Promise<ChatMessage[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, content, created_at, read_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error || !data) {
      throw new Error('Não foi possível carregar o histórico de mensagens.');
    }

    return (data as MessageRow[]).map((row) => mapMessageRow(row, currentUserId));
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
  ): Promise<ChatMessage> {
    const trimmed = content.trim();
    if (!trimmed) {
      throw new Error('A mensagem não pode estar vazia.');
    }

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: trimmed,
      })
      .select('id, conversation_id, sender_id, content, created_at, read_at')
      .single();

    if (error || !data) {
      throw new Error('Não foi possível enviar sua mensagem.');
    }

    return mapMessageRow(data as MessageRow, senderId);
  },

  async markConversationAsRead(conversationId: string, currentUserId: string): Promise<void> {
    const { error } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', currentUserId)
      .is('read_at', null);

    if (error) {
      throw new Error('Erro ao marcar mensagens como lidas.');
    }
  },
};
