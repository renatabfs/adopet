import { MessageCircle, RefreshCw, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Conversation } from '../types/chat';

interface ChatInboxListProps {
  conversations: Conversation[];
  loading: boolean;
  error: string;
  totalUnreadCount: number;
  selectedConversationId?: string;
  onRetry: () => void;
}

function formatInboxTimestamp(isoDate?: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfTarget.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) {
    return 'Ontem';
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
}

export function ChatInboxList({
  conversations,
  loading,
  error,
  totalUnreadCount,
  selectedConversationId,
  onRetry,
}: ChatInboxListProps) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-gray-medium/30 px-4 py-3.5">
        <h2 className="text-sm font-semibold text-primary">Caixa de entrada</h2>
        {totalUnreadCount > 0 && (
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {totalUnreadCount === 1 ? '1 nova' : `${totalUnreadCount} novas`}
          </span>
        )}
      </div>

      {loading && conversations.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <p className="text-xs text-gray-dark md:text-sm">Carregando suas conversas...</p>
        </div>
      )}

      {!loading && error && conversations.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <p className="text-xs text-coral md:text-sm">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-medium/60 bg-white px-3.5 py-2 text-xs font-medium text-gray-dark transition-colors hover:border-primary hover:text-primary cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Tentar novamente</span>
          </button>
        </div>
      )}

      {!loading && !error && conversations.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
            <MessageCircle size={22} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-gray-dark">Nenhuma conversa ainda</p>
            <p className="text-xs leading-relaxed text-gray-dark/80">
              Quando você falar com um responsável ou receber interesse em um pet, suas conversas aparecerão aqui.
            </p>
          </div>
          <Link
            to="/pets"
            className="mt-1 inline-flex items-center justify-center rounded-md bg-coral px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-coral-hover"
          >
            Explorar pets disponíveis
          </Link>
        </div>
      )}

      {conversations.length > 0 && (
        <ul className="flex-1 divide-y divide-gray-medium/25 overflow-y-auto" aria-label="Lista de conversas">
          {conversations.map((conversation) => {
            const isSelected = conversation.id === selectedConversationId;
            const hasUnread = conversation.unreadCount > 0;
            const highlightRow = isSelected || hasUnread;
            const timestamp = formatInboxTimestamp(
              conversation.lastMessage?.createdAt ?? conversation.updatedAt,
            );

            return (
              <li key={conversation.id}>
                <Link
                  to={`/mensagens/${conversation.id}`}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`flex items-center gap-3.5 px-4 py-3.5 transition-colors ${
                    highlightRow
                      ? 'border-l-4 border-primary bg-cream'
                      : 'border-l-4 border-transparent bg-white hover:bg-gray-light/70'
                  }`}
                >
                  <div className="relative h-12 w-12 shrink-0">
                    <div
                      className={`flex h-12 w-12 items-center justify-center overflow-hidden rounded-full ring-2 ${
                        isSelected ? 'ring-primary' : 'ring-secondary'
                      } bg-secondary/15 text-base font-bold text-primary`}
                    >
                      {conversation.pet.imageUrl ? (
                        <img
                          src={conversation.pet.imageUrl}
                          alt={conversation.pet.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{conversation.pet.name[0]}</span>
                      )}
                    </div>

                    <div
                      className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gray-light text-gray-dark shadow-2xs"
                      title={conversation.otherParticipant.name}
                    >
                      {conversation.otherParticipant.avatarUrl ? (
                        <img
                          src={conversation.otherParticipant.avatarUrl}
                          alt={conversation.otherParticipant.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User size={11} />
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-primary">
                        {conversation.pet.name}
                      </span>
                      {timestamp && (
                        <span className="shrink-0 text-[11px] text-gray-dark/80">{timestamp}</span>
                      )}
                    </div>

                    <p className="truncate text-xs font-medium text-gray-dark">
                      {conversation.otherParticipant.name}
                    </p>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p
                        className={`truncate text-xs ${
                          hasUnread ? 'font-medium text-gray-dark' : 'text-gray-dark/80'
                        }`}
                      >
                        {conversation.lastMessage?.content ?? 'Nenhuma mensagem ainda'}
                      </p>

                      {hasUnread && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-semibold text-white">
                          {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
