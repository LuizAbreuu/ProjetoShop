import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { router } from '../../App';
import { CartProvider } from '../../contexts/CartContext';
import { startSession } from '../../services/session';
import { emptyPage, session, setupFakeServer } from '../../test/fakeServer';
import type { Reply } from '../../test/fakeServer';
import type { Order } from '../../types/order';
import { loadCart, saveCart } from '../../utils/cart';
import { redirectTo } from '../../utils/redirect';

vi.mock('../../utils/redirect', () => ({ redirectTo: vi.fn() }));

const { server, callsTo } = setupFakeServer();
const item = { id: 3, title: 'Teclado', description: '', cover: '', price: 199.99, amount: 2 };
const checkoutUrl = 'https://checkout.stripe.com/c/pay/teste';
const order: Order = {
    id: 12,
    status: 'PENDING',
    total: 399.98,
    items: [{ productId: 3, title: 'Teclado', unitPrice: 199.99, quantity: 2, subtotal: 399.98 }],
    createdAt: '2026-12-23T12:00:00Z',
    paidAt: null,
    checkoutUrl,
    checkoutExpiresAt: '2026-12-23T12:35:00Z',
    paymentIssue: null
};
const paid: Order = { ...order, status: 'PAID', paidAt: '2026-12-23T12:05:00Z', checkoutUrl: null };

async function renderApp(path: string) {
    await router.navigate(path);
    render(
        <CartProvider>
            <RouterProvider router={router} />
        </CartProvider>
    );
}

// Responde a criação do pedido na ordem dada e a consulta com o pedido padrão.
function replyToOrders(...replies: Reply[]) {
    server.mockImplementation(route =>
        route === 'post /orders' ? replies.shift()! : { status: 200, data: order }
    );
}

afterEach(() => {
    vi.useRealTimers();
    vi.mocked(redirectTo).mockReset();
});

describe('finalizar a compra', () => {
    it('envia só ids e quantidades, esvazia o carrinho e leva ao pagamento', async () => {
        startSession(session('token'));
        saveCart([item]);
        replyToOrders({ status: 201, data: order });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

        await waitFor(() => expect(redirectTo).toHaveBeenCalledWith(checkoutUrl));
        expect(callsTo('post /orders')[0][2]).toEqual({ items: [{ productId: 3, quantity: 2 }] });
        expect(loadCart()).toEqual([]);
        expect(router.state.location.pathname).toBe('/orders/12');
    });

    it('pede login e volta para o carrinho depois', async () => {
        saveCart([item]);
        server.mockReturnValue({ status: 200, data: session('token') });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Entrar para finalizar' }));
        await userEvent.type(screen.getByLabelText('E-mail'), 'ana@example.com');
        await userEvent.type(screen.getByLabelText('Senha'), 'senha-de-teste');
        await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(await screen.findByRole('button', { name: 'Finalizar compra' })).toBeInTheDocument();
        expect(screen.getByText('Teclado')).toBeInTheDocument();
    });

    it('repete com a mesma chave quando a resposta se perde', async () => {
        startSession(session('token'));
        saveCart([item]);
        replyToOrders({ status: 504 }, { status: 200, data: order });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor');
        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

        await waitFor(() => expect(redirectTo).toHaveBeenCalled());
        const [first, second] = callsTo('post /orders').map(([, , , key]) => key);
        expect(first).toMatch(/^[0-9a-f]{32}$/);
        expect(second).toBe(first);
    });

    it('cria outro pedido quando a chave era de um já cancelado', async () => {
        startSession(session('token'));
        saveCart([item]);
        replyToOrders({ status: 200, data: { ...order, status: 'CANCELED' } }, { status: 201, data: order });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

        await waitFor(() => expect(redirectTo).toHaveBeenCalled());
        const [first, second] = callsTo('post /orders').map(([, , , key]) => key);
        expect(second).not.toBe(first);
    });

    it('mantém o carrinho e diz qual produto está sem estoque', async () => {
        startSession(session('token'));
        saveCart([item]);
        replyToOrders({ status: 409, data: { detail: 'Sem estoque', productId: 3 } });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Não há estoque suficiente de Teclado.');
        expect(loadCart()).toEqual([item]);
        expect(redirectTo).not.toHaveBeenCalled();
    });

    it('não leva ao pagamento sem avisar quando o preço mudou', async () => {
        startSession(session('token'));
        saveCart([{ ...item, price: 150 }]);
        replyToOrders({ status: 201, data: order });
        await renderApp('/cart');

        await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

        expect(await screen.findByText(/O preço mudou/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /^Pagar até/ })).toHaveAttribute('href', checkoutUrl);
        expect(redirectTo).not.toHaveBeenCalled();
    });

    it('não passa de 10 unidades por produto', async () => {
        saveCart([{ ...item, amount: 25 }]);
        await renderApp('/cart');

        expect(screen.getByRole('link', { name: 'Carrinho, 10 itens' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Adicionar uma unidade de Teclado' })).toBeDisabled();
    });
});

describe('página do pedido', () => {
    it('espera a API confirmar o pagamento, mesmo com uma falha no caminho', async () => {
        vi.useFakeTimers();
        startSession(session('token'));
        server
            .mockReturnValueOnce({ status: 200, data: order })
            .mockReturnValueOnce({ status: 503 })
            .mockReturnValue({ status: 200, data: paid });
        await act(() => renderApp('/orders/12?checkout=success'));
        await act(() => vi.advanceTimersByTimeAsync(0));

        expect(screen.getByRole('status')).toHaveTextContent('Confirmando o pagamento...');
        expect(screen.queryByRole('link', { name: /^Pagar/ })).not.toBeInTheDocument();

        await act(() => vi.advanceTimersByTimeAsync(2500));
        expect(screen.getByRole('status')).toHaveTextContent('Confirmando o pagamento...');

        await act(() => vi.advanceTimersByTimeAsync(2500));
        expect(screen.getByRole('status')).toHaveTextContent('Pagamento confirmado');

        await act(() => vi.advanceTimersByTimeAsync(10000));
        expect(callsTo('get /orders/12')).toHaveLength(3);
    });

    it('para de consultar depois de um tempo e deixa tentar de novo', async () => {
        vi.useFakeTimers();
        startSession(session('token'));
        server.mockReturnValue({ status: 200, data: order });
        await act(() => renderApp('/orders/12?checkout=success'));
        for (let i = 0; i < 30; i++) await act(() => vi.advanceTimersByTimeAsync(2500));

        expect(callsTo('get /orders/12')).toHaveLength(20);
        expect(screen.getByRole('button', { name: 'Consultar de novo' })).toBeInTheDocument();
    });

    it('permite retomar o pagamento cancelado', async () => {
        startSession(session('token'));
        server.mockReturnValue({ status: 200, data: order });
        await renderApp('/orders/12?checkout=canceled');

        expect(await screen.findByText(/O pagamento não foi concluído/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /^Pagar até/ })).toHaveAttribute('href', checkoutUrl);
    });

    it('sinaliza pagamento em análise', async () => {
        startSession(session('token'));
        server.mockReturnValue({
            status: 200,
            data: { ...order, status: 'CANCELED', checkoutUrl: null, paymentIssue: 'PAID_AFTER_CANCELLATION' }
        });
        await renderApp('/orders/12');

        expect(await screen.findByText('Em análise')).toBeInTheDocument();
    });

    it('trata pedido de outra pessoa como inexistente', async () => {
        startSession(session('token'));
        server.mockReturnValue({ status: 404 });
        await renderApp('/orders/99');

        expect(await screen.findByRole('heading', { name: 'Pedido não encontrado' })).toBeInTheDocument();
    });
});

describe('meus pedidos', () => {
    it('exige login', async () => {
        await renderApp('/orders');

        expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
        expect(server).not.toHaveBeenCalled();
    });

    it('lista os pedidos e troca de página', async () => {
        startSession(session('token'));
        server.mockImplementation(route => ({
            status: 200,
            data: { ...emptyPage, content: [route.includes('page=0') ? paid : { ...order, id: 1 }], totalPages: 2 }
        }));
        await renderApp('/orders');

        expect(await screen.findByText('Pedido 12')).toBeInTheDocument();
        expect(screen.getByText('Pago')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('link', { name: 'Próxima' }));

        expect(await screen.findByText('Pedido 1')).toBeInTheDocument();
        expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    });
});
