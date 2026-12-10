import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';

export function Home() {
  return (
    <Layout variant="primary">
      <section className="flex max-w-md flex-1 flex-col items-center justify-center gap-6 text-center">
        <Logo variant="cream" className="text-4xl md:text-5xl" />

        <h1 className="text-2xl font-medium md:text-3xl">Boas-vindas!</h1>

        <p className="text-sm leading-relaxed md:text-base">
          Adotar pode mudar uma vida. Que tal buscar seu novo melhor amigo hoje? Vem com a gente!
        </p>

        <div className="mt-2 flex w-full flex-col items-center gap-4">
          <Link
            to="/login"
            className="w-full max-w-[220px] rounded-md bg-coral py-3 text-center font-semibold text-white shadow-sm transition-colors hover:bg-coral-hover"
          >
            Já tenho conta
          </Link>
          <Link
            to="/cadastro"
            className="w-full max-w-[220px] rounded-md bg-coral py-3 text-center font-semibold text-white shadow-sm transition-colors hover:bg-coral-hover"
          >
            Quero me cadastrar
          </Link>
        </div>
      </section>
    </Layout>
  );
}