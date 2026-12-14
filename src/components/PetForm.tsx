import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { petSchema, type PetFormData } from '../schemas/forms';
import type { Pet, SavePetPayload } from '../types/pet';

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

interface PetFormProps {
  initialData?: Pet;
  submitLabel: string;
  onSubmitPet: (data: SavePetPayload, imageFile: File | null) => Promise<void>;
  onCancel: () => void;
}

export function PetForm({ initialData, submitLabel, onSubmitPet, onCancel }: PetFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(initialData?.image);
  const [fileError, setFileError] = useState('');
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
    if (!initialData) return;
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
    if (!imageFile) {
      setImagePreview(initialData.image);
    }
  }, [initialData, reset, imageFile]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFileError('A imagem deve ter no máximo 5 MB.');
      return;
    }

    setFileError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function onSubmit(data: PetFormData) {
    setSubmitError('');
    setSubmitting(true);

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
        imageFile,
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
        <span className="text-sm font-semibold text-primary md:text-base">Foto do pet</span>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full flex-col items-center gap-4 rounded-lg border border-dashed border-gray-medium bg-white/60 p-5 text-left transition-colors hover:bg-white sm:flex-row cursor-pointer"
        >
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-light text-secondary">
            {imagePreview ? (
              <img src={imagePreview} alt="Pré-visualização do pet" className="h-full w-full object-cover" />
            ) : (
              <Camera size={28} />
            )}
          </div>

          <div className="flex flex-col gap-1 text-center sm:text-left">
            <span className="text-sm font-semibold text-primary">
              {imagePreview ? 'Substituir foto atual' : 'Clique para enviar uma foto'}
            </span>
            <span className="text-xs text-gray-dark">
              Escolha uma imagem nítida do animal (JPG ou PNG, até 5 MB).
            </span>
          </div>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        {fileError && <span className="text-xs text-coral">{fileError}</span>}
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
