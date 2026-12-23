import type { AuthResponse, User } from '../types/auth';

export const SESSION_STORAGE_KEY = '@luizshop:session';

export interface SessionState {
    status: 'loading' | 'authenticated' | 'anonymous';
    user: User | null;
}

// O access token fica só em memória, fora do alcance de quem ler o localStorage.
// No localStorage há apenas o id do usuário, para saber se vale tentar renovar a sessão.
let accessToken: string | null = null;
let state: SessionState = { status: getSavedUserId() ? 'loading' : 'anonymous', user: null };
const listeners = new Set<() => void>();

function update(next: SessionState) {
    state = next;
    listeners.forEach(listener => listener());
}

export function getSavedUserId() {
    try {
        return localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
        return null;
    }
}

function saveUserId(id: number | null) {
    try {
        if (id === null) localStorage.removeItem(SESSION_STORAGE_KEY);
        else localStorage.setItem(SESSION_STORAGE_KEY, String(id));
    } catch {
        // Sem armazenamento, a sessão vale até a página ser recarregada.
    }
}

export function getAccessToken() {
    return accessToken;
}

export function getSession() {
    return state;
}

export function subscribeToSession(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function hasSession() {
    return accessToken !== null || getSavedUserId() !== null;
}

export function startSession({ accessToken: token, user }: AuthResponse) {
    accessToken = token;
    saveUserId(user.id);
    update({ status: 'authenticated', user });
}

export function endSession() {
    accessToken = null;
    saveUserId(null);
    update({ status: 'anonymous', user: null });
}

// A API não respondeu: a sessão pode continuar válida, então mantém o id para tentar depois.
export function suspendSession() {
    accessToken = null;
    update({ status: 'anonymous', user: null });
}
