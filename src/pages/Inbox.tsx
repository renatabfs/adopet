import { MessageCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ChatInboxList } from '../components/ChatInboxList';
import { useChat } from '../contexts/ChatContext';

export function Inbox() {
  const { conversations, loading, error, totalUnreadCount, refreshConversations } = useChat();

  return (
    <Layout showUser>
      <section className="flex w-full max-w-5xl flex-col gap-5 py-2">
        <div>
          <h1 className="text-xl font-bold text-primary md:text-2xl">Conversas</h1>
          <p className="mt-1 text-xs text-gray-dark md:text-sm">
            Converse com responsáveis e acompanhe seus processos de adoção.
          </p>
        </div>

        <div className="grid min-h-[520px] w-full grid-cols-1 overflow-hidden rounded-xl border border-gray-medium/40 bg-white shadow-xs md:grid-cols-12">
          <div className="flex flex-col border-b border-gray-medium/30 md:col-span-5 md:border-b-0 md:border-r lg:col-span-4">
            <ChatInboxList
              conversations={conversations}
              loading={loading}
              error={error}
              totalUnreadCount={totalUnreadCount}
              onRetry={() => {
                void refreshConversations();
              }}
            />
          </div>

          <div className="hidden flex-col items-center justify-center gap-3 bg-gray-light/40 p-8 text-center md:col-span-7 md:flex lg:col-span-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageCircle size={26} />
            </div>
            <div className="max-w-sm space-y-1">
              <h2 className="text-base font-semibold text-primary">
                Selecione uma conversa
              </h2>
              <p className="text-xs leading-relaxed text-gray-dark md:text-sm">
                Escolha uma conversa na caixa de entrada ao lado para visualizar o histórico e enviar mensagens.
              </p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
