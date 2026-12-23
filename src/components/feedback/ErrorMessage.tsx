interface ErrorMessageProps {
    message: string;
    onRetry: () => void;
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
    return (
        <div role="alert" className="flex flex-col items-center gap-3 mt-10 px-4 text-center">
            <p className="font-medium">{message}</p>
            <button
                type="button"
                onClick={onRetry}
                className="bg-slate-600 py-2 px-4 text-white font-medium rounded cursor-pointer"
            >
                Tentar novamente
            </button>
        </div>
    )
}
