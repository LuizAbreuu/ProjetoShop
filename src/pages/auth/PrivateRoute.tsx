import { Fragment } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { Loading } from '../../components/feedback/Loading';
import { useSession } from '../../hooks/useSession';

export function PrivateRoute() {
    const { status, user } = useSession();
    const { pathname, search } = useLocation();

    if (status === 'loading') {
        return <Loading />
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: pathname + search }} replace />
    }

    // Se outra conta entrar, a página recomeça sem os dados da anterior.
    return (
        <Fragment key={user.id}>
            <Outlet />
        </Fragment>
    )
}
