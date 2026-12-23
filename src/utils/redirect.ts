// Isolado em uma função para que os testes não saiam da página.
export function redirectTo(url: string) {
    window.location.assign(url);
}
