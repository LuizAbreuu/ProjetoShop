import { describe, expect, it } from 'vitest';
import type { CartItem } from '../types/product';
import { CART_STORAGE_KEY, getAmount, getSubtotal, getTotal, loadCart, saveCart } from './cart';
import { formatCurrency } from './formatCurrency';

const item: CartItem = { id: 1, title: 'Teclado', description: '', cover: '', price: 199.99, amount: 3 };

describe('formatCurrency', () => {
    it('formata em reais', () => {
        expect(formatCurrency(3790.9).replace(/\s/g, ' ')).toBe('R$ 3.790,90');
    });
});

describe('cálculos do carrinho', () => {
    it('soma sem erro de ponto flutuante', () => {
        expect(getSubtotal(item)).toBe(599.97);
        expect(getTotal([{ ...item, price: 0.1, amount: 1 }, { ...item, id: 2, price: 0.2, amount: 1 }])).toBe(0.3);
    });

    it('conta unidades, não produtos distintos', () => {
        expect(getAmount([item, { ...item, id: 2, amount: 2 }])).toBe(5);
    });
});

describe('carrinho salvo', () => {
    it('recupera o que foi salvo', () => {
        saveCart([item]);
        expect(loadCart()).toEqual([item]);
    });

    it.each(['{quebrado', 'null', '{"id":1}'])('ignora conteúdo inválido: %s', (stored) => {
        localStorage.setItem(CART_STORAGE_KEY, stored);
        expect(loadCart()).toEqual([]);
    });

    it('descarta só os itens inválidos', () => {
        const invalid = [{ ...item, amount: 0 }, { ...item, amount: 1.5 }, { ...item, price: '10' }, null];
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([item, ...invalid]));
        expect(loadCart()).toEqual([item]);
    });
});
