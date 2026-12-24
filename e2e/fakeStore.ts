import type { Page, Route } from '@playwright/test';
import type { Order } from '../src/types/order';
import type { ProductProps } from '../src/types/product';

const CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/teste';
const TOKEN = 'token-de-teste';
const COVER = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'/>";

export const keyboard: ProductProps = {
    id: 3,
    title: 'Teclado Mecânico Gamer',
    description: 'Teclado com iluminação RGB.',
    price: 199.99,
    cover: COVER,
    stock: 5
};

// Simula a API e a página do Stripe na rede do navegador, com o estado que uma compra precisa.
export async function openFakeStore(page: Page) {
    let user: { id: number; name: string; email: string } | null = null;
    let order: Order | null = null;
    const orderRequests: unknown[] = [];

    async function handleApi(route: Route) {
        const request = route.request();
        const path = new URL(request.url()).pathname.replace('/api', '');
        const reply = (status: number, json: unknown) => route.fulfill({ status, json });
        const session = () => ({ accessToken: TOKEN, tokenType: 'Bearer', expiresIn: 900, user });

        switch (`${request.method()} ${path}`) {
            case 'GET /products':
                return reply(200, { content: [keyboard], page: 0, size: 100, totalElements: 1, totalPages: 1 });
            case `GET /products/${keyboard.id}`:
                return reply(200, keyboard);
            case 'POST /auth/register': {
                const { name, email } = request.postDataJSON();
                user = { id: 7, name, email };
                return reply(201, session());
            }
            case 'POST /auth/refresh':
                return user ? reply(200, session()) : reply(401, { title: 'Sessão inválida', status: 401 });
        }

        if (request.headers().authorization !== `Bearer ${TOKEN}`) {
            return reply(401, { title: 'Não autenticado', status: 401 });
        }

        if (request.method() === 'POST' && path === '/orders') {
            const body = request.postDataJSON();
            orderRequests.push(body);
            const { quantity } = body.items[0];
            const total = keyboard.price * quantity;
            order = {
                id: 41,
                status: 'PENDING',
                total,
                items: [{
                    productId: keyboard.id,
                    title: keyboard.title,
                    unitPrice: keyboard.price,
                    quantity,
                    subtotal: total
                }],
                createdAt: new Date().toISOString(),
                paidAt: null,
                checkoutUrl: CHECKOUT_URL,
                checkoutExpiresAt: new Date(Date.now() + 35 * 60_000).toISOString(),
                paymentIssue: null
            };
            return reply(201, order);
        }

        if (order && request.method() === 'GET' && path === `/orders/${order.id}`) {
            return reply(200, order);
        }

        return reply(404, { title: 'Não encontrado', status: 404 });
    }

    await page.route(url => url.pathname.startsWith('/api/'), handleApi);
    await page.route(CHECKOUT_URL, route => {
        const orderUrl = `${new URL(route.request().headers().referer ?? 'http://localhost:4173').origin}/orders/${order?.id}`;
        return route.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: `<h1>Pagamento de teste</h1>
                <a href="${orderUrl}?checkout=success">Pagar</a>
                <a href="${orderUrl}?checkout=canceled">Voltar</a>`
        });
    });

    return {
        orderRequests,
        // Equivale ao aviso do Stripe para a API, que chega por fora do navegador.
        confirmPayment() {
            if (!order) throw new Error('Nenhum pedido foi criado');
            order = { ...order, status: 'PAID', paidAt: new Date().toISOString(), checkoutUrl: null };
        }
    };
}
