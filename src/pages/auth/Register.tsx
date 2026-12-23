import { Link } from 'react-router-dom';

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
    return (
        <AuthForm
            title="Criar conta"
            submitLabel="Criar conta"
            fields={fields}
            onSubmit={({ name, email, password }) => register({ name, email, password })}
        >
            Já tem conta? <Link to="/login" className="font-medium underline">Entrar</Link>
        </AuthForm>
    )
}
