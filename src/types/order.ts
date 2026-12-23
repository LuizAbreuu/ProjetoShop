export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELED';

export interface OrderItem {
    productId: number;
    title: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
}

export interface Order {
    id: number;
    status: OrderStatus;
    total: number;
    items: OrderItem[];
    createdAt: string;
    paidAt: string | null;
    // Presente só enquanto o pedido pode ser pago.
    checkoutUrl: string | null;
    checkoutExpiresAt: string;
    // Preenchido quando o pagamento recebido precisa de análise manual.
    paymentIssue: string | null;
}
