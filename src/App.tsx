import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { ChatProvider } from './contexts/ChatContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PublicRoute } from './routes/PublicRoute';
import { Home } from './pages/Home';
import { Register } from './pages/Register';
import { Login } from './pages/Login';
import { Pets } from './pages/Pets';
import { PetDetails } from './pages/PetDetails';
import { Favorites } from './pages/Favorites';
import { MyPets } from './pages/MyPets';
import { NewPet } from './pages/NewPet';
import { EditPet } from './pages/EditPet';
import { Contact } from './pages/Contact';
import { Profile } from './pages/Profile';
import { PublicProfile } from './pages/PublicProfile';
import { Inbox } from './pages/Inbox';
import { ConversationPage } from './pages/Conversation';

export function App() {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <ChatProvider>
          <HashRouter>
            <Routes>
              <Route path="/perfil/:id" element={<PublicProfile />} />
              <Route element={<PublicRoute />}>
                <Route path="/" element={<Home />} />
                <Route path="/cadastro" element={<Register />} />
                <Route path="/login" element={<Login />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route path="/pets" element={<Pets />} />
                <Route path="/favoritos" element={<Favorites />} />
                <Route path="/meus-pets" element={<MyPets />} />
                <Route path="/pets/novo" element={<NewPet />} />
                <Route path="/pets/:id" element={<PetDetails />} />
                <Route path="/pets/editar/:id" element={<EditPet />} />
                <Route path="/contato" element={<Contact />} />
                <Route path="/perfil" element={<Profile />} />
                <Route path="/mensagens" element={<Inbox />} />
                <Route path="/mensagens/:id" element={<ConversationPage />} />
              </Route>
            </Routes>
          </HashRouter>
        </ChatProvider>
      </FavoritesProvider>
    </AuthProvider>
  );
}

export default App;
