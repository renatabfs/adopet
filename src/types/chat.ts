export interface ConversationRow {
    id: string;
    pet_id: string;
    adopter_id: string;
    owner_id: string;
    created_at: string;
    updated_at: string;
  }
  
  export interface MessageRow {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
    created_at: string;
    read_at: string | null;
  }
  
  export interface InboxSummaryRow {
    conversation_id: string;
    last_message_id: string | null;
    last_message_content: string | null;
    last_message_sender_id: string | null;
    last_message_created_at: string | null;
    last_message_read_at: string | null;
    unread_count: number;
  }
  
  export interface PublicProfileRow {
    id: string;
    name: string;
    city: string | null;
    avatar_path: string | null;
  }
  
  export interface ChatParticipant {
    id: string;
    name: string;
    city?: string;
    avatarUrl?: string;
  }
  
  export interface ChatPetSummary {
    id: string;
    name: string;
    location: string;
    imageUrl?: string;
  }
  
  export interface Conversation {
    id: string;
    petId: string;
    adopterId: string;
    ownerId: string;
    createdAt: string;
    updatedAt: string;
    pet: ChatPetSummary;
    otherParticipant: ChatParticipant;
    lastMessage?: {
      id: string;
      content: string;
      senderId: string;
      createdAt: string;
      readAt: string | null;
    };
    unreadCount: number;
  }
  
  export interface ChatMessage {
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    createdAt: string;
    readAt: string | null;
    isMine: boolean;
  }
  