import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres.'),
    email: z.string().email('Digite um e-mail válido.'),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    confirmPassword: z.string().min(6, 'Confirme sua senha.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  });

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
});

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