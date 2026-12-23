import { createContext, useContext } from 'react';
import type { CartItem } from '../types/product';

export type CartProduct = Omit<CartItem, 'amount'>;

interface CartContextData {
    cart: CartItem[];
    cartAmount: number;
    total: number;
    addItemCart: (product: CartProduct) => void;
    removeItemCart: (id: number) => void;
    clearCart: () => void;
}

export const CartContext = createContext<CartContextData | null>(null);

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error('useCart deve ser usado dentro de CartProvider');
    }

    return context;
}
