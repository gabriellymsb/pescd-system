import { BasePage } from './BasePage.js';

/** U.01 — tela de login. */
export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.usernameInput = page.locator('#username');
    this.passwordInput = page.locator('#password');
    this.submitButton = page.getByRole('button', { name: /Entrar|Entrando/ });
  }

  get path() {
    return '/login';
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async loginAs(user) {
    await this.login(user.username, user.password);
  }
}
