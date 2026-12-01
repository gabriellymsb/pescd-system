import { BasePage } from './BasePage.js';

/** AD.01 — administração de usuários (CRUD). */
export class AdminUsersPage extends BasePage {
  constructor(page) {
    super(page);
    this.submitButton = page.locator('form').getByRole('button', { name: /^(Criar|Salvar)$/ });
    this.cancelEditButton = page.locator('form').getByRole('button', { name: 'Cancelar' });
  }

  get path() {
    return '/admin/usuarios';
  }

  /** Linha do usuário pelo nome de usuário (coluna "Usuário"). */
  userRow(username) {
    return this.page.getByRole('row').filter({
      has: this.page.getByRole('cell', { name: username, exact: true }),
    });
  }

  /**
   * Preenche o formulário. Campos omitidos (undefined) são mantidos como estão.
   * @param {{fullName?: string, email?: string, username?: string, password?: string, role?: string}} data
   * `role` é o texto da opção: Administrador | Secretário | Professor | Aluno.
   */
  async fillForm({ fullName, email, username, password, role }) {
    if (fullName !== undefined) await this.field('Nome completo').fill(fullName);
    if (email !== undefined) await this.field('E-mail').fill(email);
    if (username !== undefined) await this.field('Usuário').fill(username);
    if (password !== undefined) await this.field('Senha').fill(password);
    if (role !== undefined) await this.field('Perfil').selectOption({ label: role });
  }

  async createUser(data) {
    await this.fillForm(data);
    await this.submitButton.click();
  }

  async startEditing(username) {
    await this.userRow(username).getByRole('button', { name: 'Editar' }).click();
  }

  async save() {
    await this.submitButton.click();
  }

  /** Remove o usuário confirmando (ou recusando) o window.confirm do navegador. */
  async removeUser(username, { confirm = true } = {}) {
    this.page.once('dialog', (dialog) => (confirm ? dialog.accept() : dialog.dismiss()));
    await this.userRow(username).getByRole('button', { name: 'Remover' }).click();
  }
}
