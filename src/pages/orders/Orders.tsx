import { Link, useSearchParams } from 'react-router-dom';

import { ErrorMessage } from '../../components/feedback/ErrorMessage';
import { Loading } from '../../components/feedback/Loading';
import { useFetch } from '../../hooks/useFetch';
import type { Order } from '../../types/order';
import type { Page } from '../../types/product';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateTime } from '../../utils/formatDate';
import { StatusBadge } from './StatusBadge';

export function Orders() {
    const [params] = useSearchParams();
    // Na URL a contagem começa em 1; na API, em 0.
    const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
    const { data, loading, retry } = useFetch<Page<Order>>(`/orders?page=${page - 1}&size=10`);

    if (loading) {
        return <Loading />
    }

    if (!data) {
        return <ErrorMessage message="Não foi possível carregar os pedidos." onRetry={retry} />
    }

    return (
        <div className="w-full max-w-3xl mx-auto px-4 mb-10">
            <h1 className="font-medium text-2xl text-center my-4">Meus pedidos</h1>

            {data.content.length === 0 && (
                <div className="flex flex-col items-center">
                    <p className="font-medium">Nenhum pedido por aqui.</p>
                    <Link to="/" className="bg-slate-600 my-3 py-2 px-4 text-white font-medium rounded">
                        Acessar produtos
                    </Link>
                </div>
            )}

            <ul className="flex flex-col gap-4">
                {data.content.map(order => (
                    <li key={order.id}>
                        <Link
                            to={`/orders/${order.id}`}
                            className="flex flex-col gap-2 border border-gray-300 rounded p-4 hover:border-slate-600"
                        >
                            <span className="flex flex-wrap items-center justify-between gap-2">
                                <strong>Pedido {order.id}</strong>
                                <StatusBadge order={order} />
                            </span>
                            <span className="text-zinc-600">{order.items.map(item => item.title).join(', ')}</span>
                            <span className="flex flex-wrap justify-between gap-2">
                                <span>{formatDateTime(order.createdAt)}</span>
                                <strong>{formatCurrency(order.total)}</strong>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>

            {data.totalPages > 1 && (
                <nav aria-label="Páginas de pedidos" className="flex items-center justify-center gap-4 mt-6">
                    {page > 1 && <Link to={`?page=${page - 1}`} className="underline">Anterior</Link>}
                    <span>Página {page} de {data.totalPages}</span>
                    {page < data.totalPages && <Link to={`?page=${page + 1}`} className="underline">Próxima</Link>}
                </nav>
            )}
        </div>
    )
}
