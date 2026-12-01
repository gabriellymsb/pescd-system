import { expect } from '@playwright/test';

/**
 * Classe base dos Page Objects. Concentra o que é comum a todas as telas
 * (cabeçalho, menu, mensagens de feedback) e os helpers de formulário.
 *
 * Os <label> do front-end não são associados aos inputs (sem htmlFor), então
 * os campos são localizados pelo texto do rótulo dentro do .form-group.
 */
export class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    this.errorAlert = page.locator('.alert-error');
    this.successAlert = page.locator('.alert-success');
    this.userChip = page.locator('.user-chip');
    this.logoutButton = page.getByRole('button', { name: 'Sair' });
  }

  /** Caminho da tela (relativo ao baseURL). Sobrescrito pelas subclasses. */
  get path() {
    return '/';
  }

  async goto() {
    await this.page.goto(this.path);
    await this.waitForLoaded();
  }

  /** Espera o indicador "Carregando…" desaparecer. */
  async waitForLoaded() {
    await expect(this.page.locator('.loading')).toHaveCount(0);
  }

  /** Link do menu superior (ex.: "Ofertas públicas"). */
  navLink(name) {
    return this.page.locator('.nav').getByRole('link', { name, exact: true });
  }

  /** Campo (input/select/textarea) cujo rótulo começa com `label`. */
  field(label, scope = this.page) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return scope
      .locator('.form-group')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^\\s*${escaped}`) }) })
      .locator('input, select, textarea')
      .first();
  }

  /** Atributo `required` do campo: usado para checar obrigatoriedade no cliente. */
  async isRequired(label) {
    return this.field(label).evaluate((el) => el.required);
  }

  /** Linha de tabela que contém o texto. */
  row(text, scope = this.page) {
    return scope.getByRole('row').filter({ hasText: text });
  }

  async expectError(text) {
    await expect(this.errorAlert).toBeVisible();
    await expect(this.errorAlert).toContainText(text);
  }

  async expectSuccess(text) {
    await expect(this.successAlert).toBeVisible();
    await expect(this.successAlert).toContainText(text);
  }

  async logout() {
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/login$/);
  }
}
