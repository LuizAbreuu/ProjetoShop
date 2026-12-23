import { createContext, useContext } from 'react';
import type { CartItem, ProductProps } from '../types/product';

interface CartContextData {
    cart: CartItem[];
    cartAmount: number;
    total: number;
    addItemCart: (product: ProductProps) => void;
    removeItemCart: (id: number) => void;
}

export const CartContext = createContext<CartContextData | null>(null);

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error('useCart deve ser usado dentro de CartProvider');
    }

    return context;
}
