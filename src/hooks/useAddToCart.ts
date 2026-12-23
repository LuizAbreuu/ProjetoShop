import toast from 'react-hot-toast';
import { useCart } from '../contexts/useCart';
import type { ProductProps } from '../types/product';
import { MAX_AMOUNT } from '../utils/cart';

// Adiciona o produto e avisa o usuário, inclusive quando o limite já foi atingido.
export function useAddToCart() {
    const { cart, addItemCart } = useCart();

    return (product: ProductProps) => {
        const amount = cart.find(item => item.id === product.id)?.amount ?? 0;

        if (amount >= MAX_AMOUNT) {
            toast.error(`O limite é de ${MAX_AMOUNT} unidades por produto.`);
            return;
        }

        addItemCart(product);
        toast.success('Produto adicionado ao carrinho!');
    };
}
