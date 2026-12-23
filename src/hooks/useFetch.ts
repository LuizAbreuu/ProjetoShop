import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { api } from '../services/api';

interface FetchResult<T> {
    key: string;
    data?: T;
    error?: unknown;
}

export function useFetch<T>(url: string) {
    const [result, setResult] = useState<FetchResult<T>>();
    const [attempt, setAttempt] = useState(0);
    const key = `${url}#${attempt}`;

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const response = await api.get<T>(url, { signal: controller.signal });
                if (!controller.signal.aborted) setResult({ key, data: response.data });
            } catch (error) {
                if (!controller.signal.aborted) setResult({ key, error });
            }
        }

        load();

        return () => controller.abort();
    }, [url, key]);

    // Um resultado de outra URL ou tentativa é ignorado: a tela volta a carregar.
    const current = result?.key === key ? result : undefined;

    return {
        data: current?.data,
        loading: !current,
        failed: current?.error !== undefined,
        notFound: isAxiosError(current?.error) && current.error.response?.status === 404,
        retry: () => setAttempt(value => value + 1)
    };
}
