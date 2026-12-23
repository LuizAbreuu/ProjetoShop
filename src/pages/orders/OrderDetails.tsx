import { useEffect } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';

import { ErrorMessage } from '../../components/feedback/ErrorMessage';
import { Loading } from '../../components/feedback/Loading';
import { useFetch } from '../../hooks/useFetch';
import type { Order } from '../../types/order';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateTime, formatTime } from '../../utils/formatDate';
import { NotFound } from '../notFound/NotFound';
import { StatusBadge } from './StatusBadge';

const CHECK_INTERVAL = 2500;
const MAX_CHECKS = 20;

export function OrderDetails() {
    const { id = '' } = useParams();
    const [params] = useSearchParams();
    const { state } = useLocation();
    const { data: order, loading, notFound, checks, retry, refresh } = useFetch<Order>(
        `/orders/${encodeURIComponent(id)}`
    );

    // Voltar do pagamento não prova nada: só a API, avisada pelo Stripe, confirma.
    const pending = order?.status === 'PENDING' && !order.paymentIssue;
    const confirming = pending && params.get('checkout') === 'success';
    const checking = confirming && checks < MAX_CHECKS;

    // A próxima consulta só é marcada quando a anterior responde.
    useEffect(() => {
        if (!checking) return;

        const timer = setTimeout(refresh, CHECK_INTERVAL);
        return () => clearTimeout(timer);
    }, [checking, checks, refresh]);

    if (loading) {
        return <Loading />
    }

    if (notFound) {
        return <NotFound title="Pedido não encontrado" />
    }

    if (!order) {
        return <ErrorMessage message="Não foi possível carregar o pedido." onRetry={retry} />
    }

    function getMessage(order: Order) {
        if (order.paymentIssue) {
            return 'Recebemos um pagamento que não corresponde a este pedido. Ele está em análise.';
        }
        if (order.status === 'PAID') return 'Pagamento confirmado. Obrigado pela compra!';
        if (order.status === 'CANCELED') return 'Este pedido foi cancelado e não pode mais ser pago.';
        if (checking) return 'Confirmando o pagamento...';
        if (confirming) return 'A confirmação do pagamento está demorando. Consulte de novo em alguns minutos.';
        if (!order.checkoutUrl) return 'O prazo para pagar este pedido terminou.';
        if (state?.priceChanged) return 'O preço mudou desde que você montou o carrinho. Confira o total antes de pagar.';
        if (params.get('checkout') === 'canceled') return 'O pagamento não foi concluído. Você ainda pode pagar.';
        return 'Conclua o pagamento para confirmar a compra.';
    }

    return (
        <div className="w-full max-w-3xl mx-auto px-4 mb-10">
            <div className="flex flex-wrap items-center justify-between gap-2 my-4">
                <h1 className="font-medium text-2xl">Pedido {order.id}</h1>
                <StatusBadge order={order} />
            </div>

            <p role="status" className="rounded bg-slate-100 px-3 py-2">{getMessage(order)}</p>

            <ul className="my-4">
                {order.items.map(item => (
                    <li key={item.productId} className="flex justify-between gap-4 py-3 border-b border-gray-300">
                        <span>
                            <Link to={`/product/${item.productId}`} className="font-medium">{item.title}</Link>
                            <span className="block text-zinc-600">
                                {item.quantity} x {formatCurrency(item.unitPrice)}
                            </span>
                        </span>
                        <strong className="shrink-0">{formatCurrency(item.subtotal)}</strong>
                    </li>
                ))}
            </ul>

            <p className="font-bold text-lg text-right">Total: {formatCurrency(order.total)}</p>
            <p className="text-zinc-600 text-right">
                {order.paidAt
                    ? `Pago em ${formatDateTime(order.paidAt)}`
                    : `Feito em ${formatDateTime(order.createdAt)}`}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
                <Link to="/orders" className="underline">Meus pedidos</Link>

                {confirming && !checking && (
                    <button type="button" onClick={refresh} className="bg-slate-950 text-white font-medium rounded py-3 px-6 cursor-pointer">
                        Consultar de novo
                    </button>
                )}

                {pending && !confirming && order.checkoutUrl && (
                    <a href={order.checkoutUrl} className="bg-slate-950 text-white font-medium rounded py-3 px-6">
                        Pagar até {formatTime(order.checkoutExpiresAt)}
                    </a>
                )}
            </div>
        </div>
    )
}
