import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

export function Register() {
  return (
    <Layout>
      <section className="flex w-full max-w-md flex-col items-center gap-6 py-4 text-center">
        <Logo variant="primary" className="text-4xl" />

        <p className="text-sm text-primary md:text-base">
          Ainda não tem cadastro?
          <br />
          Então, antes de buscar seu melhor amigo, precisamos de alguns dados:
        </p>

        <form className="flex w-full flex-col items-center gap-4 text-left">
          <Input id="name" label="Nome" placeholder="Digite seu nome completo" />
          <Input id="email" type="email" label="Email" placeholder="Digite seu melhor email" />
          <Input id="password" type="password" label="Senha" placeholder="Crie uma senha" />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirma sua senha"
            placeholder="Repita a senha criada"
          />

          <Button type="submit" className="mt-4">
            Cadastrar!
          </Button>
        </form>
      </section>
    </Layout>
  );
}