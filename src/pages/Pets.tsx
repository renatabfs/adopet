import { Layout } from '../components/Layout';
import { PetCard } from '../components/PetCard';
import { PETS_DATA } from '../data/pets';

export function Pets() {
  return (
    <Layout showUser>
      <section className="flex w-full max-w-6xl flex-col items-center gap-8 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Olá! Veja os amigos disponíveis para adoção!
        </h1>

        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PETS_DATA.map((pet) => (
            <PetCard key={pet.id} pet={pet} />
          ))}
        </div>
      </section>
    </Layout>
  );
}