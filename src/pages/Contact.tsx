
import { Layout } from '../components/Layout';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

export function Contact() {
  return (
    <Layout showUser>
      <section className="flex w-full max-w-lg flex-col items-center gap-6 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Envie uma mensagem para a pessoa ou instituição que está cuidando do animal:
        </h1>

        <form className="flex w-full flex-col items-center gap-4 rounded-lg bg-gray-light p-6 md:p-8">
          <Input
            id="name"
            label="Nome"
            labelColor="primary"
            placeholder="Insira seu nome completo"
            className="bg-white"
          />
          <Input
            id="phone"
            type="tel"
            label="Telefone"
            labelColor="primary"
            placeholder="Insira seu telefone e/ou whatsapp"
            className="bg-white"
          />
          <Input
            id="petName"
            label="Nome do animal"
            labelColor="primary"
            placeholder="Por qual animal você se interessou?"
            className="bg-white"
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
            />
          </div>

          <Button type="submit" className="mt-2">
            Enviar
          </Button>
        </form>
      </section>
    </Layout>
  );
}