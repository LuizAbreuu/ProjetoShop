import type { CartItem } from '../types/product';

export const CART_STORAGE_KEY = '@luizshop:cart';

// Limite da API por produto em cada pedido.
export const MAX_AMOUNT = 10;

// Soma em centavos para evitar erros de ponto flutuante (ex.: 0.1 + 0.2).
function toCents(price: number) {
    return Math.round(price * 100);
}

export function getSubtotal(item: CartItem) {
    return (toCents(item.price) * item.amount) / 100;
}

export function getTotal(items: CartItem[]) {
    return items.reduce((acc, item) => acc + toCents(item.price) * item.amount, 0) / 100;
}

export function getAmount(items: CartItem[]) {
    return items.reduce((acc, item) => acc + item.amount, 0);
}

function isCartItem(value: unknown): value is CartItem {
    if (typeof value !== 'object' || value === null) return false;

    const item = value as Record<string, unknown>;

    return (
        typeof item.id === 'number' &&
        typeof item.title === 'string' &&
        typeof item.description === 'string' &&
        typeof item.cover === 'string' &&
        typeof item.price === 'number' && item.price >= 0 &&
        Number.isInteger(item.amount) && (item.amount as number) > 0
    );
}

// O localStorage pode estar bloqueado, corrompido ou em um formato antigo.
export function loadCart(): CartItem[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
        if (!Array.isArray(stored)) return [];

        return stored
            .filter(isCartItem)
            .map(item => ({ ...item, amount: Math.min(item.amount, MAX_AMOUNT) }));
    } catch {
        return [];
    }
}

export function saveCart(items: CartItem[]) {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
        // Sem armazenamento disponível, o carrinho continua funcionando em memória.
    }
}
