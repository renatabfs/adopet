import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, CheckCheck, MessageCircle, Send, User } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ChatInboxList } from '../components/ChatInboxList';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../contexts/ChatContext';
import { chatService, mapMessageRow } from '../services/chatService';
import { supabase } from '../services/supabase';
import type { ChatMessage, Conversation, MessageRow } from '../types/chat';

function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatDateSeparator(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfTarget.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function getDateKey(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();

  for (const msg of existing) {
    byId.set(msg.id, msg);
  }

  for (const msg of incoming) {
    const prev = byId.get(msg.id);
    if (prev) {
      byId.set(msg.id, {
        ...msg,
        readAt: msg.readAt ?? prev.readAt,
      });
    } else {
      byId.set(msg.id, msg);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (timeA !== timeB) return timeA - timeB;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const {
    conversations,
    loading: inboxLoading,
    error: inboxError,
    totalUnreadCount,
    refreshConversations,
    setActiveConversationId,
    registerLocalMessage,
    markAsRead,
  } = useChat();

  const conversationFromContext = useMemo(
    () => conversations.find((item) => item.id === id),
    [conversations, id],
  );

  const [fallbackConversation, setFallbackConversation] = useState<Conversation | null>(null);
  const activeConversation = conversationFromContext ?? fallbackConversation;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState<boolean>(true);
  const [threadError, setThreadError] = useState<string>('');
  const [draft, setDraft] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [sendError, setSendError] = useState<string>('');
  const [firstUnreadIdOnOpen, setFirstUnreadIdOnOpen] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentConversationIdRef = useRef<string | undefined>(id);
  currentConversationIdRef.current = id;
  const sendRequestGenRef = useRef<number>(0);

  useEffect(() => {
    setActiveConversationId(id ?? null);
    return () => {
      setActiveConversationId(null);
    };
  }, [id, setActiveConversationId]);

  useEffect(() => {
    sendRequestGenRef.current += 1;
    setSending(false);
    setDraft('');
    setFallbackConversation(null);
    setMessages([]);
    setThreadError('');
    setSendError('');
    setFirstUnreadIdOnOpen(null);

    if (!id || !user) {
      setLoadingThread(false);
      return;
    }

    let mounted = true;
    const currentUserId = user.id;
    const conversationId = id;

    setLoadingThread(true);

    async function loadThread() {
      try {
        const [loadedConversation, loadedMessages] = await Promise.all([
          chatService.getConversationById(conversationId, currentUserId),
          chatService.listMessages(conversationId, currentUserId),
        ]);

        if (!mounted) return;

        setFallbackConversation(loadedConversation);
        setMessages((prev) => mergeMessages(prev, loadedMessages));

        const firstUnread = loadedMessages.find((m) => !m.isMine && m.readAt === null);
        setFirstUnreadIdOnOpen(firstUnread?.id ?? null);

        if (firstUnread || loadedConversation.unreadCount > 0) {
          void markAsRead(conversationId);
        }
      } catch (err) {
        if (!mounted) return;
        setThreadError(
          err instanceof Error ? err.message : 'Não foi possível carregar a conversa.',
        );
      } finally {
        if (mounted) {
          setLoadingThread(false);
        }
      }
    }

    void loadThread();

    return () => {
      mounted = false;
    };
  }, [id, user?.id, markAsRead]);

  useEffect(() => {
    if (!id || !user) return;
    const currentUserId = user.id;
    const conversationId = id;

    const channel = supabase
      .channel(`adopet-conversation-${conversationId}-${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = mapMessageRow(payload.new as MessageRow, currentUserId);
          setMessages((prev) => mergeMessages(prev, [incoming]));

          if (!incoming.isMine) {
            void markAsRead(conversationId);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as MessageRow;
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? { ...m, readAt: updated.read_at } : m)),
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [id, user?.id, markAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, id]);

  async function handleSendMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!id || !user || sending) return;

    const trimmed = draft.trim();
    if (!trimmed) return;

    const targetConversationId = id;
    const senderId = user.id;
    const sendGen = ++sendRequestGenRef.current;

    setSending(true);
    setSendError('');

    try {
      const sent = await chatService.sendMessage(targetConversationId, senderId, trimmed);
      registerLocalMessage(sent);

      if (
        sendRequestGenRef.current === sendGen &&
        currentConversationIdRef.current === targetConversationId
      ) {
        setMessages((prev) => mergeMessages(prev, [sent]));
        setDraft('');
      }
    } catch (err) {
      if (
        sendRequestGenRef.current === sendGen &&
        currentConversationIdRef.current === targetConversationId
      ) {
        setSendError(err instanceof Error ? err.message : 'Erro ao enviar mensagem.');
      }
    } finally {
      if (
        sendRequestGenRef.current === sendGen &&
        currentConversationIdRef.current === targetConversationId
      ) {
        setSending(false);
      }
    }
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-5xl flex-col gap-5 py-2">
        <div className="hidden md:block">
          <h1 className="text-xl font-bold text-primary md:text-2xl">Conversas</h1>
          <p className="mt-1 text-xs text-gray-dark md:text-sm">
            Converse com responsáveis e acompanhe seus processos de adoção.
          </p>
        </div>

        <div className="grid h-[74vh] min-h-[520px] max-h-[680px] w-full grid-cols-1 overflow-hidden rounded-xl border border-gray-medium/40 bg-white shadow-xs md:grid-cols-12">
          <div className="hidden flex-col border-r border-gray-medium/30 md:col-span-5 md:flex lg:col-span-4">
            <ChatInboxList
              conversations={conversations}
              loading={inboxLoading}
              error={inboxError}
              totalUnreadCount={totalUnreadCount}
              selectedConversationId={id}
              onRetry={() => {
                void refreshConversations();
              }}
            />
          </div>

          <div className="flex h-full min-h-0 flex-col bg-white md:col-span-7 lg:col-span-8">
            {activeConversation && (
              <div className="flex items-center justify-between gap-3 border-b border-gray-medium/30 px-4 py-3 md:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Link
                    to="/mensagens"
                    aria-label="Voltar para caixa de entrada"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-gray-light md:hidden"
                  >
                    <ArrowLeft size={18} />
                  </Link>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-secondary bg-secondary/15 text-secondary">
                    {activeConversation.otherParticipant.avatarUrl ? (
                      <img
                        src={activeConversation.otherParticipant.avatarUrl}
                        alt={activeConversation.otherParticipant.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User size={20} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-gray-dark">
                      {activeConversation.otherParticipant.name}
                    </h2>
                    <p className="truncate text-xs text-gray-dark/80">
                      Sobre {activeConversation.pet.name}
                      {activeConversation.pet.location
                        ? ` · ${activeConversation.pet.location}`
                        : ''}
                    </p>
                  </div>
                </div>

                {activeConversation.pet.id && (
                  <Link
                    to={`/pets/${activeConversation.pet.id}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-gray-medium/50 bg-gray-light px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    {activeConversation.pet.imageUrl && (
                      <img
                        src={activeConversation.pet.imageUrl}
                        alt={activeConversation.pet.name}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                    )}
                    <span className="hidden sm:inline">Ver detalhes do pet</span>
                    <span className="sm:hidden">Ver pet</span>
                  </Link>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
              {loadingThread && (
                <div className="flex h-full items-center justify-center text-center">
                  <p className="text-xs text-gray-dark md:text-sm">Carregando mensagens...</p>
                </div>
              )}

              {!loadingThread && threadError && (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <p className="text-xs text-coral md:text-sm">{threadError}</p>
                  <Link
                    to="/mensagens"
                    className="text-xs font-semibold text-primary hover:underline md:text-sm"
                  >
                    Voltar para conversas
                  </Link>
                </div>
              )}

              {!loadingThread && !threadError && messages.length === 0 && activeConversation && (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                    <MessageCircle size={22} />
                  </div>
                  <p className="text-sm font-semibold text-gray-dark">
                    Inicie a conversa sobre {activeConversation.pet.name}
                  </p>
                  <p className="max-w-xs text-xs text-gray-dark/80">
                    Envie uma mensagem abaixo para tirar dúvidas e combinar os detalhes da adoção.
                  </p>
                </div>
              )}

              {!loadingThread && !threadError && messages.length > 0 && (
                <div className="flex flex-col gap-3">
                  {messages.map((message, index) => {
                    const prevMessage = index > 0 ? messages[index - 1] : undefined;
                    const showDateDivider =
                      !prevMessage ||
                      getDateKey(prevMessage.createdAt) !== getDateKey(message.createdAt);
                    const showUnreadDivider = firstUnreadIdOnOpen === message.id;

                    return (
                      <div key={message.id} className="flex flex-col gap-3">
                        {showDateDivider && (
                          <div className="my-1 flex justify-center">
                            <span className="rounded-full bg-gray-light px-3 py-1 text-[11px] font-medium text-gray-dark">
                              {formatDateSeparator(message.createdAt)}
                            </span>
                          </div>
                        )}

                        {showUnreadDivider && (
                          <div className="my-1 flex items-center gap-3">
                            <div className="h-px flex-1 bg-coral/30" />
                            <span className="text-[11px] font-semibold text-coral">
                              Novas mensagens
                            </span>
                            <div className="h-px flex-1 bg-coral/30" />
                          </div>
                        )}

                        <div
                          className={`flex max-w-[82%] flex-col md:max-w-[72%] ${
                            message.isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                          }`}
                        >
                          <div
                            className={`whitespace-pre-line break-words px-4 py-2.5 text-xs leading-relaxed shadow-2xs md:text-sm ${
                              message.isMine
                                ? 'rounded-2xl rounded-br-xs bg-primary text-white'
                                : 'rounded-2xl rounded-bl-xs bg-cream text-gray-dark'
                            }`}
                          >
                            {message.content}
                          </div>

                          <div className="mt-1 flex items-center gap-1 px-1 text-[11px] text-gray-dark/80">
                            <span>{formatMessageTime(message.createdAt)}</span>
                            {message.isMine &&
                              (message.readAt ? (
                                <CheckCheck
                                  size={13}
                                  className="text-secondary"
                                  aria-label="Mensagem lida"
                                />
                              ) : (
                                <Check
                                  size={13}
                                  className="text-gray-medium"
                                  aria-label="Mensagem enviada"
                                />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {!threadError && (
              <form
                onSubmit={handleSendMessage}
                className="border-t border-gray-medium/30 bg-white px-4 py-3 md:px-5"
              >
                {sendError && <p className="mb-2 text-xs text-coral">{sendError}</p>}
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Escreva sua mensagem..."
                    maxLength={5000}
                    disabled={sending || loadingThread}
                    aria-label="Escreva sua mensagem"
                    className="w-full rounded-md bg-gray-light px-4 py-2.5 text-xs text-gray-dark outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40 disabled:opacity-60 md:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={sending || loadingThread || draft.trim().length === 0}
                    aria-label="Enviar mensagem"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-coral px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-coral-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 md:px-5 md:text-sm"
                  >
                    <span className="hidden sm:inline">
                      {sending ? 'Enviando...' : 'Enviar'}
                    </span>
                    <Send size={15} />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
