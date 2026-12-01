import { test, expect } from '../support/fixtures.js';
import { brDate } from '../support/data.js';
import { StudentOfferDetailsPage, StudentOffersPage } from '../pages/StudentPages.js';

test.describe('AL.01 — Aluno visualiza as ofertas em que está inscrito', () => {
  test('lista a oferta com nome, semestre, período e status (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const offers = new StudentOffersPage(page);
    await offers.goto();

    await expect(offers.heading).toHaveText('Minhas ofertas');
    const row = offers.offerRow(s.offer.name);
    await expect(row).toContainText(s.offer.semester);
    await expect(row).toContainText(brDate(s.offer.startDate));
    await expect(row).toContainText(brDate(s.offer.endDate));
    await expect(row).toContainText('Não enviado');
  });

  test('o aluno vê apenas as ofertas em que está inscrito (PC-2)', async ({ page, scenario, loginAs }) => {
    const minha = await scenario();
    const outra = await scenario();
    const aluno = await minha.enrollStudent();
    await outra.enrollStudent();
    await loginAs(aluno);
    const offers = new StudentOffersPage(page);
    await offers.goto();

    await expect(offers.offerRow(minha.offer.name)).toBeVisible();
    await expect(offers.offerRow(outra.offer.name)).toHaveCount(0);
  });

  test('o status exibido acompanha o andamento do aluno na oferta', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const offers = new StudentOffersPage(page);
    await offers.goto();

    await expect(offers.offerRow(s.offer.name)).toContainText('Plano aprovado');
  });

  test('"Abrir" mostra os detalhes da inscrição', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const offers = new StudentOffersPage(page);
    await offers.goto();

    await offers.open(s.offer.name);

    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}$`));
    await expect(details.heading).toHaveText(s.offer.name);
    await expect(details.statusBadge).toHaveText('Não enviado');
    await expect(details.fileCard('Plano de trabalho')).toContainText('Ainda não enviado');
    await expect(details.sendPlanLink).toBeVisible();
    await expect(details.sendDocumentationLink).toBeVisible();
  });

  test('o aluno não acessa a inscrição de outro aluno', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const dono = await s.enrollStudent();
    const intruso = await s.enrollStudent();
    await loginAs(intruso);

    await page.goto(`/aluno/ofertas/${dono.enrollmentId}`);

    await expect(page.locator('.alert-error')).toContainText('Esta inscrição não pertence ao aluno logado.');
  });

  test('visitante é enviado ao login ao tentar ver "Minhas ofertas" (RNG-1)', async ({ page }) => {
    await page.goto('/aluno/ofertas');
    await expect(page).toHaveURL(/\/login$/);
  });
});
