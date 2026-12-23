import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { FiShoppingCart } from "react-icons/fi";

import { useCart } from "../../contexts/useCart";
import { useSession } from "../../hooks/useSession";
import { logout } from "../../services/auth";

export function Header(){
    const { cartAmount } = useCart();
    const { status, user } = useSession();
    const [leaving, setLeaving] = useState(false);

    async function handleLogout() {
        setLeaving(true);
        try {
            await logout();
        } catch {
            toast.error("Não foi possível sair. Tente novamente.");
        } finally {
            setLeaving(false);
        }
    }

    return (
        <header className="w-full px-1 bg-slate-950">
            <nav className="w-full max-w-7xl h-14 flex items-center justify-between gap-4 px-5 mx-auto">
                <Link className="font-bold text-2xl text-orange-500" to="/">LuizShop</Link>

                <div className="flex items-center gap-5 min-w-0 text-white">
                    {status === 'anonymous' && <Link to="/login">Entrar</Link>}

                    {user && (
                        <>
                            <span className="hidden sm:inline truncate max-w-60">Olá, {user.name}</span>
                            <Link to="/orders">Pedidos</Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={leaving}
                                className="underline cursor-pointer disabled:opacity-60"
                            >
                                Sair
                            </button>
                        </>
                    )}

                    <Link
                        className="relative shrink-0"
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
                </div>
            </nav>
        </header>
    )
}
