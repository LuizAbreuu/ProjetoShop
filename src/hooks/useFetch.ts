import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { api } from '../services/api';

interface FetchResult<T> {
    key: string;
    // Quantas respostas já chegaram para esta chave, contando as atualizações.
    checks: number;
    data?: T;
    error?: unknown;
}

// Um id em formato inválido (400) também não leva a lugar nenhum.
function isNotFound(error: unknown) {
    return isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 400);
}

export function useFetch<T>(url: string) {
    const [result, setResult] = useState<FetchResult<T>>();
    const [attempt, setAttempt] = useState(0);
    const [version, setVersion] = useState(0);
    const key = `${url}#${attempt}`;

    useEffect(() => {
        const controller = new AbortController();

        function finish(outcome: { data?: T; error?: unknown }) {
            if (controller.signal.aborted) return;

            setResult(previous => {
                const same = previous?.key === key ? previous : undefined;
                const checks = (same?.checks ?? 0) + 1;

                // Se só a atualização falhou, mantém na tela o que já foi carregado.
                return same?.data !== undefined && outcome.error !== undefined
                    ? { ...same, checks }
                    : { key, checks, ...outcome };
            });
        }

        async function load() {
            try {
                const response = await api.get<T>(url, { signal: controller.signal });
                finish({ data: response.data });
            } catch (error) {
                finish({ error });
            }
        }

        load();

        return () => controller.abort();
    }, [url, key, version]);

    // Um resultado de outra URL ou tentativa é ignorado: a tela volta a carregar.
    const current = result?.key === key ? result : undefined;

    return {
        data: current?.data,
        loading: !current,
        notFound: isNotFound(current?.error),
        checks: current?.checks ?? 0,
        retry: useCallback(() => setAttempt(value => value + 1), []),
        // Busca de novo sem voltar para a tela de carregamento.
        refresh: useCallback(() => setVersion(value => value + 1), [])
    };
}
