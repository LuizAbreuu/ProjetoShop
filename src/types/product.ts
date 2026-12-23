export interface ProductProps {
    id: number;
    title: string;
    description: string;
    price: number;
    cover: string;
}

export interface CartItem extends ProductProps {
    amount: number;
}
