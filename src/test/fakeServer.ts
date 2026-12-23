import { act } from '@testing-library/react';
import { AxiosError } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, vi } from 'vitest';
import { api } from '../services/api';
import { endSession } from '../services/session';

export interface Reply {
    status: number;
    data?: unknown;
    headers?: Record<string, string>;
}

export const user = { id: 7, name: 'Ana', email: 'ana@example.com' };
export const session = (accessToken: string) => ({ accessToken, tokenType: 'Bearer', expiresIn: 900, user });
export const emptyPage = { content: [], page: 0, size: 100, totalElements: 0, totalPages: 0 };

// Substitui só a rede: os interceptors do Axios rodam de verdade.
export function setupFakeServer() {
    const server = vi.fn<
        (route: string, token: string | null, body: unknown, key: string | null) => Reply | Promise<Reply>
    >();
    const originalAdapter = api.defaults.adapter;

    async function adapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
        const header = (name: string) => (config.headers.get(name) as string | null | undefined) ?? null;
        const token = header('Authorization')?.replace('Bearer ', '') ?? null;
        const body = config.data ? JSON.parse(config.data) : undefined;
        const reply = await server(`${config.method} ${config.url}`, token, body, header('Idempotency-Key'));
        const response = { statusText: '', headers: { 'content-type': 'application/json' }, data: undefined, ...reply, config };

        if (reply.status >= 400) {
            throw new AxiosError('Erro', undefined, config, undefined, response);
        }
        return response;
    }

    beforeEach(() => {
        server.mockReset();
        api.defaults.adapter = adapter;
    });

    afterEach(() => {
        api.defaults.adapter = originalAdapter;
        act(() => endSession());
    });

    return {
        server,
        callsTo: (route: string) => server.mock.calls.filter(([called]) => called === route)
    };
}
