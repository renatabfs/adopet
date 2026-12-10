import { Layout } from '../components/Layout';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { User } from 'lucide-react';

export function Profile() {
  return (
    <Layout showUser>
      <section className="flex w-full max-w-lg flex-col items-center gap-6 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Esse é o perfil que aparece para responsáveis ou ONGs que recebem sua mensagem.
        </h1>

        <form className="flex w-full flex-col items-center gap-4 rounded-lg bg-gray-light p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-dark">Perfil</h2>

          <div className="flex flex-col items-center gap-2">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-gray-medium shadow-sm">
              <User size={40} />
            </div>
            <button type="button" className="text-xs text-coral hover:underline cursor-pointer">
              Clique na foto para editar
            </button>
          </div>

          <Input
            id="profileName"
            label="Nome"
            labelColor="primary"
            placeholder="Joana Magalhães"
            className="bg-white"
          />
          <Input
            id="profilePhone"
            type="tel"
            label="Telefone"
            labelColor="primary"
            placeholder="55 11 xxxxxxxxx"
            className="bg-white"
          />
          <Input
            id="profileCity"
            label="Cidade"
            labelColor="primary"
            placeholder="São Paulo"
            className="bg-white"
          />

          <div className="flex w-full flex-col gap-1.5">
            <label htmlFor="about" className="text-sm font-semibold text-primary md:text-base">
              Sobre
            </label>
            <textarea
              id="about"
              rows={4}
              placeholder="Conte um pouco sobre você..."
              className="w-full resize-none rounded-md bg-white px-4 py-3 text-sm text-gray-dark shadow-sm outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <Button type="submit" className="mt-2">
            Salvar
          </Button>
        </form>
      </section>
    </Layout>
  );
}