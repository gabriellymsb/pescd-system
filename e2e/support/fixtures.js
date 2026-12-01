import { test as base, expect } from '@playwright/test';
import { Scenario } from './api.js';
import { USERS } from './data.js';

/**
 * Fixtures compartilhadas pelos testes:
 *  - loginAs(user): autentica o navegador via API (o contexto do navegador e o
 *    `page.request` compartilham cookies). Serve só como pré-condição; a
 *    história U.01 exercita o formulário de login de verdade.
 *  - scenario(opts): fábrica de cenários (oferta nova + alunos em qualquer
 *    status do workflow), montados pela API para manter os testes independentes.
 */
export const test = base.extend({
  loginAs: async ({ page }, use) => {
    await use(async (user) => {
      const res = await page.request.post('/api/auth/login', {
        data: { username: user.username, password: user.password },
      });
      expect(res.ok(), `login de ${user.username} via API deve funcionar`).toBeTruthy();
    });
  },

  // eslint-disable-next-line no-empty-pattern
  scenario: async ({}, use) => {
    const created = [];
    await use(async (opts) => {
      const s = await Scenario.create(opts);
      created.push(s);
      return s;
    });
    await Promise.all(created.map((s) => s.dispose()));
  },
});

export { expect, USERS };
