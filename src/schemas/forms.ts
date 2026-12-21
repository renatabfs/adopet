import { z } from 'zod';

export const accountTypeSchema = z.enum([
  'person',
  'independent_protector',
  'organization',
]);

export function normalizeCnpj(value: string): string {
  return value.trim().toUpperCase().replace(/[./\-\s]/g, '');
}

export function isValidCnpj(value: string): boolean {
  const cnpj = normalizeCnpj(value);
  if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(.)\1{13}$/.test(cnpj)) return false;

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const calcDv = (slice: string, weights: number[]) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += (slice.charCodeAt(i) - 48) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const dv1 = calcDv(cnpj.slice(0, 12), w1);
  if (dv1 !== Number(cnpj[12])) return false;

  const dv2 = calcDv(cnpj.slice(0, 12) + dv1, w2);
  return dv2 === Number(cnpj[13]);
}

const optionalCnpjSchema = z
  .string()
  .optional()
  .refine((val) => !val || val.trim() === '' || isValidCnpj(val), {
    message: 'Informe um CNPJ válido (numérico ou alfanumérico).',
  });

export const organizationFieldsSchema = {
  organizationName: z.string().optional(),
  legalName: z.string().optional(),
  documentCnpj: optionalCnpjSchema,
  websiteUrl: z.string().optional(),
  instagramHandle: z.string().optional(),
  publicEmail: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().email().safeParse(val).success, {
      message: 'Digite um e-mail público válido.',
    }),
  publicPhone: z.string().optional(),
  serviceRegion: z.string().optional(),
};

export const registerSchema = z
  .object({
    name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres.'),
    email: z.string().email('Digite um e-mail válido.'),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    confirmPassword: z.string().min(6, 'Confirme sua senha.'),
    accountType: accountTypeSchema,
    ...organizationFieldsSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })

  .refine(
    (data) =>
      data.accountType !== 'organization' ||
      (data.organizationName?.trim().length ?? 0) > 0,
    {
      message: 'Informe o nome público da organização.',
      path: ['organizationName'],
    },
  );

export const loginSchema = z.object({
  email: z.string().email('Digite um e-mail válido.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
});

export const contactSchema = z.object({
  name: z.string().min(3, 'Insira seu nome completo.'),
  phone: z.string().min(10, 'Insira um telefone válido com DDD.'),
  petName: z.string().min(2, 'Informe o nome do animal.'),
  message: z.string().min(10, 'Escreva uma mensagem com pelo menos 10 caracteres.'),
});

export const profileSchema = z.object({
  name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres.'),
  phone: z.string().optional(),
  city: z.string().optional(),
  about: z.string().optional(),
  accountType: accountTypeSchema,
  ...organizationFieldsSchema,
})
  .refine(
    (data) =>
      data.accountType !== 'organization' ||
      (data.organizationName?.trim().length ?? 0) > 0,
    {
      message: 'Informe o nome público da organização.',
      path: ['organizationName'],
    },
  );

export const petSchema = z.object({
  name: z.string().min(2, 'Informe o nome do animal.'),
  ageValue: z
    .number({ error: 'Informe a idade.' })
    .int('Use um número inteiro.')
    .min(0, 'A idade não pode ser negativa.'),
  ageUnit: z.enum(['days', 'months', 'years'], {
    error: 'Selecione a unidade.',
  }),
  size: z.string().min(1, 'Selecione o porte do animal.'),
  temperament: z.string().min(3, 'Descreva o temperamento do animal.'),
  city: z.string().min(2, 'Informe a cidade.'),
  state: z.string().length(2, 'Selecione a UF.'),
  description: z.string().optional(),
  status: z.enum(['available', 'pending', 'adopted', 'archived']).optional(),
});

export type RegisterFormData = z.infer<typeof registerSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;
export type ContactFormData = z.infer<typeof contactSchema>;
export type ProfileFormData = z.infer<typeof profileSchema>;
export type PetFormData = z.infer<typeof petSchema>;