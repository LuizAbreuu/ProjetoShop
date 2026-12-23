export function Loading() {
    return (
        <div role="status" className="flex flex-col items-center gap-3 mt-10">
            <span aria-hidden="true" className="w-8 h-8 rounded-full border-4 border-gray-300 border-t-orange-500 animate-spin" />
            <p>Carregando...</p>
        </div>
    )
}
