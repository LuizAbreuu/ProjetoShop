import { act, render, screen } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '../App';
import { CartProvider } from '../contexts/CartContext';
import { emptyPage, session, setupFakeServer } from '../test/fakeServer';
import type { Reply } from '../test/fakeServer';
import { api, refreshSession } from './api';
import { SESSION_STORAGE_KEY, getSession } from './session';

const { server, callsTo } = setupFakeServer();
const html = { 'content-type': 'text/html; charset=utf-8' };
const starting: Reply = { status: 503, data: '<html></html>', headers: html };
const products: Reply = {
    status: 200,
    data: {
        ...emptyPage,
        content: [{ id: 3, title: 'Teclado', description: '', cover: 'x.jpg', price: 199.99, stock: 5 }]
    }
};
const notice = /Iniciando o servidor de demonstração/;

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function renderHome() {
    await act(async () => {
        await router.navigate('/');
        render(
            <CartProvider>
                <RouterProvider router={router} />
            </CartProvider>
        );
    });
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('servidor iniciando', () => {
    it('avisa, espera a API e carrega os produtos sozinho', async () => {
        // A página de espera pode vir com erro ou com 200.
        server
            .mockReturnValueOnce(starting)
            .mockReturnValueOnce({ ...starting, status: 200 })
            .mockReturnValueOnce({ status: 502, headers: {} })
            .mockReturnValue(products);
        await renderHome();

        expect(screen.getByText(notice)).toBeInTheDocument();
        await wait(6000);
        expect(screen.getByText(notice)).toBeInTheDocument();
        await wait(3000);

        expect(screen.getByRole('heading', { name: 'Teclado' })).toBeInTheDocument();
        expect(screen.queryByText(notice)).not.toBeInTheDocument();
    });

    it('avisa também quando a resposta só demora', async () => {
        let answer!: (reply: Reply) => void;
        server.mockReturnValue(new Promise<Reply>(resolve => { answer = resolve; }));
        await renderHome();

        await wait(3900);
        expect(screen.queryByText(notice)).not.toBeInTheDocument();
        await wait(200);
        expect(screen.getByText(notice)).toBeInTheDocument();

        await act(async () => answer(products));
        await wait(0);
        expect(screen.queryByText(notice)).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Teclado' })).toBeInTheDocument();
    });

    it('desiste depois do limite e mostra o erro', async () => {
        server.mockReturnValue(starting);
        await renderHome();
        await wait(5 * 60 * 1000);

        expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
        expect(screen.queryByText(notice)).not.toBeInTheDocument();
    });

    it('não desconecta o usuário e compartilha a espera entre as requisições', async () => {
        localStorage.setItem(SESSION_STORAGE_KEY, '7');
        let ready = false;
        server.mockImplementation(route => {
            if (!ready) return starting;
            return route === 'post /auth/refresh' ? { status: 200, data: session('novo') } : products;
        });

        const requests = Promise.all([refreshSession(), api.get('/products?size=100')]);
        await wait(3000);
        ready = true;
        await wait(3000);
        await requests;

        expect(getSession().status).toBe('authenticated');
        expect(callsTo('get /products?size=1')).toHaveLength(2);
    });

    it('não repete sozinho um envio que pode ter sido processado', async () => {
        server.mockReturnValue(starting);

        await expect(api.post('/auth/login', {})).rejects.toThrow();
        expect(server).toHaveBeenCalledTimes(1);
    });

    it('mostra na hora os erros da própria API', async () => {
        server.mockReturnValue({ status: 503, headers: { 'content-type': 'application/problem+json' } });

        await expect(api.get('/products/1')).rejects.toThrow();
        expect(server).toHaveBeenCalledTimes(1);
    });
});
