import { useSyncExternalStore } from 'react';
import { getSession, subscribeToSession } from '../services/session';

export function useSession() {
    return useSyncExternalStore(subscribeToSession, getSession);
}
