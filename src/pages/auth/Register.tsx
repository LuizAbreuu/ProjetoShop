import { Link, useLocation } from 'react-router-dom';

import { register } from '../../services/auth';
import { AuthForm } from './AuthForm';

const fields = [
    { name: 'name', label: 'Nome', autoComplete: 'name', maxLength: 100 },
    { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email', maxLength: 254 },
    {
        name: 'password',
        label: 'Senha',
        type: 'password',
        autoComplete: 'new-password',
        minLength: 8,
        placeholder: 'Pelo menos 8 caracteres'
    }
];

export function Register() {
    // Preserva a página de origem ao trocar entre login e cadastro.
    const { state } = useLocation();

    return (
        <AuthForm
            title="Criar conta"
            submitLabel="Criar conta"
            fields={fields}
            onSubmit={({ name, email, password }) => register({ name, email, password })}
        >
            Já tem conta? <Link to="/login" state={state} className="font-medium underline">Entrar</Link>
        </AuthForm>
    )
}
