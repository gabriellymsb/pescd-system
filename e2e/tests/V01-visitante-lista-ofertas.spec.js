import { test, expect } from '../support/fixtures.js';
import { brDate } from '../support/data.js';
import { PublicOffersPage } from '../pages/PublicOffersPage.js';

test.describe('V.01 — Visitante visualiza a lista de ofertas', () => {
  test('visitante (sem login) vê as informações de cada oferta (RN-1, RN-3)', async ({ page, scenario }) => {
    const s = await scenario();
    await s.enrollStudent();
    await s.enrollStudent();

    const offers = new PublicOffersPage(page);
    await offers.goto();

    await expect(offers.heading).toHaveText('Ofertas públicas');
    await expect(offers.columnHeaders).toHaveText(['Oferta', 'Semestre', 'Período', 'Responsável', 'Inscritos']);

    const row = offers.offerRow(s.offer.name);
    await expect(row).toBeVisible();
    await expect(row.locator('td').nth(1)).toHaveText(s.offer.semester);
    await expect(row.locator('td').nth(2)).toContainText(brDate(s.offer.startDate));
    await expect(row.locator('td').nth(2)).toContainText(brDate(s.offer.endDate));
    await expect(row.locator('td').nth(3)).toHaveText(s.responsible.fullName);
    await expect(row.locator('td').nth(4)).toHaveText('2');
  });

  test('a tela pública não exige login e oferece o link para entrar (RN-3)', async ({ page }) => {
    const offers = new PublicOffersPage(page);
    await offers.goto();

    await expect(page).toHaveURL(/\/ofertas$/);
    await expect(offers.userChip).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
  });

  test('as ofertas aparecem ordenadas pelo semestre, do mais recente ao mais antigo (RN-2)', async ({ page, scenario }) => {
    await scenario(); // garante ao menos uma oferta além do seed

    const offers = new PublicOffersPage(page);
    await offers.goto();

    const semesters = await offers.semesters();
    expect(semesters.length).toBeGreaterThan(1);
    const sortedDesc = [...semesters].sort((a, b) => b.localeCompare(a));
    expect(semesters).toEqual(sortedDesc);
  });

  test('as ofertas do seed estão disponíveis para consulta (RNG-3)', async ({ page }) => {
    const offers = new PublicOffersPage(page);
    await offers.goto();

    await expect(offers.offerRow('Algoritmo e Estrutura de Dados I')).toContainText('Alexandre Levada');
    await expect(offers.offerRow('Aprendizado de Máquina I')).toContainText('Murilo Naldi');
  });
});
