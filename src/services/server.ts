import { isAxiosError } from 'axios';
import type { AxiosResponse } from 'axios';

// No plano gratuito, a API dorme sem visitas e leva um ou mais minutos para voltar.
const SLOW_AFTER = 4000;
const CHECK_INTERVAL = 3000;
const MAX_WAIT = 4 * 60 * 1000;

let pending = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let slow = false;
let waking: Promise<void> | null = null;
let visible = false;
const listeners = new Set<() => void>();

function update() {
    const next = slow || waking !== null;
    if (next === visible) return;

    visible = next;
    listeners.forEach(listener => listener());
}

// Indica se vale avisar o usuário de que o servidor está demorando.
export function isServerSlow() {
    return visible;
}

export function subscribeToServer(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function requestStarted() {
    pending++;
    timer ??= setTimeout(() => {
        slow = true;
        update();
    }, SLOW_AFTER);
}

export function requestFinished() {
    pending = Math.max(0, pending - 1);
    if (pending > 0) return;

    clearTimeout(timer);
    timer = undefined;
    slow = false;
    update();
}

function hasType(response: AxiosResponse, type: string) {
    return String(response.headers['content-type'] ?? '').includes(type);
}

// A API só responde JSON. Uma página vem do servidor de hospedagem, enquanto ela inicia.
export function isWaitingPage(response: AxiosResponse) {
    return hasType(response, 'text/html');
}

export function isServerStarting(error: unknown) {
    if (!isAxiosError(error) || !error.response) return false;

    const { response } = error;
    return (response.status < 400 && isWaitingPage(response))
        || ([502, 503, 504].includes(response.status) && !hasType(response, 'json'));
}

// Espera a API responder. As chamadas simultâneas compartilham a mesma espera.
export function waitForServer(check: () => Promise<unknown>) {
    waking ??= poll(check).finally(() => {
        waking = null;
        update();
    });
    update();

    return waking;
}

async function poll(check: () => Promise<unknown>) {
    const deadline = Date.now() + MAX_WAIT;

    while (Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
        try {
            await check();
            return;
        } catch (error) {
            if (!isServerStarting(error)) return;
        }
    }
}
