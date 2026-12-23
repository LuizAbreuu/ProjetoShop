import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CartItem } from '../types/product';
import { MAX_AMOUNT, getAmount, getTotal, loadCart, saveCart } from '../utils/cart';
import { CartContext } from './useCart';
import type { CartProduct } from './useCart';

interface CartProviderProps {
    children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
    const [cart, setCart] = useState<CartItem[]>(loadCart);

    useEffect(() => {
        saveCart(cart);
    }, [cart]);

    function addItemCart({ id, title, description, price, cover }: CartProduct) {
        setCart(items => {
            if (items.some(item => item.id === id)) {
                return items.map(item =>
                    item.id === id ? { ...item, amount: Math.min(item.amount + 1, MAX_AMOUNT) } : item
                );
            }

            return [...items, { id, title, description, price, cover, amount: 1 }];
        });
    }

    function removeItemCart(id: number) {
        setCart(items =>
            items
                .map(item => (item.id === id ? { ...item, amount: item.amount - 1 } : item))
                .filter(item => item.amount > 0)
        );
    }

    return (
        <CartContext.Provider
            value={{
                cart,
                cartAmount: getAmount(cart),
                total: getTotal(cart),
                addItemCart,
                removeItemCart,
                clearCart: () => setCart([])
            }}
        >
            {children}
        </CartContext.Provider>
    );
}
