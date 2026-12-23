import type { AuthResponse, Credentials, NewAccount } from '../types/auth';
import { api, refreshSession, waitForRefresh } from './api';
import {
    SESSION_STORAGE_KEY,
    endSession,
    getSavedUserId,
    getSession,
    startSession
} from './session';

export async function login(credentials: Credentials) {
    const { data } = await api.post<AuthResponse>('/auth/login', credentials);
    startSession(data);
}

export async function register(account: NewAccount) {
    const { data } = await api.post<AuthResponse>('/auth/register', account);
    startSession(data);
}

export async function logout() {
    // Uma renovação em andamento poderia reabrir a sessão depois da saída.
    await waitForRefresh();
    await api.post('/auth/logout');
    endSession();
}

// Recupera a sessão ao abrir o site e acompanha login e logout feitos em outras abas.
export function restoreSession() {
    if (getSavedUserId()) void refreshSession();

    window.addEventListener('storage', event => {
        if (event.key !== SESSION_STORAGE_KEY && event.key !== null) return;

        const savedId = getSavedUserId();
        if (!savedId) endSession();
        else if (savedId !== String(getSession().user?.id)) void refreshSession();
    });
}
