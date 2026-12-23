import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '../App';
import { CartProvider } from '../contexts/CartContext';
import { api, refreshSession } from './api';
import { logout } from './auth';
import { SESSION_STORAGE_KEY, endSession, getAccessToken, getSession, startSession } from './session';

interface Reply {
    status: number;
    data?: unknown;
    headers?: Record<string, string>;
}

const user = { id: 7, name: 'Ana', email: 'ana@example.com' };
const session = (accessToken: string) => ({ accessToken, tokenType: 'Bearer', expiresIn: 900, user });
const emptyPage = { content: [], page: 0, size: 100, totalElements: 0, totalPages: 0 };

// Substitui só a rede: os interceptors do Axios rodam de verdade.
const server = vi.fn<(route: string, token: string | null, body: unknown) => Reply | Promise<Reply>>();
const originalAdapter = api.defaults.adapter;

async function adapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
    const authorization = config.headers.get('Authorization') as string | null | undefined;
    const token = authorization?.replace('Bearer ', '') ?? null;
    const body = config.data ? JSON.parse(config.data) : undefined;
    const reply = await server(`${config.method} ${config.url}`, token, body);
    const response = { statusText: '', headers: {}, data: undefined, ...reply, config };

    if (reply.status >= 400) {
        throw new AxiosError('Erro', undefined, config, undefined, response);
    }
    return response;
}

function callsTo(route: string) {
    return server.mock.calls.filter(([called]) => called === route);
}

beforeEach(() => {
    server.mockReset();
    api.defaults.adapter = adapter;
});

afterEach(() => {
    api.defaults.adapter = originalAdapter;
    act(() => endSession());
});

describe('renovação da sessão', () => {
    it('renova uma única vez para requisições simultâneas e repete todas', async () => {
        startSession(session('vencido'));
        server.mockImplementation((route, token) => {
            if (route === 'post /auth/refresh') return { status: 200, data: session('novo') };
            return token === 'novo' ? { status: 200, data: user } : { status: 401 };
        });

        const responses = await Promise.all([api.get('/me'), api.get('/me'), api.get('/me')]);

        expect(responses.map(response => response.data)).toEqual([user, user, user]);
        expect(callsTo('post /auth/refresh')).toHaveLength(1);
    });

    it('encerra a sessão recusada, mas ainda carrega o catálogo público', async () => {
        startSession(session('vencido'));
        server.mockImplementation((route, token) => {
            if (route === 'post /auth/refresh') return { status: 401 };
            return token ? { status: 401 } : { status: 200, data: emptyPage };
        });

        const response = await api.get('/products');

        expect(response.data).toEqual(emptyPage);
        expect(getSession().status).toBe('anonymous');
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('não entra em repetição quando o token novo também é recusado', async () => {
        startSession(session('vencido'));
        server.mockImplementation(route =>
            route === 'post /auth/refresh' ? { status: 200, data: session('novo') } : { status: 401 }
        );

        await expect(api.get('/me')).rejects.toMatchObject({ response: { status: 401 } });
        expect(callsTo('get /me')).toHaveLength(2);
        expect(callsTo('post /auth/refresh')).toHaveLength(1);
    });

    it('tenta de novo quando outra aba está renovando', async () => {
        server.mockReturnValueOnce({ status: 409 }).mockReturnValueOnce({ status: 200, data: session('novo') });

        await refreshSession();

        expect(getAccessToken()).toBe('novo');
        expect(callsTo('post /auth/refresh')).toHaveLength(2);
    });

    it('não esquece a sessão quando o servidor está fora do ar', async () => {
        startSession(session('vencido'));
        server.mockReturnValue({ status: 503 });

        await refreshSession();

        expect(getSession().status).toBe('anonymous');
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBe('7');
    });

    it('sair durante uma renovação não reabre a sessão', async () => {
        startSession(session('atual'));
        let finishRefresh: (reply: Reply) => void = () => {};
        server.mockImplementation(route =>
            route === 'post /auth/refresh'
                ? new Promise<Reply>(resolve => { finishRefresh = resolve; })
                : { status: 204 }
        );

        const refreshed = refreshSession();
        const left = logout();
        await vi.waitFor(() => expect(callsTo('post /auth/refresh')).toHaveLength(1));
        finishRefresh({ status: 200, data: session('novo') });
        await Promise.all([refreshed, left]);

        expect(getSession().status).toBe('anonymous');
        expect(getAccessToken()).toBeNull();
    });
});

describe('telas de acesso', () => {
    async function renderApp(path: string) {
        await router.navigate(path);
        render(
            <CartProvider>
                <RouterProvider router={router} />
            </CartProvider>
        );
    }

    it('entra, mostra o nome e sai', async () => {
        server.mockImplementation(route => {
            if (route === 'post /auth/login') return { status: 200, data: session('token') };
            if (route === 'post /auth/logout') return { status: 204 };
            return { status: 200, data: emptyPage };
        });
        const actor = userEvent.setup();
        await renderApp('/login');

        await actor.type(screen.getByLabelText('E-mail'), 'ana@example.com');
        await actor.type(screen.getByLabelText('Senha'), 'senha-de-teste');
        await actor.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(await screen.findByText('Olá, Ana')).toBeInTheDocument();
        await waitFor(() => expect(router.state.location.pathname).toBe('/'));
        expect(callsTo('post /auth/login')[0][2]).toEqual({ email: 'ana@example.com', password: 'senha-de-teste' });
        expect(JSON.stringify(localStorage)).not.toContain('token');

        await actor.click(screen.getByRole('button', { name: 'Sair' }));

        expect(await screen.findByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    });

    it.each([
        [{ status: 401, data: { detail: 'E-mail ou senha inválidos.' } }, 'E-mail ou senha inválidos.'],
        [{ status: 429, headers: { 'retry-after': '840' } }, 'Muitas tentativas. Tente novamente em 14 min.'],
        [{ status: 503 }, 'Não foi possível falar com o servidor. Tente novamente em instantes.']
    ])('explica por que o login falhou: %o', async (reply, message) => {
        server.mockReturnValue(reply);
        const actor = userEvent.setup();
        await renderApp('/login');

        await actor.type(screen.getByLabelText('E-mail'), 'ana@example.com');
        await actor.type(screen.getByLabelText('Senha'), 'errada');
        await actor.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
    });

    it('mostra o erro da API junto do campo no cadastro', async () => {
        server.mockReturnValue({
            status: 400,
            data: { detail: 'Inválido', errors: [{ name: 'email', message: 'deve ser um e-mail válido' }] }
        });
        const actor = userEvent.setup();
        await renderApp('/register');

        await actor.type(screen.getByLabelText('Nome'), 'Ana');
        await actor.type(screen.getByLabelText('E-mail'), 'ana@local');
        await actor.type(screen.getByLabelText('Senha'), 'senha-de-teste');
        await actor.click(screen.getByRole('button', { name: 'Criar conta' }));

        await screen.findByRole('alert');
        expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail deve ser um e-mail válido');
        expect(screen.getByLabelText('E-mail')).toBeInvalid();
    });
});
