import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

export function Login() {
  return (
    <Layout>
      <section className="flex w-full max-w-md flex-col items-center gap-6 py-8 text-center">
        <Logo variant="primary" className="text-4xl" />

        <p className="text-sm text-primary md:text-base">Já tem conta? Faça seu login:</p>

        <form className="flex w-full flex-col items-center gap-4 text-left">
          <Input id="email" type="email" label="Email" placeholder="Digite seu melhor email" />
          <Input id="password" type="password" label="Senha" placeholder="Insira sua senha" />

          <Button type="submit" className="mt-4">
            Entrar
          </Button>
        </form>
      </section>
    </Layout>
  );
}