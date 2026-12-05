import React, { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type DominioDado = 'colaboradores' | 'equipes' | 'relatorio';

type Contadores = Record<DominioDado, number>;

interface DataRefreshContextData
{
    versoes: Contadores;
    invalidar: (...dominios: DominioDado[]) => void;
}

const CONTADORES_INICIAIS: Contadores = {
    colaboradores: 0,
    equipes: 0,
    relatorio: 0,
};

const DataRefreshContext = createContext<DataRefreshContextData | null>(null);

export const DataRefreshProvider: React.FC<{ children: ReactNode }> = ({ children }) =>
{
    const [versoes, setVersoes] = useState<Contadores>(CONTADORES_INICIAIS);

    const invalidar = useCallback((...dominios: DominioDado[]) =>
    {
        if (dominios.length === 0) return;
        setVersoes((prev) =>
        {
            const proximo = { ...prev };
            for (const d of dominios) proximo[d] = prev[d] + 1;
            return proximo;
        });
    }, []);

    const value = useMemo(() => ({ versoes, invalidar }), [versoes, invalidar]);

    return <DataRefreshContext.Provider value={value}>{children}</DataRefreshContext.Provider>;
};

export function useDataRefresh(): DataRefreshContextData
{
    const context = useContext(DataRefreshContext);
    if (!context)
    {
        throw new Error('useDataRefresh deve ser usado dentro de DataRefreshProvider');
    }
    return context;
}

export function useVersaoDado(dominio: DominioDado): number
{
    return useDataRefresh().versoes[dominio];
}
