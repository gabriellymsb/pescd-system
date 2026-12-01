import { test, expect } from '../support/fixtures.js';
import { USERS } from '../support/data.js';
import { SecretaryOfferDetailsPage, SecretaryOffersPage } from '../pages/SecretaryPages.js';

test.describe('S.04 — Secretário encerra uma oferta', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs(USERS.secretario);
  });

  test('encerra a oferta que aguarda encerramento e a marca como Concluída (RN-1, RN-2)', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toConcludedByDocumentation(aluno);
    await s.responsibleCloseOffer();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();
    await expect(details.statusBadge).toHaveText('Aguardando encerramento do secretário');

    await details.close();

    await details.expectSuccess('Oferta encerrada com sucesso.');
    await expect(details.statusBadge).toHaveText('Concluída');
    const list = new SecretaryOffersPage(page);
    await list.goto();
    await expect(list.offerRow(s.offer.name)).toContainText('Concluída');
  });

  test('antes do professor responsável concluir a oferta, ela permanece "Em andamento" (PC-2)', async ({ page, scenario }) => {
    const s = await scenario();
    await s.enrollStudent();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await expect(details.statusBadge).toHaveText('Em andamento');
  });
});
