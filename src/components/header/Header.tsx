import { Link } from "react-router-dom";
import { FiShoppingCart } from "react-icons/fi";

import { useCart } from "../../contexts/useCart";

export function Header(){
    const { cartAmount } = useCart();

    return (
        <header className="w-full px-1 bg-slate-950">
            <nav className="w-full max-w-7xl h-14 flex items-center justify-between px-5 mx-auto">
                <Link className="font-bold text-2xl text-orange-500" to="/">LuizShop</Link>

                <Link
                    className="relative"
                    to="/cart"
                    aria-label={`Carrinho, ${cartAmount} ${cartAmount === 1 ? 'item' : 'itens'}`}
                >
                    <FiShoppingCart size={24} color="#fff" aria-hidden="true" />
                    {cartAmount > 0 && (
                        <span className="absolute -top-2 -right-2 bg-orange-500 text-slate-950 font-medium rounded-full min-w-5 h-5 px-1 flex items-center justify-center text-xs">
                            {cartAmount > 99 ? '99+' : cartAmount}
                        </span>
                    )}
                </Link>
            </nav>
        </header>
    )
}
