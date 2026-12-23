import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CartItem, ProductProps } from '../types/product';
import { getAmount, getTotal, loadCart, saveCart } from '../utils/cart';
import { CartContext } from './useCart';

interface CartProviderProps {
    children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
    const [cart, setCart] = useState<CartItem[]>(loadCart);

    useEffect(() => {
        saveCart(cart);
    }, [cart]);

    function addItemCart(product: ProductProps) {
        setCart(items => {
            if (items.some(item => item.id === product.id)) {
                return items.map(item =>
                    item.id === product.id ? { ...item, amount: item.amount + 1 } : item
                );
            }

            return [...items, { ...product, amount: 1 }];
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
                removeItemCart
            }}
        >
            {children}
        </CartContext.Provider>
    );
}
