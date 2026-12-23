import { isAxiosError } from 'axios';

// Formato de erro da API (Problem Details, RFC 9457).
interface ProblemDetails {
    detail?: string;
    errors?: { name: string; message: string }[];
}

export interface FormErrors {
    message: string;
    fields: Record<string, string>;
}

const UNAVAILABLE = 'Não foi possível falar com o servidor. Tente novamente em instantes.';

export function getFormErrors(error: unknown): FormErrors {
    const response = isAxiosError<ProblemDetails>(error) ? error.response : undefined;

    if (!response || response.status >= 500) {
        return { message: UNAVAILABLE, fields: {} };
    }

    if (response.status === 429) {
        const seconds = Number(response.headers['retry-after']);
        const wait = seconds > 0 ? `em ${Math.ceil(seconds / 60)} min` : 'mais tarde';
        return { message: `Muitas tentativas. Tente novamente ${wait}.`, fields: {} };
    }

    const fields = Object.fromEntries(
        (response.data?.errors ?? []).map(({ name, message }) => [name, message])
    );

    return {
        message: Object.keys(fields).length > 0
            ? 'Confira os campos destacados.'
            : response.data?.detail ?? UNAVAILABLE,
        fields
    };
}
