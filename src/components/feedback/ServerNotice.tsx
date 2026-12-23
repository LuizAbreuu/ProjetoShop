import { useSyncExternalStore } from 'react';
import { isServerSlow, subscribeToServer } from '../../services/server';

export function ServerNotice() {
    const slow = useSyncExternalStore(subscribeToServer, isServerSlow);

    return (
        <div aria-live="polite">
            {slow && (
                <p className="bg-amber-100 text-amber-900 text-center px-4 py-2">
                    Iniciando o servidor de demonstração. O primeiro acesso pode levar alguns minutos.
                </p>
            )}
        </div>
    )
}
