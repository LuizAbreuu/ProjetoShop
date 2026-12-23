import { Link } from "react-router-dom"

import { useCart } from "../../contexts/useCart"
import { getSubtotal } from "../../utils/cart"
import { formatCurrency } from "../../utils/formatCurrency"

const amountButton = "bg-slate-500 w-8 h-8 rounded text-white font-medium flex items-center justify-center cursor-pointer"

export function Carrinho(){
    const { cart, total, addItemCart, removeItemCart } = useCart()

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
                                    className={amountButton}
                                >
                                    -
                                </button>
                                <span>{item.amount}</span>
                                <button
                                    type="button"
                                    aria-label={`Adicionar uma unidade de ${item.title}`}
                                    onClick={() => addItemCart(item)}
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

            <p className="font-bold text-lg mt-4 text-right">Total: {formatCurrency(total)}</p>
        </div>
    )
}
