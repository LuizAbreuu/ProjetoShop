import { BsCartPlus } from 'react-icons/bs'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'

import { ErrorMessage } from '../../components/feedback/ErrorMessage'
import { Loading } from '../../components/feedback/Loading'
import { useCart } from '../../contexts/useCart'
import { useFetch } from '../../hooks/useFetch'
import type { Page, ProductProps } from '../../types/product'
import { formatCurrency } from '../../utils/formatCurrency'

export function Home(){
    const { addItemCart } = useCart()
    const { data, loading, retry } = useFetch<Page<ProductProps>>('/products?size=100')
    const products = data?.content

    if(loading){
        return <Loading />
    }

    if(!products){
        return <ErrorMessage message="Não foi possível carregar os produtos." onRetry={retry} />
    }

    function handleAddCartItem(product: ProductProps){
        addItemCart(product)
        toast.success("Produto adicionado ao carrinho!")
    }

    return (
        <div className="w-full max-w-7xl px-4 mx-auto mb-10">
            <h1 className="text-2xl font-bold mb-4 mt-10 text-center">Produtos em alta!</h1>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-5">
                {products.map((product) => (
                    <section key={product.id} className="w-full">
                        <Link to={`/product/${product.id}`}>
                            <img
                                className="w-full rounded-lg max-h-70 mb-2"
                                src={product.cover}
                                alt=""
                            />
                            <h2 className="font-medium mt-1 mb-2">{product.title}</h2>
                        </Link>

                        <div className="flex gap-3 items-center">
                            <strong className="text-zinc-700/90">{formatCurrency(product.price)}</strong>
                            {product.stock > 0 ? (
                                <button
                                    type="button"
                                    aria-label={`Adicionar ${product.title} ao carrinho`}
                                    className="bg-zinc-900 p-1 rounded cursor-pointer"
                                    onClick={() => handleAddCartItem(product)}
                                >
                                    <BsCartPlus size={28} color="#fff" aria-hidden="true" />
                                </button>
                            ) : (
                                <span className="font-medium text-red-700">Esgotado</span>
                            )}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    )
}
