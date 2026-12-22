import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AtSign, BadgeCheck, Globe, Mail, MapPin, Phone, User } from 'lucide-react';
import { Layout } from '../components/Layout';
import { getPublicProfileDetail } from '../services/publicProfileService';
import { petService } from '../services/petService';
import type { AccountType, PublicProfileDetail } from '../types/auth';
import type { Pet } from '../types/pet';

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
    person: 'Pessoa',
    independent_protector: 'Protetor independente',
    organization: 'ONG / Organização',
};

export function PublicProfile() {
    const { id } = useParams<{ id: string }>();
    const [profile, setProfile] = useState<PublicProfileDetail | null>(null);
    const [pets, setPets] = useState<Pet[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        let active = true;
        setLoading(true);
        Promise.all([
            getPublicProfileDetail(id),
            petService.listAvailablePetsByOwner(id).catch(() => [] as Pet[]),
        ])
            .then(([profileData, petsData]) => {
                if (active) {
                    setProfile(profileData);
                    setPets(petsData);
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id]);

    return (
        <Layout showUser>
            <section className="flex w-full max-w-2xl flex-col items-center gap-6 py-6">
                {loading && <p className="text-sm text-gray-medium">Carregando perfil...</p>}

                {!loading && !profile && (
                    <p className="text-sm text-coral">Perfil não encontrado.</p>
                )}

                {!loading && profile && (
                    <div className="flex w-full flex-col gap-5 rounded-lg bg-gray-light p-6 md:p-8">
                        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-gray-medium shadow-sm">
                                {profile.avatarPath ? (
                                    <img
                                        src={profile.avatarPath}
                                        alt={profile.organizationName || profile.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <User size={40} />
                                )}
                            </div>

                            <div className="flex flex-col gap-1">
                                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                    <h1 className="text-xl font-semibold text-primary">
                                        {profile.accountType === 'organization' && profile.organizationName
                                            ? profile.organizationName
                                            : profile.name}
                                    </h1>
                                    {profile.isVerified && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-xs font-medium text-secondary">
                                            <BadgeCheck size={14} />
                                            Verificada
                                        </span>
                                    )}
                                </div>

                                <p className="text-xs font-medium text-gray-dark">
                                    {ACCOUNT_TYPE_LABEL[profile.accountType]}
                                </p>

                                {profile.city && (
                                    <p className="inline-flex items-center justify-center gap-1 text-xs text-gray-medium sm:justify-start">
                                        <MapPin size={14} />
                                        {profile.city}
                                    </p>
                                )}
                            </div>
                        </div>

                        {profile.about && (
                            <div className="flex flex-col gap-1">
                                <h2 className="text-sm font-semibold text-primary">Sobre</h2>
                                <p className="text-sm text-gray-dark whitespace-pre-line">{profile.about}</p>
                            </div>
                        )}

                        {profile.accountType === 'organization' && (
                            <div className="flex flex-col gap-2 rounded-md bg-white p-4 text-sm text-gray-dark">
                                <h2 className="text-sm font-semibold text-primary">Informações da organização</h2>

                                {profile.serviceRegion && (
                                    <p className="flex items-center gap-2">
                                        <MapPin size={16} className="text-primary" />
                                        {profile.serviceRegion}
                                    </p>
                                )}
                                {profile.publicEmail && (
                                    <p className="flex items-center gap-2">
                                        <Mail size={16} className="text-primary" />
                                        {profile.publicEmail}
                                    </p>
                                )}
                                {profile.publicPhone && (
                                    <p className="flex items-center gap-2">
                                        <Phone size={16} className="text-primary" />
                                        {profile.publicPhone}
                                    </p>
                                )}
                                {profile.instagramHandle && (
                                    <p className="flex items-center gap-2">
                                        <AtSign size={16} className="text-primary" />
                                        {profile.instagramHandle}
                                    </p>
                                )}
                                {profile.websiteUrl && (
                                    <p className="flex items-center gap-2">
                                        <Globe size={16} className="text-primary" />
                                        <a
                                            href={profile.websiteUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-primary hover:underline"
                                        >
                                            {profile.websiteUrl}
                                        </a>
                                    </p>
                                )}
                            </div>
                        )}
                        <div className="flex flex-col gap-3 border-t border-gray-medium/30 pt-4">
                            <h2 className="text-sm font-semibold text-primary">
                                Pets disponíveis para adoção ({pets.length})
                            </h2>

                            {pets.length === 0 ? (
                                <p className="text-xs text-gray-medium">
                                    Nenhum pet disponível para adoção no momento.
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {pets.map((pet) => (
                                        <Link
                                            key={pet.id}
                                            to={`/pets/${pet.id}`}
                                            className="flex items-center gap-3 rounded-md bg-white p-3 shadow-sm transition-colors hover:ring-2 hover:ring-primary/30"
                                        >
                                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-secondary/15 text-lg font-bold text-secondary">
                                                {pet.image ? (
                                                    <img
                                                        src={pet.image}
                                                        alt={pet.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <span>{pet.name[0]}</span>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-primary">{pet.name}</p>
                                                <p className="truncate text-xs text-gray-dark">{pet.age} · {pet.size}</p>
                                                <p className="truncate text-[11px] text-gray-medium">{pet.location}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </section>
        </Layout>
    );
}
