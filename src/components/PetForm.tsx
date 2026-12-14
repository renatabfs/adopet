import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Camera, Images, Star, Trash2 } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { petSchema, type PetFormData } from '../schemas/forms';
import type { Pet, PetPhoto, SavePetPayload } from '../types/pet';

const MAX_EXTRA_PHOTOS = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const BRAZIL_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

const PET_SIZES = [
  'Porte pequeno',
  'Porte médio',
  'Porte médio/grande',
  'Porte grande',
];

export interface GalleryItem {
  key: string;
  kind: 'existing' | 'new';
  previewUrl: string;
  isCover: boolean;
  existingPhoto?: PetPhoto;
  file?: File;
}

export interface GalleryChanges {
  items: GalleryItem[];
  removedExistingPhotos: PetPhoto[];
  clearedLegacyCover?: boolean;
}

interface PetFormProps {
  initialData?: Pet;
  submitLabel: string;
  onSubmitPet: (data: SavePetPayload, gallery: GalleryChanges) => Promise<void>;
  onCancel: () => void;
}

export function PetForm({ initialData, submitLabel, onSubmitPet, onCancel }: PetFormProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());

  const [coverItem, setCoverItem] = useState<GalleryItem | null>(null);
  const [extraPhotos, setExtraPhotos] = useState<GalleryItem[]>([]);
  const [removedExisting, setRemovedExisting] = useState<PetPhoto[]>([]);
  const [clearedLegacyCover, setClearedLegacyCover] = useState(false);
  const [initializedPhotos, setInitializedPhotos] = useState(false);

  function createTrackedObjectUrl(file: File): string {
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);
    return url;
  }

  function revokeTrackedObjectUrl(url?: string) {
    if (!url || !objectUrlsRef.current.has(url)) return;
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  }

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const [fileError, setFileError] = useState('');
  const [galleryError, setGalleryError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PetFormData>({
    resolver: zodResolver(petSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      ageValue: initialData?.ageValue ?? 1,
      ageUnit: initialData?.ageUnit ?? 'months',
      size: initialData?.size ?? '',
      temperament: initialData?.temperament ?? '',
      city: initialData?.city ?? '',
      state: initialData?.state ?? '',
      description: initialData?.description ?? '',
      status: initialData?.status ?? 'available',
    },
  });

  useEffect(() => {
    if (!initialData || initializedPhotos) return;
    reset({
      name: initialData.name,
      ageValue: initialData.ageValue ?? 1,
      ageUnit: initialData.ageUnit ?? 'months',
      size: initialData.size,
      temperament: initialData.temperament,
      city: initialData.city ?? '',
      state: initialData.state ?? '',
      description: initialData.description ?? '',
      status: initialData.status ?? 'available',
    });
    const photos = initialData.photos ?? [];
    if (photos.length > 0) {
      const cover = photos.find((p) => p.isCover) ?? photos[0];
      setCoverItem({
        key: cover.id,
        kind: 'existing',
        previewUrl: cover.url,
        isCover: true,
        existingPhoto: cover,
      });

      const extras = photos
        .filter((p) => p.id !== cover.id)
        .map((photo) => ({
          key: photo.id,
          kind: 'existing' as const,
          previewUrl: photo.url,
          isCover: false,
          existingPhoto: photo,
        }));
      setExtraPhotos(extras);
    } else if (initialData.image) {
      setCoverItem({
        key: 'legacy-cover',
        kind: 'existing',
        previewUrl: initialData.image,
        isCover: true,
      });
    }

    setInitializedPhotos(true);
  }, [initialData, initializedPhotos, reset]);

  function handleCoverFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setFileError('A imagem deve ter no máximo 5 MB.');
      return;
    }

    setFileError('');

    if (coverItem?.kind === 'new') {
      revokeTrackedObjectUrl(coverItem.previewUrl);
    } else if (coverItem?.kind === 'existing') {
      if (coverItem.existingPhoto) {
        setRemovedExisting((old) => [...old, coverItem.existingPhoto!]);
      } else if (coverItem.key === 'legacy-cover') {
        setClearedLegacyCover(true);
      }
    }

    setCoverItem({
      key: `new-cover-${crypto.randomUUID()}`,
      kind: 'new',
      previewUrl: createTrackedObjectUrl(file),
      isCover: true,
      file,
    });
  }

  function handleRemoveCover() {
    if (!coverItem) return;

    if (coverItem.kind === 'new') {
      revokeTrackedObjectUrl(coverItem.previewUrl);
    } else if (coverItem.kind === 'existing') {
      if (coverItem.existingPhoto) {
        setRemovedExisting((old) => [...old, coverItem.existingPhoto!]);
      } else if (coverItem.key === 'legacy-cover') {
        setClearedLegacyCover(true);
      }
    }

    if (extraPhotos.length > 0) {
      const [nextCover, ...remainingExtras] = extraPhotos;
      setCoverItem({ ...nextCover, isCover: true });
      setExtraPhotos(remainingExtras);
    } else {
      setCoverItem(null);
    }
  }

  function handleExtraFilesChange(e: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const remainingSlots = MAX_EXTRA_PHOTOS - extraPhotos.length;
    if (remainingSlots <= 0) {
      setGalleryError(`Você pode adicionar no máximo ${MAX_EXTRA_PHOTOS} fotos extras.`);
      return;
    }

    const validFiles: File[] = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (file.size > MAX_FILE_SIZE) {
        setGalleryError('Cada imagem deve ter no máximo 5 MB.');
        continue;
      }
      validFiles.push(file);
    }

    if (selectedFiles.length > remainingSlots) {
      setGalleryError(`Limite de ${MAX_EXTRA_PHOTOS} fotos extras atingido.`);
    } else if (validFiles.length > 0) {
      setGalleryError('');
    }

    if (validFiles.length === 0) return;

    const nextItems: GalleryItem[] = validFiles.map((file) => ({
      key: `new-${crypto.randomUUID()}`,
      kind: 'new',
      previewUrl: createTrackedObjectUrl(file),
      isCover: false,
      file,
    }));

    setExtraPhotos((prev) => [...prev, ...nextItems]);
  }

  function handlePromoteToCover(targetKey: string) {
    const chosen = extraPhotos.find((item) => item.key === targetKey);
    if (!chosen) return;

    const remainingExtras = extraPhotos.filter((item) => item.key !== targetKey);
    const demotedCover = coverItem ? [{ ...coverItem, isCover: false }] : [];

    setCoverItem({ ...chosen, isCover: true });
    setExtraPhotos([...demotedCover, ...remainingExtras]);
  }

  function handleMoveExtra(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= extraPhotos.length) return;

    setExtraPhotos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  }

  function handleRemoveExtra(targetKey: string) {
    setExtraPhotos((prev) => {
      const target = prev.find((item) => item.key === targetKey);
      if (target?.kind === 'new') {
        revokeTrackedObjectUrl(target.previewUrl);
      } else if (target?.kind === 'existing' && target.existingPhoto) {
        setRemovedExisting((old) => [...old, target.existingPhoto!]);
      }
      return prev.filter((item) => item.key !== targetKey);
    });
  }

  async function onSubmit(data: PetFormData) {
    setSubmitError('');
    setSubmitting(true);

    const allItems: GalleryItem[] = [
      ...(coverItem ? [{ ...coverItem, isCover: true }] : []),
      ...extraPhotos.map((item, idx) => ({
        ...item,
        isCover: !coverItem && idx === 0,
      })),
    ];

    try {
      await onSubmitPet(
        {
          name: data.name,
          ageValue: data.ageValue,
          ageUnit: data.ageUnit,
          size: data.size,
          temperament: data.temperament,
          city: data.city,
          state: data.state,
          description: data.description,
          status: data.status,
        },
        {
          items: allItems,
          removedExistingPhotos: removedExisting,
          clearedLegacyCover,
        },
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao salvar dados do pet.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex w-full flex-col gap-5 rounded-lg bg-gray-light p-6 md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-primary md:text-base">
            Foto principal do pet
          </span>
          {coverItem && (
            <button
              type="button"
              onClick={handleRemoveCover}
              className="inline-flex items-center gap-1 text-xs font-medium text-coral transition-colors hover:underline cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Remover foto atual</span>
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => coverInputRef.current?.click()}
          className="flex w-full flex-col items-center gap-4 rounded-lg border border-dashed border-gray-medium bg-white/60 p-5 text-left transition-colors hover:bg-white sm:flex-row cursor-pointer"
        >
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-light text-secondary">
            {coverItem?.previewUrl ? (
              <img
                src={coverItem.previewUrl}
                alt="Pré-visualização principal do pet"
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera size={28} />
            )}
          </div>

          <div className="flex flex-col gap-1 text-center sm:text-left">
            <span className="text-sm font-semibold text-primary">
              {coverItem?.previewUrl ? 'Substituir foto atual' : 'Clique para enviar uma foto'}
            </span>
            <span className="text-xs text-gray-dark">
              Esta será a foto de destaque do card e da página do pet (JPG ou PNG, até 5 MB).
            </span>
          </div>
        </button>
        <input
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleCoverFileChange}
          className="hidden"
        />
        {fileError && <span className="text-xs text-coral">{fileError}</span>}
      </div>

      <div id="fotos" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-primary md:text-base">
            Galeria de fotos ({extraPhotos.length}/{MAX_EXTRA_PHOTOS})
          </span>
          <span className="text-[11px] text-gray-dark">Opcional</span>
        </div>

        <button
          type="button"
          onClick={() => galleryInputRef.current?.click()}
          disabled={extraPhotos.length >= MAX_EXTRA_PHOTOS}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-medium bg-white/60 px-4 py-3 text-xs font-semibold text-primary transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          <Images size={16} className="text-secondary" />
          <span>Adicionar mais fotos à galeria</span>
        </button>

        <input
          ref={galleryInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleExtraFilesChange}
          className="hidden"
        />

        {extraPhotos.length > 0 && (
          <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
            {extraPhotos.map((item, index) => (
              <div
                key={item.key}
                className="flex flex-col overflow-hidden rounded-lg border border-gray-medium/40 bg-white shadow-xs"
              >
                <div className="aspect-square w-full overflow-hidden bg-gray-light">
                  <img
                    src={item.previewUrl}
                    alt={`Foto extra ${index + 1} do pet`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-gray-dark">
                  <button
                    type="button"
                    onClick={() => handlePromoteToCover(item.key)}
                    title="Usar como foto principal"
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-gray-dark transition-colors hover:text-secondary cursor-pointer"
                  >
                    <Star size={13} />
                    <span>Principal</span>
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleMoveExtra(index, -1)}
                      disabled={index === 0}
                      title="Mover para esquerda"
                      className="rounded p-1 hover:bg-gray-light disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveExtra(index, 1)}
                      disabled={index === extraPhotos.length - 1}
                      title="Mover para direita"
                      className="rounded p-1 hover:bg-gray-light disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveExtra(item.key)}
                      title="Remover foto"
                      className="rounded p-1 text-coral hover:bg-coral/10 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {galleryError && <span className="text-xs text-coral">{galleryError}</span>}
      </div>

      <Input
        id="petName"
        label="Nome do animal"
        labelColor="primary"
        placeholder="Ex.: Pipoca"
        className="bg-white"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id="petAge"
          type="number"
          min={0}
          label="Idade"
          labelColor="primary"
          placeholder="Ex.: 2"
          className="bg-white"
          error={errors.ageValue?.message}
          {...register('ageValue', { valueAsNumber: true })}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="petAgeUnit" className="text-sm font-semibold text-primary md:text-base">
            Unidade
          </label>
          <select
            id="petAgeUnit"
            className="h-11 w-full rounded-md bg-white px-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
            {...register('ageUnit')}
          >
            <option value="days">Dias</option>
            <option value="months">Meses</option>
            <option value="years">Anos</option>
          </select>
          {errors.ageUnit && <span className="text-xs text-coral">{errors.ageUnit.message}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="petSize" className="text-sm font-semibold text-primary md:text-base">
            Porte
          </label>
          <select
            id="petSize"
            className="h-11 w-full rounded-md bg-white px-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
            {...register('size')}
          >
            <option value="">Selecione</option>
            {PET_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          {errors.size && <span className="text-xs text-coral">{errors.size.message}</span>}
        </div>
      </div>

      <Input
        id="petTemperament"
        label="Temperamento"
        labelColor="primary"
        placeholder="Ex.: Calmo, carinhoso e sociável com outros animais"
        className="bg-white"
        error={errors.temperament?.message}
        {...register('temperament')}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            id="petCity"
            label="Cidade"
            labelColor="primary"
            placeholder="Ex.: Vitória da Conquista"
            className="bg-white"
            error={errors.city?.message}
            {...register('city')}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="petState" className="text-sm font-semibold text-primary md:text-base">
            Estado
          </label>
          <select
            id="petState"
            className="h-11 w-full rounded-md bg-white px-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
            {...register('state')}
          >
            <option value="">UF</option>
            {BRAZIL_STATES.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          {errors.state && <span className="text-xs text-coral">{errors.state.message}</span>}
        </div>
      </div>

      {initialData && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="petStatus" className="text-sm font-semibold text-primary md:text-base">
            Status do anúncio
          </label>
          <select
            id="petStatus"
            className="h-11 w-full rounded-md bg-white px-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
            {...register('status')}
          >
            <option value="available">Disponível</option>
            <option value="pending">Em processo</option>
            <option value="adopted">Adotado</option>
            <option value="archived">Arquivado</option>
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="petDescription" className="text-sm font-semibold text-primary md:text-base">
          Descrição
        </label>
        <textarea
          id="petDescription"
          rows={4}
          placeholder="Conte sobre a história, vacinas, castração e rotina do animal."
          className="w-full resize-none rounded-md bg-white px-4 py-3 text-sm text-gray-dark shadow-sm outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40"
          {...register('description')}
        />
      </div>

      {submitError && <p className="text-center text-sm text-coral">{submitError}</p>}

      <div className="mt-2 flex flex-col-reverse items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="w-full rounded-md border border-gray-medium bg-white px-6 py-3 text-sm font-semibold text-gray-dark transition-colors hover:bg-gray-light sm:w-auto cursor-pointer"
        >
          Cancelar
        </button>

        <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? 'Salvando...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
