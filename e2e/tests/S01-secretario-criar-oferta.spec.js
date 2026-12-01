import { test, expect } from '../support/fixtures.js';
import { USERS, brDate, isoDate, uid } from '../support/data.js';
import { OfferFormPage, SecretaryOfferDetailsPage, SecretaryOffersPage } from '../pages/SecretaryPages.js';

test.describe('S.01 — Secretário cria uma oferta', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs(USERS.secretario);
  });

  test('cria a oferta com todos os dados e abre seus detalhes (RN-1, RN-4)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();
    const name = `E2E Nova Oferta ${uid()}`;
    const startDate = isoDate(-10);
    const endDate = isoDate(60);

    await form.fillForm({ name, semester: '2027/2', startDate, endDate, professor: USERS.comin.fullName });
    await form.submit();

    await expect(page).toHaveURL(/\/secretaria\/ofertas\/\d+$/);
    await expect(form.heading).toHaveText(name);
    await expect(page.getByText(`2027/2 · ${brDate(startDate)} – ${brDate(endDate)}`)).toBeVisible();
    await expect(page.getByText(`Responsável: ${USERS.comin.fullName}`)).toBeVisible();
    await expect(page.locator('.badge').first()).toHaveText('Em andamento');
  });

  test('a nova oferta aparece na lista do secretário', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();
    const name = `E2E Lista ${uid()}`;
    await form.fillForm({
      name,
      semester: '2027/2',
      startDate: isoDate(0),
      endDate: isoDate(30),
      professor: USERS.endo.fullName,
    });
    await form.submit();
    await expect(page).toHaveURL(/\/secretaria\/ofertas\/\d+$/);

    const list = new SecretaryOffersPage(page);
    await list.goto();
    await expect(list.offerRow(name)).toContainText('2027/2');
    await expect(list.offerRow(name)).toContainText('Em andamento');
  });

  test('sem nome, o sistema monta o nome a partir do semestre (RN-1)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();

    await form.fillForm({
      semester: '2027/3',
      startDate: isoDate(0),
      endDate: isoDate(30),
      professor: USERS.levada.fullName,
    });
    await form.submit();

    await expect(page).toHaveURL(/\/secretaria\/ofertas\/\d+$/);
    await expect(form.heading).toHaveText('Oferta PESCD 2027/3');
  });

  test('a data de fim deve ser depois da data de início (RN-2)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();

    await form.fillForm({
      name: `E2E Datas ${uid()}`,
      semester: '2027/2',
      startDate: isoDate(30),
      endDate: isoDate(10),
      professor: USERS.levada.fullName,
    });
    await form.submit();

    await form.expectError('A data de fim deve ser depois da data de início.');
    await expect(page).toHaveURL(/\/secretaria\/ofertas\/nova$/);
  });

  test('data de fim igual à de início também é rejeitada (RN-2)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();

    await form.fillForm({
      semester: '2027/2',
      startDate: isoDate(10),
      endDate: isoDate(10),
      professor: USERS.levada.fullName,
    });
    await form.submit();

    await form.expectError('A data de fim deve ser depois da data de início.');
  });

  test('o professor responsável é escolhido da lista de professores do BD (RN-3)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();

    await expect(form.professorOptions.first()).toHaveText('Selecione…');
    const options = await form.professorOptions.allTextContents();
    expect(options).toEqual(expect.arrayContaining([
      USERS.levada.fullName,
      USERS.naldi.fullName,
      USERS.comin.fullName,
      USERS.endo.fullName,
    ]));
    // Secretário, administrador e alunos não são opções.
    expect(options).not.toContain(USERS.secretario.fullName);
    expect(options).not.toContain(USERS.admin.fullName);
    expect(options).not.toContain(USERS.lucas.fullName);
  });

  test('semestre, datas e professor são obrigatórios (RN-1)', async ({ page }) => {
    const form = new OfferFormPage(page);
    await form.goto();

    for (const label of ['Semestre', 'Início', 'Fim', 'Professor responsável']) {
      expect(await form.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
    expect(await form.isRequired('Nome (opcional)')).toBe(false);
  });

  test('somente o secretário acessa a criação de ofertas (RNG-1)', async ({ page, loginAs }) => {
    await loginAs(USERS.lucas);
    await page.goto('/secretaria/ofertas/nova');
    await expect(page).toHaveURL(/\/$/);
  });

  test('os detalhes da oferta criada indicam que ainda não há alunos', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await expect(details.emptyStudents).toBeVisible();
  });
});
