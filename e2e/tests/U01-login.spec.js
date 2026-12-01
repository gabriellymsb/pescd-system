import { test, expect } from '../support/fixtures.js';
import { HOME_BY_ROLE, USERS } from '../support/data.js';
import { LoginPage } from '../pages/LoginPage.js';

test.describe('U.01 — Login', () => {
  const perfis = [
    ['Administrador', USERS.admin],
    ['Secretário', USERS.secretario],
    ['Professor', USERS.levada],
    ['Aluno', USERS.lucas],
  ];

  for (const [nome, user] of perfis) {
    test(`login com sucesso como ${nome} redireciona para a tela do perfil (RN-1, RN-3)`, async ({ page }) => {
      const login = new LoginPage(page);
      await login.goto();
      await login.loginAs(user);

      await expect(page).toHaveURL(new RegExp(`${HOME_BY_ROLE[user.role]}$`));
      await expect(login.userChip).toContainText(user.fullName);
      await expect(login.userChip).toContainText(user.role);
    });
  }

  test('senha incorreta exibe mensagem de erro e permanece no login (RN-2)', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USERS.secretario.username, 'senha-errada');

    await login.expectError('Nome de usuário ou senha inválidos.');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('usuário inexistente exibe mensagem de erro (RN-2)', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('usuario-que-nao-existe', '123456');

    await login.expectError('Nome de usuário ou senha inválidos.');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('usuário e senha são obrigatórios', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitButton.click();

    await expect(page).toHaveURL(/\/login$/);
    expect(await login.usernameInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
  });

  test('professor acumula as responsabilidades de supervisor e de responsável (RN-4)', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.loginAs(USERS.levada);

    await expect(login.navLink('Supervisor')).toBeVisible();
    await expect(login.navLink('Responsável')).toBeVisible();
  });

  test('visitante é redirecionado ao login ao acessar área restrita (RNG-1)', async ({ page }) => {
    await page.goto('/secretaria/ofertas');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('usuário não acessa a área de outro perfil (RNG-1)', async ({ page, loginAs }) => {
    await loginAs(USERS.lucas);
    await page.goto('/admin/usuarios');

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Usuários' })).toHaveCount(0);
  });

  test('logout encerra a sessão e bloqueia as áreas restritas', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.loginAs(USERS.secretario);
    await expect(page).toHaveURL(/\/secretaria\/ofertas$/);

    await login.logout();
    await page.goto('/secretaria/ofertas');
    await expect(page).toHaveURL(/\/login$/);
  });
});
