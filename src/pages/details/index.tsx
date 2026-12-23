import { BsCartPlus } from 'react-icons/bs';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';

import { ErrorMessage } from '../../components/feedback/ErrorMessage';
import { Loading } from '../../components/feedback/Loading';
import { useCart } from '../../contexts/useCart';
import { useFetch } from '../../hooks/useFetch';
import type { ProductProps } from '../../types/product';
import { formatCurrency } from '../../utils/formatCurrency';
import { NotFound } from '../notFound/NotFound';

export function Details() {
    const { id = '' } = useParams();
    const { addItemCart } = useCart();
    const navigate = useNavigate();
    const { data: product, loading, notFound, retry } = useFetch<ProductProps>(
        `/products/${encodeURIComponent(id)}`
    );

    if(loading){
        return <Loading />
    }

    if(notFound){
        return <NotFound title="Produto não encontrado" />
    }

    if(!product){
        return <ErrorMessage message="Não foi possível carregar o produto." onRetry={retry} />
    }

    function handleAddItem(product: ProductProps) {
        addItemCart(product)
        toast.success("Produto adicionado ao carrinho!")
        navigate("/cart");
    }

    return (
        <section className="w-full max-w-7xl px-4 mx-auto my-6">
            <div className="flex flex-col lg:flex-row">
                <img
                    src={product.cover}
                    alt={product.title}
                    className="flex-1 w-full max-h-72 object-contain"
                />

                <div className="flex-1">
                    <h1 className="font-bold text-2xl mt-4 mb-2">{product.title}</h1>
                    <p className="my-4 whitespace-pre-line">{product.description}</p>
                    <div className="flex items-center gap-3">
                        <strong className="text-zinc-700/90 text-xl">{formatCurrency(product.price)}</strong>
                        {product.stock > 0 ? (
                            <button
                                type="button"
                                aria-label={`Adicionar ${product.title} ao carrinho`}
                                className="bg-zinc-900 p-1 rounded cursor-pointer"
                                onClick={() => handleAddItem(product)}
                            >
                                <BsCartPlus size={28} color="#fff" aria-hidden="true" />
                            </button>
                        ) : (
                            <span className="font-medium text-red-700">Esgotado</span>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}
