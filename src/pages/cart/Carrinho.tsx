import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { useCart } from "../../contexts/useCart"
import { useSession } from "../../hooks/useSession"
import { placeOrder } from "../../services/orders"
import { MAX_AMOUNT, getSubtotal } from "../../utils/cart"
import { formatCurrency } from "../../utils/formatCurrency"
import { getOrderError } from "../../utils/problem"
import { redirectTo } from "../../utils/redirect"

const amountButton = "bg-slate-500 w-8 h-8 rounded text-white font-medium flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"

export function Carrinho(){
    const { cart, total, addItemCart, removeItemCart, clearCart } = useCart()
    const { status } = useSession()
    const navigate = useNavigate()
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string>()

    async function handleCheckout(){
        if(status !== 'authenticated'){
            navigate("/login", { state: { from: "/cart" } })
            return
        }

        setError(undefined)
        setSubmitting(true)
        try {
            const order = await placeOrder(cart)
            const priceChanged = order.total !== total

            // O pedido já reservou os itens. Se o cliente voltar do pagamento, cai na página do pedido.
            clearCart()
            await navigate(`/orders/${order.id}`, { state: { priceChanged } })

            // Com o preço diferente do que estava na tela, o cliente confere antes de pagar.
            if(order.checkoutUrl && !priceChanged) redirectTo(order.checkoutUrl)
        } catch (failure) {
            setError(getOrderError(failure, cart))
        } finally {
            setSubmitting(false)
        }
    }

    if(cart.length === 0){
        return (
            <div className="flex flex-col items-center px-4">
                <h1 className="font-medium text-2xl text-center my-4">Meu carrinho</h1>
                <p className="font-medium">Ops, seu carrinho está vazio...</p>
                <Link to="/" className="bg-slate-600 my-3 py-2 px-4 text-white font-medium rounded">
                    Acessar produtos
                </Link>
            </div>
        )
    }

    return (
        <div className="w-full max-w-7xl mx-auto px-4 mb-10">
            <h1 className="font-medium text-2xl text-center my-4">Meu carrinho</h1>

            <ul>
                {cart.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-4 border-b-2 border-gray-300">
                        <img src={item.cover} alt="" className="w-20 sm:w-28 shrink-0" />

                        <div className="flex-1 min-w-0 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <div className="md:flex-1">
                                <Link to={`/product/${item.id}`} className="font-medium">{item.title}</Link>
                                <p className="text-zinc-600">{formatCurrency(item.price)}</p>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    aria-label={`Remover uma unidade de ${item.title}`}
                                    onClick={() => removeItemCart(item.id)}
                                    disabled={submitting}
                                    className={amountButton}
                                >
                                    -
                                </button>
                                <span>{item.amount}</span>
                                <button
                                    type="button"
                                    aria-label={`Adicionar uma unidade de ${item.title}`}
                                    onClick={() => addItemCart(item)}
                                    disabled={submitting || item.amount >= MAX_AMOUNT}
                                    className={amountButton}
                                >
                                    +
                                </button>
                            </div>

                            <strong className="md:w-52 md:text-right">
                                Subtotal: {formatCurrency(getSubtotal(item))}
                            </strong>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="flex flex-col items-end gap-3 mt-4">
                <p className="font-bold text-lg">Total: {formatCurrency(total)}</p>

                {error && (
                    <p role="alert" className="w-full rounded bg-red-50 border border-red-300 text-red-800 px-3 py-2">
                        {error}
                    </p>
                )}

                <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={submitting || status === 'loading'}
                    className="w-full sm:w-auto bg-slate-950 text-white font-medium rounded py-3 px-6 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                >
                    {submitting ? 'Criando pedido...' : status === 'anonymous' ? 'Entrar para finalizar' : 'Finalizar compra'}
                </button>
            </div>
        </div>
    )
}
