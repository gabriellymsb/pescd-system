import { test, expect } from '../support/fixtures.js';
import { USERS, uid } from '../support/data.js';
import { AdminUsersPage } from '../pages/AdminUsersPage.js';

function novoUsuario(role = 'Secretário') {
  const id = uid();
  return {
    fullName: `Usuário E2E ${id}`,
    email: `usuario.${id}@e2e.test`,
    username: `u${id}`,
    password: 'senha123',
    role,
  };
}

test.describe('AD.01 — Administrador gerencia o cadastro de usuários', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs(USERS.admin);
  });

  test('lista os usuários cadastrados com nome, usuário e perfil', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();

    await expect(admin.heading).toHaveText('Usuários');
    await expect(admin.userRow('secretario')).toContainText('Secretário do Programa');
    await expect(admin.userRow('secretario')).toContainText('SECRETARIO');
    await expect(admin.userRow('alevada')).toContainText('PROFESSOR');
  });

  test('cria um usuário com perfil Secretário (RN-1, RN-2)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario('Secretário');

    await admin.createUser(user);

    await admin.expectSuccess('Usuário criado.');
    await expect(admin.userRow(user.username)).toContainText(user.fullName);
    await expect(admin.userRow(user.username)).toContainText('SECRETARIO');
  });

  test('o usuário criado consegue fazer login com a senha informada', async ({ page, request }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario('Professor');
    await admin.createUser(user);
    await admin.expectSuccess('Usuário criado.');

    const res = await request.post('/api/auth/login', {
      data: { username: user.username, password: user.password },
    });
    expect(res.ok()).toBeTruthy();
    expect((await res.json()).role).toBe('PROFESSOR');
  });

  test('edita um usuário mantendo a senha quando ela fica em branco (RN-2)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario('Professor');
    await admin.createUser(user);
    await admin.expectSuccess('Usuário criado.');

    await admin.startEditing(user.username);
    await expect(admin.field('Nome completo')).toHaveValue(user.fullName);
    await expect(admin.field('Senha')).toHaveValue('');
    await admin.fillForm({ fullName: `${user.fullName} Editado` });
    await admin.save();

    await admin.expectSuccess('Usuário atualizado.');
    await expect(admin.userRow(user.username)).toContainText(`${user.fullName} Editado`);
  });

  test('remove um usuário após confirmar (RN-2)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario();
    await admin.createUser(user);
    await admin.expectSuccess('Usuário criado.');

    await admin.removeUser(user.username, { confirm: true });

    await admin.expectSuccess('Usuário removido.');
    await expect(admin.userRow(user.username)).toHaveCount(0);
  });

  test('cancelar a confirmação mantém o usuário (RN-2)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario();
    await admin.createUser(user);
    await admin.expectSuccess('Usuário criado.');

    await admin.removeUser(user.username, { confirm: false });

    await expect(admin.userRow(user.username)).toBeVisible();
    await expect(admin.successAlert).not.toContainText('Usuário removido.');
  });

  test('não é possível remover o próprio usuário (RN-3)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();

    await admin.removeUser(USERS.admin.username, { confirm: true });

    await admin.expectError('Você não pode remover seu próprio usuário.');
    await expect(admin.userRow(USERS.admin.username)).toBeVisible();
  });

  test('o e-mail deve ser único por usuário (RN-4)', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario();
    await admin.createUser({ ...user, email: 'secretario@pescd.com' });

    await admin.expectError('Já existe um usuário com este e-mail.');
    await expect(admin.userRow(user.username)).toHaveCount(0);
  });

  test('rejeita senha com menos de 6 caracteres', async ({ page }) => {
    const admin = new AdminUsersPage(page);
    await admin.goto();
    const user = novoUsuario();
    await admin.createUser({ ...user, password: '123' });

    await admin.expectError('A senha deve ter pelo menos 6 caracteres.');
    await expect(admin.userRow(user.username)).toHaveCount(0);
  });
});
