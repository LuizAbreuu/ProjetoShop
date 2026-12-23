import { isAxiosError } from 'axios';
import type { CartItem } from '../types/product';

// Formato de erro da API (Problem Details, RFC 9457).
interface ProblemDetails {
    detail?: string;
    errors?: { name: string; message: string }[];
    productId?: number;
}

export interface FormErrors {
    message: string;
    fields: Record<string, string>;
}

const UNAVAILABLE = 'Não foi possível falar com o servidor. Tente novamente em instantes.';

function getResponse(error: unknown) {
    return isAxiosError<ProblemDetails>(error) ? error.response : undefined;
}

export function getFormErrors(error: unknown): FormErrors {
    const response = getResponse(error);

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

export function getOrderError(error: unknown, cart: CartItem[]) {
    const response = getResponse(error);
    const title = cart.find(item => item.id === response?.data?.productId)?.title;

    if (title && response?.status === 409) {
        return `Não há estoque suficiente de ${title}. Diminua a quantidade ou remova o produto.`;
    }
    if (title && response?.status === 404) {
        return `${title} não está mais à venda. Remova o produto para continuar.`;
    }
    if (response?.status === 401) {
        return 'Sua sessão terminou. Entre novamente para finalizar a compra.';
    }

    return response?.data?.detail ?? UNAVAILABLE;
}
