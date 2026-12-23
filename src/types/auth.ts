export interface User {
    id: number;
    name: string;
    email: string;
}

export interface AuthResponse {
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    user: User;
}

export interface Credentials {
    email: string;
    password: string;
}

export interface NewAccount extends Credentials {
    name: string;
}
