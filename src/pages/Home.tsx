import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';
import petsSvg from '../assets/pets.svg';

export function Home() {
  return (
    <Layout variant="primary" showNav={false}>
      <section className="flex max-w-md flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="flex flex-col items-center gap-6">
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
        </div>
        <img
          src={petsSvg}
          alt="Ilustração de um gato e um cachorro"
          className="mt-4 -mb-12 w-64 select-none md:w-80"
        />
      </section>
    </Layout>
  );
}