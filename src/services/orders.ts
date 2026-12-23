import { isAxiosError } from 'axios';
import type { Order } from '../types/order';
import type { CartItem } from '../types/product';
import { api } from './api';

const MAX_RETRIES = 3;

// Guarda a chave da tentativa atual. Se a resposta se perder, repetir com a mesma
// chave devolve o pedido já criado, em vez de criar outro.
let attempt: { items: string; key: string } | null = null;

function newKey() {
    // crypto.randomUUID só existe em páginas HTTPS ou em localhost.
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
        byte.toString(16).padStart(2, '0')
    ).join('');
}

function getRetryDelay(error: unknown) {
    if (!isAxiosError(error) || error.response?.status !== 409) return 0;
    return Number(error.response.headers['retry-after'] ?? 0) * 1000;
}

export async function placeOrder(cart: CartItem[]) {
    // Só ids e quantidades: nome, preço e total são definidos pela API.
    const items = cart.map(item => ({ productId: item.id, quantity: item.amount }));
    const signature = JSON.stringify(items);

    for (let tries = 0; ; tries++) {
        const current = attempt?.items === signature ? attempt : { items: signature, key: newKey() };
        attempt = current;

        try {
            const { data: order } = await api.post<Order>('/orders', { items }, {
                headers: { 'Idempotency-Key': current.key }
            });
            attempt = null;

            // A chave era de uma tentativa antiga, já cancelada: cria um pedido novo.
            if (order.status === 'CANCELED' && tries < MAX_RETRIES) continue;
            return order;
        } catch (error) {
            const delay = getRetryDelay(error);
            if (!delay || tries >= MAX_RETRIES) throw error;
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}
