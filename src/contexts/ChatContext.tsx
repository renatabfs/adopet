
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { useAuth } from '../hooks/useAuth';
import { chatService } from '../services/chatService';
import { supabase } from '../services/supabase';
import type {
    ChatMessage,
    Conversation,
    ConversationRow,
    MessageRow,
} from '../types/chat';

export type MessageProcessingStatus = 'in_flight' | 'done';

type MessageProcessingMap = Map<string, MessageProcessingStatus>;
type ReconcileSeqMap = Map<string, number>;
type ConversationByIdMap = Map<string, Conversation>;
type StringSet = Set<string>;

interface ChatContextData {
    conversations: Conversation[];
    loading: boolean;
    error: string;
    totalUnreadCount: number;
    activeConversationId: string | null;
    setActiveConversationId: (conversationId: string | null) => void;
    refreshConversations: () => Promise<void>;
    startConversation: (petId: string, ownerId: string) => Promise<Conversation>;
    registerLocalMessage: (message: ChatMessage) => void;
    markAsRead: (conversationId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextData | undefined>(undefined);

const MAX_TRACKED_MESSAGE_IDS = 500;

function sortConversationsByRecent(list: Conversation[]): Conversation[] {
    return [...list].sort((a, b) => {
        const timeA = new Date(a.lastMessage?.createdAt ?? a.updatedAt).getTime();
        const timeB = new Date(b.lastMessage?.createdAt ?? b.updatedAt).getTime();
        return timeB - timeA;
    });
}

export function ChatProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();

    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [activeConversationId, setActiveConversationIdState] =
        useState<string | null>(null);

    const currentUserIdRef = useRef<string | null>(null);
    currentUserIdRef.current = user?.id ?? null;

    const prevUserIdRef = useRef<string | null>(null);
    const authSessionGenRef = useRef<number>(0);
    const refreshSeqRef = useRef<number>(0);

    const activeConversationIdRef = useRef<string | null>(null);
    activeConversationIdRef.current = activeConversationId;

    const conversationsRef = useRef<Conversation[]>([]);
    conversationsRef.current = conversations;

    const messageProcessingStateRef = useRef<MessageProcessingMap>(new Map());
    const reconcileSeqByConvRef = useRef<ReconcileSeqMap>(new Map());

    const setActiveConversationId = useCallback(
        (conversationId: string | null) => {
            activeConversationIdRef.current = conversationId;
            setActiveConversationIdState(conversationId);
        },
        [],
    );

    const nextReconcileSeq = useCallback((conversationId: string): number => {
        const next =
            (reconcileSeqByConvRef.current.get(conversationId) ?? 0) + 1;
        reconcileSeqByConvRef.current.set(conversationId, next);
        return next;
    }, []);

    const setMessageStatus = useCallback(
        (messageId: string, status: MessageProcessingStatus) => {
            const map = messageProcessingStateRef.current;
            map.set(messageId, status);

            if (map.size > MAX_TRACKED_MESSAGE_IDS) {
                for (const [id, entryStatus] of map.entries()) {
                    if (entryStatus === 'done') {
                        map.delete(id);
                        if (map.size <= MAX_TRACKED_MESSAGE_IDS) break;
                    }
                }
            }
        },
        [],
    );

    const clearMessageStatus = useCallback((messageId: string) => {
        messageProcessingStateRef.current.delete(messageId);
    }, []);

    const reconcileConversationUnreadCount = useCallback(
        async (conversationId: string) => {
            const expectedUserId = currentUserIdRef.current;
            if (!expectedUserId) return;

            const sessionGen = authSessionGenRef.current;
            const requestSeq = nextReconcileSeq(conversationId);

            try {
                const exactUnread =
                    await chatService.getUnreadCountForConversation(
                        conversationId,
                        expectedUserId,
                    );

                if (
                    authSessionGenRef.current !== sessionGen ||
                    currentUserIdRef.current !== expectedUserId
                ) {
                    return;
                }

                if (
                    reconcileSeqByConvRef.current.get(conversationId) !== requestSeq
                ) {
                    return;
                }

                setConversations((prev) =>
                    prev.map((conv) =>
                        conv.id === conversationId
                            ? { ...conv, unreadCount: exactUnread }
                            : conv,
                    ),
                );
            } catch {
            }
        },
        [nextReconcileSeq],
    );

    const refreshConversations = useCallback(async () => {
        const expectedUserId = currentUserIdRef.current;

        if (!expectedUserId) {
            refreshSeqRef.current += 1;
            setConversations([]);
            setError('');
            setLoading(false);
            messageProcessingStateRef.current.clear();
            reconcileSeqByConvRef.current.clear();
            return;
        }

        const sessionGen = authSessionGenRef.current;
        const refreshSeq = ++refreshSeqRef.current;
        const seqSnapshotBeforeFetch: ReconcileSeqMap = new Map(
            reconcileSeqByConvRef.current,
        );

        setLoading(true);
        setError('');

        try {
            const list = await chatService.listConversations(expectedUserId);

            if (
                authSessionGenRef.current !== sessionGen ||
                currentUserIdRef.current !== expectedUserId ||
                refreshSeqRef.current !== refreshSeq
            ) {
                return;
            }

            const staleIds: StringSet = new Set();

            for (const fetchedConv of list) {
                if (fetchedConv.lastMessage?.id) {
                    setMessageStatus(fetchedConv.lastMessage.id, 'done');
                }

                const seqBefore =
                    seqSnapshotBeforeFetch.get(fetchedConv.id) ?? 0;
                const seqNow =
                    reconcileSeqByConvRef.current.get(fetchedConv.id) ?? 0;

                if (seqNow !== seqBefore) {
                    staleIds.add(fetchedConv.id);
                } else {
                    nextReconcileSeq(fetchedConv.id);
                }
            }

            const mergedIdSet: StringSet = new Set(list.map((c) => c.id));
            const keepLocalOnlyIds: StringSet = new Set();

            for (const existingConv of conversationsRef.current) {
                if (!mergedIdSet.has(existingConv.id)) {
                    const seqBefore =
                        seqSnapshotBeforeFetch.get(existingConv.id) ?? 0;
                    const seqNow =
                        reconcileSeqByConvRef.current.get(existingConv.id) ?? 0;

                    if (seqNow !== seqBefore) {
                        keepLocalOnlyIds.add(existingConv.id);
                    }
                }
            }

            setConversations((prev) => {
                const prevById: ConversationByIdMap = new Map();

                for (const item of prev) {
                    prevById.set(item.id, item);
                }

                const merged = list.map((fetchedConv) => {
                    if (staleIds.has(fetchedConv.id)) {
                        return prevById.get(fetchedConv.id) ?? fetchedConv;
                    }

                    return fetchedConv;
                });

                for (const existingConv of prev) {
                    if (
                        !mergedIdSet.has(existingConv.id) &&
                        keepLocalOnlyIds.has(existingConv.id)
                    ) {
                        merged.push(existingConv);
                    }
                }

                return sortConversationsByRecent(merged);
            });

            for (const convId of staleIds) {
                void reconcileConversationUnreadCount(convId);
            }
        } catch (err) {
            if (
                authSessionGenRef.current !== sessionGen ||
                currentUserIdRef.current !== expectedUserId ||
                refreshSeqRef.current !== refreshSeq
            ) {
                return;
            }

            setError(
                err instanceof Error ? err.message : 'Erro ao carregar conversas.',
            );
        } finally {
            if (
                authSessionGenRef.current === sessionGen &&
                currentUserIdRef.current === expectedUserId &&
                refreshSeqRef.current === refreshSeq
            ) {
                setLoading(false);
            }
        }
    }, [
        nextReconcileSeq,
        setMessageStatus,
        reconcileConversationUnreadCount,
    ]);

    useEffect(() => {
        const nextUserId = user?.id ?? null;
        const userChanged = prevUserIdRef.current !== nextUserId;
        prevUserIdRef.current = nextUserId;

        authSessionGenRef.current += 1;
        refreshSeqRef.current += 1;

        if (userChanged) {
            setConversations([]);
            setError('');
            setActiveConversationId(null);
            conversationsRef.current = [];
            messageProcessingStateRef.current.clear();
            reconcileSeqByConvRef.current.clear();
        }

        if (!nextUserId) {
            setLoading(false);
            return;
        }

        void refreshConversations();
    }, [user?.id, refreshConversations, setActiveConversationId]);

    const registerLocalMessage = useCallback(
        (message: ChatMessage) => {
            const activeUserId = currentUserIdRef.current;

            if (!activeUserId || message.senderId !== activeUserId) {
                return;
            }

            setMessageStatus(message.id, 'done');
            nextReconcileSeq(message.conversationId);

            setConversations((prev) =>
                sortConversationsByRecent(
                    prev.map((conv) => {
                        if (conv.id !== message.conversationId) return conv;

                        return {
                            ...conv,
                            updatedAt: message.createdAt,
                            lastMessage: {
                                id: message.id,
                                content: message.content,
                                senderId: message.senderId,
                                createdAt: message.createdAt,
                                readAt: message.readAt,
                            },
                        };
                    }),
                ),
            );
        },
        [setMessageStatus, nextReconcileSeq],
    );

    const markAsRead = useCallback(
        async (conversationId: string) => {
            const expectedUserId = currentUserIdRef.current;
            if (!expectedUserId) return;

            const sessionGen = authSessionGenRef.current;
            nextReconcileSeq(conversationId);

            const previousLastMessage = conversationsRef.current.find(
                (conv) => conv.id === conversationId,
            )?.lastMessage;

            const nowIso = new Date().toISOString();

            setConversations((prev) =>
                prev.map((conv) => {
                    if (conv.id !== conversationId) return conv;

                    const shouldMarkLastMsg =
                        Boolean(conv.lastMessage) &&
                        conv.lastMessage!.senderId !== expectedUserId &&
                        conv.lastMessage!.readAt === null;

                    return {
                        ...conv,
                        unreadCount: 0,
                        lastMessage: shouldMarkLastMsg
                            ? { ...conv.lastMessage!, readAt: nowIso }
                            : conv.lastMessage,
                    };
                }),
            );

            try {
                await chatService.markConversationAsRead(
                    conversationId,
                    expectedUserId,
                );

                if (
                    authSessionGenRef.current !== sessionGen ||
                    currentUserIdRef.current !== expectedUserId
                ) {
                    return;
                }

                await reconcileConversationUnreadCount(conversationId);
            } catch (err) {
                if (
                    authSessionGenRef.current === sessionGen &&
                    currentUserIdRef.current === expectedUserId
                ) {
                    setConversations((prev) =>
                        prev.map((conv) => {
                            if (conv.id !== conversationId) return conv;

                            const currentLastMessage = conv.lastMessage;
                            const canRestoreLastMessage =
                                previousLastMessage &&
                                currentLastMessage?.id === previousLastMessage.id;

                            return {
                                ...conv,
                                lastMessage: canRestoreLastMessage
                                    ? previousLastMessage
                                    : currentLastMessage,
                            };
                        }),
                    );

                    await reconcileConversationUnreadCount(conversationId);
                }

                throw err;
            }
        },
        [nextReconcileSeq, reconcileConversationUnreadCount],
    );

    const startConversation = useCallback(
        async (petId: string, ownerId: string): Promise<Conversation> => {
            const expectedUserId = currentUserIdRef.current;

            if (!expectedUserId) {
                throw new Error('Você precisa estar logado para iniciar uma conversa.');
            }

            const sessionGen = authSessionGenRef.current;

            const conversation = await chatService.getOrCreateConversation(
                petId,
                expectedUserId,
                ownerId,
            );

            if (
                authSessionGenRef.current === sessionGen &&
                currentUserIdRef.current === expectedUserId
            ) {
                nextReconcileSeq(conversation.id);

                if (conversation.lastMessage?.id) {
                    setMessageStatus(conversation.lastMessage.id, 'done');
                }

                setConversations((prev) => {
                    const exists = prev.some((c) => c.id === conversation.id);

                    if (exists) {
                        return sortConversationsByRecent(
                            prev.map((c) =>
                                c.id === conversation.id ? conversation : c,
                            ),
                        );
                    }

                    return sortConversationsByRecent([conversation, ...prev]);
                });
            }

            return conversation;
        },
        [nextReconcileSeq, setMessageStatus],
    );

    useEffect(() => {
        if (!user) return;

        const expectedUserId = user.id;
        const sessionGen = authSessionGenRef.current;

        const isStaleSession = () =>
            authSessionGenRef.current !== sessionGen ||
            currentUserIdRef.current !== expectedUserId;

        const channel = supabase
            .channel(`adopet-chat-sync-${expectedUserId}-${sessionGen}`)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'conversations' },
                async (payload) => {
                    if (isStaleSession()) return;

                    const newConvRow = payload.new as ConversationRow;

                    if (
                        newConvRow.adopter_id !== expectedUserId &&
                        newConvRow.owner_id !== expectedUserId
                    ) {
                        return;
                    }

                    if (
                        conversationsRef.current.some(
                            (c) => c.id === newConvRow.id,
                        )
                    ) {
                        return;
                    }

                    try {
                        const fullConv = await chatService.getConversationById(
                            newConvRow.id,
                            expectedUserId,
                        );

                        if (isStaleSession()) return;

                        nextReconcileSeq(fullConv.id);

                        if (fullConv.lastMessage?.id) {
                            setMessageStatus(fullConv.lastMessage.id, 'done');
                        }

                        setConversations((prev) => {
                            if (prev.some((c) => c.id === fullConv.id)) return prev;

                            return sortConversationsByRecent([fullConv, ...prev]);
                        });
                    } catch {
                    }
                },
            )
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'messages' },
                async (payload) => {
                    if (isStaleSession()) return;

                    const newMsg = payload.new as MessageRow;
                    const existingStatus =
                        messageProcessingStateRef.current.get(newMsg.id);

                    if (
                        existingStatus === 'in_flight' ||
                        existingStatus === 'done'
                    ) {
                        return;
                    }

                    setMessageStatus(newMsg.id, 'in_flight');

                    const isKnownConversation = conversationsRef.current.some(
                        (c) => c.id === newMsg.conversation_id,
                    );

                    const isFromOther = newMsg.sender_id !== expectedUserId;
                    const isOpen =
                        activeConversationIdRef.current === newMsg.conversation_id;

                    try {
                        if (!isKnownConversation) {
                            if (isFromOther && isOpen) {
                                await chatService.markConversationAsRead(
                                    newMsg.conversation_id,
                                    expectedUserId,
                                );

                                if (isStaleSession()) return;
                            }

                            const fetched = await chatService.getConversationById(
                                newMsg.conversation_id,
                                expectedUserId,
                            );

                            if (isStaleSession()) return;

                            nextReconcileSeq(fetched.id);

                            setConversations((prev) => {
                                if (prev.some((c) => c.id === fetched.id)) return prev;

                                return sortConversationsByRecent([fetched, ...prev]);
                            });

                            setMessageStatus(newMsg.id, 'done');
                            return;
                        }

                        nextReconcileSeq(newMsg.conversation_id);

                        setConversations((prev) =>
                            sortConversationsByRecent(
                                prev.map((conv) => {
                                    if (conv.id !== newMsg.conversation_id) return conv;

                                    return {
                                        ...conv,
                                        updatedAt: newMsg.created_at,
                                        unreadCount:
                                            isFromOther && !isOpen
                                                ? conv.unreadCount + 1
                                                : conv.unreadCount,
                                        lastMessage: {
                                            id: newMsg.id,
                                            content: newMsg.content,
                                            senderId: newMsg.sender_id,
                                            createdAt: newMsg.created_at,
                                            readAt: newMsg.read_at,
                                        },
                                    };
                                }),
                            ),
                        );

                        if (isFromOther && isOpen) {
                            await markAsRead(newMsg.conversation_id);
                        } else if (isFromOther) {
                            await reconcileConversationUnreadCount(
                                newMsg.conversation_id,
                            );
                        }

                        if (!isStaleSession()) {
                            setMessageStatus(newMsg.id, 'done');
                        }
                    } catch {
                        clearMessageStatus(newMsg.id);

                        if (!isStaleSession() && isKnownConversation) {
                            await reconcileConversationUnreadCount(
                                newMsg.conversation_id,
                            );
                        }
                    }
                },
            )
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'messages' },
                async (payload) => {
                    if (isStaleSession()) return;

                    const updatedMsg = payload.new as MessageRow;

                    const isKnownConversation = conversationsRef.current.some(
                        (c) => c.id === updatedMsg.conversation_id,
                    );

                    if (!isKnownConversation) return;

                    nextReconcileSeq(updatedMsg.conversation_id);

                    setConversations((prev) =>
                        prev.map((conv) => {
                            if (conv.id !== updatedMsg.conversation_id) return conv;

                            const isLast = conv.lastMessage?.id === updatedMsg.id;

                            return {
                                ...conv,
                                lastMessage:
                                    isLast && conv.lastMessage
                                        ? {
                                            ...conv.lastMessage,
                                            readAt: updatedMsg.read_at,
                                        }
                                        : conv.lastMessage,
                            };
                        }),
                    );

                    await reconcileConversationUnreadCount(
                        updatedMsg.conversation_id,
                    );
                },
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [
        user?.id,
        nextReconcileSeq,
        setMessageStatus,
        clearMessageStatus,
        markAsRead,
        reconcileConversationUnreadCount,
    ]);

    const totalUnreadCount = useMemo(
        () => conversations.reduce((acc, conv) => acc + conv.unreadCount, 0),
        [conversations],
    );

    return (
        <ChatContext.Provider
            value={{
                conversations,
                loading,
                error,
                totalUnreadCount,
                activeConversationId,
                setActiveConversationId,
                refreshConversations,
                startConversation,
                registerLocalMessage,
                markAsRead,
            }}
        >
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    const context = useContext(ChatContext);

    if (!context) {
        throw new Error('useChat deve ser utilizado dentro de um ChatProvider.');
    }

    return context;
}
