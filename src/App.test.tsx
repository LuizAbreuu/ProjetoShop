import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse } from 'axios';
import type { MockInstance } from 'vitest';
import { RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from './App';
import { CartProvider } from './contexts/CartContext';
import { api } from './services/api';

const product = { id: 1, title: 'Teclado', description: 'Mecânico', price: 199.99, cover: '/teclado.jpg', stock: 5 };
const page = { content: [product], page: 0, size: 100, totalElements: 1, totalPages: 1 };

function notFoundError() {
    const config = { headers: new AxiosHeaders() };
    const response: AxiosResponse = { status: 404, statusText: 'Not Found', data: {}, headers: {}, config };
    return new AxiosError('Not Found', undefined, config, undefined, response);
}

async function renderApp(path: string) {
    await router.navigate(path);
    return render(
        <CartProvider>
            <RouterProvider router={router} />
        </CartProvider>
    );
}

describe('LuizShop', () => {
    let get: MockInstance<typeof api.get>;

    beforeEach(() => {
        get = vi.spyOn(api, 'get');
    });

    it('adiciona, soma e remove unidades do carrinho', async () => {
        get.mockResolvedValue({ data: page });
        const user = userEvent.setup();
        await renderApp('/');

        const add = await screen.findByRole('button', { name: 'Adicionar Teclado ao carrinho' });
        await user.click(add);
        await user.click(add);
        await user.click(screen.getByRole('link', { name: 'Carrinho, 2 itens' }));

        expect(await screen.findByText('Teclado')).toBeInTheDocument();
        expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: R$ 399,98');

        const remove = screen.getByRole('button', { name: 'Remover uma unidade de Teclado' });
        await user.click(remove);
        expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: R$ 199,99');

        await user.click(remove);
        expect(screen.getByText(/carrinho está vazio/)).toBeInTheDocument();
    });

    it('mantém o carrinho depois de recarregar a página', async () => {
        get.mockResolvedValue({ data: page });
        const user = userEvent.setup();
        const { unmount } = await renderApp('/');
        await user.click(await screen.findByRole('button', { name: 'Adicionar Teclado ao carrinho' }));
        unmount();

        await renderApp('/cart');

        expect(screen.getByRole('link', { name: 'Carrinho, 1 item' })).toBeInTheDocument();
        expect(screen.getByText('Teclado')).toBeInTheDocument();
    });

    it('permite tentar de novo quando a API falha', async () => {
        get.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: page });
        const user = userEvent.setup();
        await renderApp('/');

        expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os produtos.');
        await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

        expect(await screen.findByText('Teclado')).toBeInTheDocument();
    });

    it('não deixa comprar produto esgotado', async () => {
        get.mockResolvedValue({ data: { ...page, content: [{ ...product, stock: 0 }] } });
        await renderApp('/');

        expect(await screen.findByText('Esgotado')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Adicionar Teclado ao carrinho' })).not.toBeInTheDocument();
    });

    it('avisa quando o produto não existe', async () => {
        get.mockRejectedValue(notFoundError());
        await renderApp('/product/999');

        expect(await screen.findByRole('heading', { name: 'Produto não encontrado' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
    });

    it('mostra a página 404 em rotas desconhecidas', async () => {
        await renderApp('/nao-existe');

        expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    });
});
