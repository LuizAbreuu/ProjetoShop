import axios, { isAxiosError } from 'axios';
import type { AuthResponse } from '../types/auth';
import { endSession, getAccessToken, hasSession, startSession, suspendSession } from './session';

declare module 'axios' {
    interface AxiosRequestConfig {
        retried?: boolean;
    }
}

const REFRESH_RETRY_DELAY = 500;

export const api = axios.create({ baseURL: '/api' });

function isAuthRoute(url = '') {
    return url.startsWith('/auth/');
}

api.interceptors.request.use(config => {
    const token = getAccessToken();

    if (token && !isAuthRoute(config.url)) {
        config.headers.set('Authorization', `Bearer ${token}`);
    } else {
        config.headers.delete('Authorization');
    }

    return config;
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
