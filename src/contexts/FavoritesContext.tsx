import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
  } from 'react';
  import { useAuth } from '../hooks/useAuth';
  import { favoriteService } from '../services/favoriteService';
  
  interface FavoritesContextValue {
    favoriteIds: Set<string>;
    loadingIds: boolean;
    isFavorite: (petId: string) => boolean;
    isToggling: (petId: string) => boolean;
    toggleFavorite: (petId: string) => Promise<boolean>;
    removeFavoriteLocal: (petId: string) => void;
    syncFavoriteIds: (ids: string[]) => void;
  }
  
  const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);
  
  export function FavoritesProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
    const [loadingIds, setLoadingIds] = useState(false);
    const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  
    useEffect(() => {
      if (!user) {
        setFavoriteIds(new Set());
        setPendingIds(new Set());
        setLoadingIds(false);
        return;
      }
  
      let mounted = true;
      setLoadingIds(true);
  
      favoriteService
        .listFavoriteIds(user.id)
        .then((ids) => {
          if (mounted) {
            setFavoriteIds(new Set(ids));
          }
        })
        .catch(() => {
          if (mounted) {
            setFavoriteIds(new Set());
          }
        })
        .finally(() => {
          if (mounted) {
            setLoadingIds(false);
          }
        });
  
      return () => {
        mounted = false;
      };
    }, [user]);
  
    const isFavorite = useCallback(
      (petId: string) => favoriteIds.has(petId),
      [favoriteIds],
    );
  
    const isToggling = useCallback(
      (petId: string) => pendingIds.has(petId),
      [pendingIds],
    );
  
    const removeFavoriteLocal = useCallback((petId: string) => {
      setFavoriteIds((prev) => {
        if (!prev.has(petId)) return prev;
        const next = new Set(prev);
        next.delete(petId);
        return next;
      });
    }, []);
  
    const syncFavoriteIds = useCallback((ids: string[]) => {
      setFavoriteIds(new Set(ids));
    }, []);
  
    const toggleFavorite = useCallback(
      async (petId: string): Promise<boolean> => {
        if (!user) return false;
        if (pendingIds.has(petId)) return favoriteIds.has(petId);
  
        const currentlyFavorite = favoriteIds.has(petId);
  
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.add(petId);
          return next;
        });
  
        try {
          if (currentlyFavorite) {
            await favoriteService.removeFavorite(user.id, petId);
            setFavoriteIds((prev) => {
              const next = new Set(prev);
              next.delete(petId);
              return next;
            });
            return false;
          } else {
            await favoriteService.addFavorite(user.id, petId);
            setFavoriteIds((prev) => {
              const next = new Set(prev);
              next.add(petId);
              return next;
            });
            return true;
          }
        } finally {
          setPendingIds((prev) => {
            const next = new Set(prev);
            next.delete(petId);
            return next;
          });
        }
      },
      [user, pendingIds, favoriteIds],
    );
  
    const value = useMemo(
      () => ({
        favoriteIds,
        loadingIds,
        isFavorite,
        isToggling,
        toggleFavorite,
        removeFavoriteLocal,
        syncFavoriteIds,
      }),
      [
        favoriteIds,
        loadingIds,
        isFavorite,
        isToggling,
        toggleFavorite,
        removeFavoriteLocal,
        syncFavoriteIds,
      ],
    );
  
    return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
  }
  
  export function useFavorites() {
    const context = useContext(FavoritesContext);
    if (!context) {
      throw new Error('useFavorites deve ser utilizado dentro de FavoritesProvider.');
    }
    return context;
  }
  