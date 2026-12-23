import { Link } from 'react-router-dom';

import { login } from '../../services/auth';
import { AuthForm } from './AuthForm';

const fields = [
    { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email', maxLength: 254 },
    { name: 'password', label: 'Senha', type: 'password', autoComplete: 'current-password' }
];

export function Login() {
    return (
        <AuthForm
            title="Entrar"
            submitLabel="Entrar"
            fields={fields}
            onSubmit={({ email, password }) => login({ email, password })}
        >
            Ainda não tem conta? <Link to="/register" className="font-medium underline">Criar conta</Link>
        </AuthForm>
    )
}
