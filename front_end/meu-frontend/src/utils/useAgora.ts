import { useEffect, useState } from 'react';

const UM_MINUTO_MS = 60 * 1000;

export function useAgora(intervaloMs: number = UM_MINUTO_MS): number
{
    const [agora, setAgora] = useState<number>(() => Date.now());

    useEffect(() =>
    {
        setAgora(Date.now());

        const intervalo = setInterval(() => { setAgora(Date.now()); }, intervaloMs);
        return () => clearInterval(intervalo);
    }, [intervaloMs]);

    return agora;
}
