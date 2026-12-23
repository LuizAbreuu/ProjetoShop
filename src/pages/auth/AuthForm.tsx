import { useState } from 'react';
import type { FormEvent, InputHTMLAttributes, ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { Loading } from '../../components/feedback/Loading';
import { useSession } from '../../hooks/useSession';
import { getFormErrors } from '../../utils/problem';
import type { FormErrors } from '../../utils/problem';

interface Field extends InputHTMLAttributes<HTMLInputElement> {
    name: string;
    label: string;
}

interface AuthFormProps {
    title: string;
    submitLabel: string;
    fields: Field[];
    onSubmit: (values: Record<string, string>) => Promise<void>;
    children: ReactNode;
}

export function AuthForm({ title, submitLabel, fields, onSubmit, children }: AuthFormProps) {
    const { status } = useSession();
    const location = useLocation();
    const [errors, setErrors] = useState<FormErrors>();
    const [submitting, setSubmitting] = useState(false);

    if (status === 'loading') {
        return <Loading />
    }

    // Também é o que leva o usuário de volta para onde estava depois de entrar.
    if (status === 'authenticated') {
        return <Navigate to={location.state?.from ?? '/'} replace />
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        setErrors(undefined);
        setSubmitting(true);
        try {
            await onSubmit(Object.fromEntries(fields.map(({ name }) => [name, String(form.get(name))])));
        } catch (error) {
            setErrors(getFormErrors(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="w-full max-w-sm mx-auto px-4 my-10">
            <h1 className="text-2xl font-bold mb-6 text-center">{title}</h1>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {errors && (
                    <p role="alert" className="rounded bg-red-50 border border-red-300 text-red-800 px-3 py-2">
                        {errors.message}
                    </p>
                )}

                {fields.map(({ label, ...input }) => {
                    const error = errors?.fields[input.name];

                    return (
                        <div key={input.name} className="flex flex-col gap-1">
                            <label htmlFor={input.name} className="font-medium">{label}</label>
                            <input
                                {...input}
                                id={input.name}
                                required
                                aria-invalid={error ? true : undefined}
                                aria-describedby={error ? `${input.name}-error` : undefined}
                                className="border border-gray-400 aria-invalid:border-red-600 rounded px-3 py-2"
                            />
                            {error && (
                                <span id={`${input.name}-error`} className="text-sm text-red-700">
                                    {label} {error}
                                </span>
                            )}
                        </div>
                    );
                })}

                <button
                    type="submit"
                    disabled={submitting}
                    className="bg-slate-950 text-white font-medium rounded py-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                >
                    {submitting ? 'Enviando...' : submitLabel}
                </button>
            </form>

            <p className="mt-6 text-center">{children}</p>
        </div>
    )
}
