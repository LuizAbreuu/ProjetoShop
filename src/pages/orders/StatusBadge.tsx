import type { Order } from '../../types/order';

const badges = {
    PENDING: { label: 'Aguardando pagamento', color: 'bg-amber-100 text-amber-900' },
    PAID: { label: 'Pago', color: 'bg-green-100 text-green-900' },
    CANCELED: { label: 'Cancelado', color: 'bg-gray-200 text-gray-800' },
    REVIEW: { label: 'Em análise', color: 'bg-red-100 text-red-900' }
};

export function StatusBadge({ order }: { order: Order }) {
    const { label, color } = badges[order.paymentIssue ? 'REVIEW' : order.status];

    return <span className={`rounded px-2 py-1 text-sm font-medium ${color}`}>{label}</span>
}
