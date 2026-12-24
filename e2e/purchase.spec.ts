import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { keyboard, openFakeStore } from './fakeStore';

// Da vitrine até a página de pagamento, criando a conta no caminho.
async function buyTwoKeyboards(page: Page) {
    await page.goto('/');
    await page.getByRole('button', { name: `Adicionar ${keyboard.title} ao carrinho` }).click();
    await page.getByRole('link', { name: 'Carrinho, 1 item' }).click();
    await page.getByRole('button', { name: `Adicionar uma unidade de ${keyboard.title}` }).click();
    await expect(page.getByText('Total: R$ 399,98', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Entrar para finalizar' }).click();
    await page.getByRole('link', { name: 'Criar conta' }).click();
    await page.getByLabel('Nome').fill('Ana');
    await page.getByLabel('E-mail').fill('ana@example.com');
    await page.getByLabel('Senha').fill('senha-de-teste');
    await page.getByRole('button', { name: 'Criar conta' }).click();

    // O cadastro devolve o cliente ao carrinho, com os itens preservados.
    await page.getByRole('button', { name: 'Finalizar compra' }).click();
    await expect(page.getByRole('heading', { name: 'Pagamento de teste' })).toBeVisible();
}

test('compra um produto e vê o pedido como pago', async ({ page }) => {
    const store = await openFakeStore(page);
    await buyTwoKeyboards(page);

    // O navegador não envia preço nem total: quem define é a API.
    expect(store.orderRequests).toEqual([{ items: [{ productId: keyboard.id, quantity: 2 }] }]);

    // Voltar do pagamento não basta: o pedido só muda quando a API recebe o aviso do Stripe.
    await page.getByRole('link', { name: 'Pagar' }).click();
    await expect(page.getByText('Confirmando o pagamento...')).toBeVisible();
    await expect(page.getByText('Aguardando pagamento')).toBeVisible();

    store.confirmPayment();
    await expect(page.getByText('Pagamento confirmado. Obrigado pela compra!')).toBeVisible();
    await expect(page.getByText('Pago', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Carrinho, 0 itens' })).toBeVisible();
});

test('desiste do pagamento e ainda pode pagar o pedido', async ({ page }) => {
    await openFakeStore(page);
    await buyTwoKeyboards(page);

    await page.getByRole('link', { name: 'Voltar' }).click();
    await expect(page.getByText('O pagamento não foi concluído. Você ainda pode pagar.')).toBeVisible();

    await page.getByRole('link', { name: /^Pagar até/ }).click();
    await expect(page.getByRole('heading', { name: 'Pagamento de teste' })).toBeVisible();
});
