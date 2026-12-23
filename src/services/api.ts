import axios, { AxiosError, isAxiosError } from 'axios';
import type { AuthResponse } from '../types/auth';
import { isServerStarting, isWaitingPage, requestFinished, requestStarted, waitForServer } from './server';
import { endSession, getAccessToken, hasSession, startSession, suspendSession } from './session';

declare module 'axios' {
    interface AxiosRequestConfig {
        retried?: boolean;
        // Já esperou o servidor iniciar, então não espera de novo.
        awaited?: boolean;
    }
}

const REFRESH_RETRY_DELAY = 500;

export const api = axios.create({ baseURL: '/api' });

function isAuthRoute(url = '') {
    return url.startsWith('/auth/');
}

api.interceptors.request.use(config => {
    requestStarted();
    const token = getAccessToken();

    if (token && !isAuthRoute(config.url)) {
        config.headers.set('Authorization', `Bearer ${token}`);
    } else {
        config.headers.delete('Authorization');
    }

    return config;
});

api.interceptors.response.use(
    response => {
        requestFinished();
        if (isWaitingPage(response)) {
            throw new AxiosError('A API não respondeu', undefined, response.config, response.request, response);
        }
        return response;
    },
    (error: unknown) => {
        requestFinished();
        throw error;
    }
);

// Se o servidor ainda está iniciando, espera e repete o que é seguro repetir. O refresh entra porque,
// sem isso, o usuário apareceria desconectado; se chegou à API, ela mesma recusa a repetição.
api.interceptors.response.use(undefined, async (error: unknown) => {
    const config = isAxiosError(error) && isServerStarting(error) ? error.config : undefined;

    if (!config || config.awaited || (config.method !== 'get' && config.url !== '/auth/refresh')) {
        throw error;
    }

    await waitForServer(() => api.get('/products?size=1', { awaited: true }));
    return api({ ...config, awaited: true });
});

// Com o access token vencido, renova a sessão e repete a requisição uma única vez.
api.interceptors.response.use(undefined, async (error: unknown) => {
    const config = isAxiosError(error) && error.response?.status === 401 ? error.config : undefined;

    if (!config || config.retried || isAuthRoute(config.url) || !hasSession()) {
        throw error;
    }

    // Se outra requisição já trocou o token, basta repetir com o novo.
    const token = getAccessToken();
    if (!token || config.headers.get('Authorization') === `Bearer ${token}`) {
        await refreshSession();
    }

    return api({ ...config, retried: true });
});

let refreshing: Promise<void> | null = null;

// O refresh token só pode ser usado uma vez, então as chamadas simultâneas compartilham a renovação.
export function refreshSession() {
    refreshing ??= requestRefresh().finally(() => {
        refreshing = null;
    });

    return refreshing;
}

export function waitForRefresh() {
    return refreshing ?? Promise.resolve();
}

async function requestRefresh(canRetry = true): Promise<void> {
    try {
        const { data } = await api.post<AuthResponse>('/auth/refresh');
        startSession(data);
    } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        // Outra aba acabou de renovar: o cookie novo já vale para esta também.
        if (status === 409 && canRetry) {
            await new Promise(resolve => setTimeout(resolve, REFRESH_RETRY_DELAY));
            return requestRefresh(false);
        }

        if (status === 401) endSession();
        else suspendSession();
    }
}
