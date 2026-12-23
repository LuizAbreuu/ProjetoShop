export interface ProductProps {
    id: number;
    title: string;
    description: string;
    price: number;
    cover: string;
    stock: number;
}

// O estoque muda a todo momento, então não é guardado no carrinho.
export interface CartItem extends Omit<ProductProps, 'stock'> {
    amount: number;
}

export interface Page<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}
