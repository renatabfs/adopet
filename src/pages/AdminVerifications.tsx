import { useEffect, useState } from 'react';
import { BadgeCheck, Building2, Calendar, FileText, Globe, Mail, MapPin, Phone, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Button } from '../components/Button';
import {
  adminVerificationService,
  type PendingVerificationItem,
} from '../services/adminVerificationService';

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function AdminVerifications() {
  const [items, setItems] = useState<PendingVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  async function loadPending() {
    setError('');
    setLoading(true);
    try {
      const data = await adminVerificationService.listPendingRequests();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar solicitações.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function handleApprove(item: PendingVerificationItem) {
    const confirmed = window.confirm(
      `Confirmar aprovação da organização "${item.organizationName}" (versão ${item.legalDataVersion})?`,
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setProcessingId(item.id);
    try {
      await adminVerificationService.approveRequest(item.id);
      setFeedback(`Solicitação de "${item.organizationName}" aprovada com sucesso.`);
      await loadPending();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao aprovar solicitação.');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(item: PendingVerificationItem) {
    const reason = (reasons[item.id] ?? '').trim();
    if (!reason) {
      setError(`Informe uma justificativa para rejeitar "${item.organizationName}".`);
      return;
    }

    const confirmed = window.confirm(
      `Confirmar rejeição da organização "${item.organizationName}"?`,
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    setProcessingId(item.id);
    try {
      await adminVerificationService.rejectRequest(item.id, reason);
      setFeedback(`Solicitação de "${item.organizationName}" rejeitada.`);
      setReasons((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      await loadPending();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao rejeitar solicitação.');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-4xl flex-col gap-6 py-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold text-primary md:text-2xl">
            Verificação de ONGs
          </h1>
          <p className="text-sm text-gray-dark">
            Analise as solicitações pendentes de verificação institucional.
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">
            {error}
          </div>
        )}

        {feedback && (
          <div className="rounded-md border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm font-medium text-secondary">
            {feedback}
          </div>
        )}

        {loading && (
          <p className="py-8 text-center text-sm text-gray-dark">
            Carregando solicitações pendentes...
          </p>
        )}

        {!loading && items.length === 0 && !error && (
          <div className="rounded-lg bg-gray-light p-8 text-center text-sm text-gray-dark">
            Nenhuma solicitação pendente de verificação no momento.
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="flex flex-col gap-4">
            {items.map((item) => {
              const isBusy = processingId === item.id;
              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-lg bg-gray-light p-5 md:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-primary">
                        <Building2 size={18} />
                        <span>{item.organizationName}</span>
                      </h2>
                      <p className="text-xs text-gray-dark">
                        Responsável: <strong>{item.profileName}</strong>
                        {item.profileCity ? ` · ${item.profileCity}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-xs text-gray-dark">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-primary shadow-xs">
                        <Calendar size={13} />
                        {formatDate(item.createdAt)}
                      </span>
                      <span className="text-[11px] text-gray-dark/80">
                        Versão dos dados legais: <strong>v{item.legalDataVersion}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 rounded-md bg-white p-4 text-sm text-gray-dark sm:grid-cols-2">
                    <p>
                      <span className="block text-xs text-gray-dark/70">Razão social</span>
                      <strong>{item.legalName || 'Não informada'}</strong>
                    </p>
                    <p>
                      <span className="block text-xs text-gray-dark/70">CNPJ</span>
                      <strong>{item.documentCnpj || 'Não informado'}</strong>
                    </p>
                    {item.serviceRegion && (
                      <p className="inline-flex items-center gap-1.5 text-xs">
                        <MapPin size={14} className="text-primary" />
                        <span>{item.serviceRegion}</span>
                      </p>
                    )}
                    {item.publicEmail && (
                      <p className="inline-flex items-center gap-1.5 text-xs">
                        <Mail size={14} className="text-primary" />
                        <span>{item.publicEmail}</span>
                      </p>
                    )}
                    {item.publicPhone && (
                      <p className="inline-flex items-center gap-1.5 text-xs">
                        <Phone size={14} className="text-primary" />
                        <span>{item.publicPhone}</span>
                      </p>
                    )}
                    {item.websiteUrl && (
                      <p className="inline-flex items-center gap-1.5 text-xs">
                        <Globe size={14} className="text-primary" />
                        <a
                          href={item.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          {item.websiteUrl}
                        </a>
                      </p>
                    )}
                  </div>

                  {item.submittedNotes && (
                    <div className="rounded-md bg-white/80 p-3 text-xs text-gray-dark">
                      <p className="mb-1 inline-flex items-center gap-1 font-semibold text-primary">
                        <FileText size={13} />
                        Observações enviadas
                      </p>
                      <p className="whitespace-pre-line">{item.submittedNotes}</p>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 border-t border-gray-medium/20 pt-3">
                    <textarea
                      rows={2}
                      placeholder="Justificativa obrigatória em caso de rejeição..."
                      value={reasons[item.id] ?? ''}
                      onChange={(e) =>
                        setReasons((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-full resize-none rounded-md bg-white px-3 py-2 text-xs text-gray-dark shadow-xs outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        onClick={() => handleApprove(item)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5"
                      >
                        <BadgeCheck size={16} />
                        <span>{isBusy ? 'Processando...' : 'Aprovar'}</span>
                      </Button>

                      <button
                        type="button"
                        onClick={() => handleReject(item)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-md border border-coral/40 bg-white px-4 py-2 text-sm font-semibold text-coral transition-colors hover:bg-coral/10 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                      >
                        <XCircle size={16} />
                        <span>Rejeitar</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
}
