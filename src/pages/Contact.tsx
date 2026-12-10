
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { contactSchema, type ContactFormData } from '../schemas/forms';
import { useAuth } from '../hooks/useAuth';

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function Contact() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      petName: searchParams.get('pet') ?? '',
      message: '',
    },
  });

  function onSubmit() {
    setSent(true);
    reset({ name: user?.name ?? '', phone: user?.phone ?? '', petName: '', message: '' });
  }
  return (
    <Layout showUser>
      <section className="flex w-full max-w-lg flex-col items-center gap-6 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Envie uma mensagem para a pessoa ou instituição que está cuidando do animal:
        </h1>

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col items-center gap-4 rounded-lg bg-gray-light p-6 md:p-8">
          <Input
            id="name"
            label="Nome"
            labelColor="primary"
            placeholder="Insira seu nome completo"
            className="bg-white"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            id="phone"
            type="tel"
            label="Telefone"
            labelColor="primary"
            placeholder="Insira seu telefone e/ou whatsapp"
            className="bg-white"
            error={errors.phone?.message}
            {...register('phone', {
              onChange: (e) => {
                setValue('phone', formatPhone(e.target.value));
              },
            })}
          />
          <Input
            id="petName"
            label="Nome do animal"
            labelColor="primary"
            placeholder="Por qual animal você se interessou?"
            className="bg-white"
            error={errors.petName?.message}
            {...register('petName')}
          />

          <div className="flex w-full flex-col gap-1.5">
            <label htmlFor="message" className="text-sm font-semibold text-primary md:text-base">
              Mensagem
            </label>
            <textarea
              id="message"
              rows={5}
              placeholder="Escreva sua mensagem."
              className="w-full resize-none rounded-md bg-white px-4 py-3 text-sm text-gray-dark shadow-sm outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40"
              {...register('message')}
            />
            {errors.message && <span className="text-xs text-coral">{errors.message.message}</span>}
          </div>

          {sent && (
            <p className="text-sm font-medium text-secondary">
              Mensagem enviada com sucesso para o responsável!
            </p>
          )}

          <Button type="submit" className="mt-2">
            Enviar
          </Button>
        </form>
      </section>
    </Layout>
  );
}