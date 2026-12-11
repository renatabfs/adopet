import type { Pet } from '../types/pet';
import dungaImg from '../assets/pets/dunga.png';
import feliciaImg from '../assets/pets/felicia.png';
import siriusImg from '../assets/pets/sirius.png';
import fionaImg from '../assets/pets/fiona.png';
import sidImg from '../assets/pets/sid.png';
import yodaImg from '../assets/pets/yoda.png';
import luaImg from '../assets/pets/lua.png';
import amoraImg from '../assets/pets/amora.png';
import zeldaImg from '../assets/pets/zelda.png';

export const PETS_DATA: Pet[] = [
  {
    id: '1',
    name: 'Dunga',
    age: '2 anos',
    size: 'Porte pequeno',
    temperament: 'Calmo e educado',
    location: 'Rio de Janeiro (RJ)',
    image: dungaImg,
  },
  {
    id: '2',
    name: 'Felícia',
    age: '3 meses',
    size: 'Porte pequeno',
    temperament: 'Ativa e carinhosa',
    location: 'Nova Iguaçu (RJ)',
    image: feliciaImg,
  },
  {
    id: '3',
    name: 'Sirius',
    age: '6 meses',
    size: 'Porte grande',
    temperament: 'Ativo e educado',
    location: 'Duque de Caxias (RJ)',
    image: siriusImg,
  },
  {
    id: '4',
    name: 'Fiona',
    age: '3 anos',
    size: 'Porte pequeno',
    temperament: 'Calma e carinhosa',
    location: 'São Gonçalo (RJ)',
    image: fionaImg,
  },
  {
    id: '5',
    name: 'Sid',
    age: '8 meses',
    size: 'Porte médio/grande',
    temperament: 'Brincalhão e amável',
    location: 'Rio de Janeiro (RJ)',
    image: sidImg,
  },
  {
    id: '6',
    name: 'Yoda',
    age: '1 ano',
    size: 'Porte médio',
    temperament: 'Ativo e carinhoso',
    location: 'Nova Iguaçu (RJ)',
    image: yodaImg,
  },
  {
    id: '7',
    name: 'Lua',
    age: '6 meses',
    size: 'Porte médio',
    temperament: 'Ativa e carinhosa',
    location: 'Duque de Caxias (RJ)',
    image: luaImg,
  },
  {
    id: '8',
    name: 'Amora',
    age: '45 dias',
    size: 'Porte grande',
    temperament: 'Calma e carinhosa',
    location: 'São Gonçalo (RJ)',
    image: amoraImg,
  },
  {
    id: '9',
    name: 'Zelda',
    age: '5 meses',
    size: 'Porte médio',
    temperament: 'Ativa e amável',
    location: 'Rio de Janeiro (RJ)',
    image: zeldaImg,
  },
];
