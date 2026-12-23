import { Link } from 'react-router-dom';

interface NotFoundProps {
    title?: string;
}

export function NotFound({ title = 'Página não encontrada' }: NotFoundProps) {
    return (
        <div className="flex flex-col items-center gap-3 mt-10 px-4 text-center">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p>O endereço pode estar errado ou o conteúdo não existe mais.</p>
            <Link to="/" className="bg-slate-600 py-2 px-4 text-white font-medium rounded">
                Acessar produtos
            </Link>
        </div>
    )
}
