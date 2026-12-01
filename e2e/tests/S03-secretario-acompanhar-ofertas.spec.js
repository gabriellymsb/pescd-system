import { test, expect } from '../support/fixtures.js';
import { USERS, brDate } from '../support/data.js';
import {
  SecretaryOfferDetailsPage,
  SecretaryOffersPage,
  SecretaryStudentDetailsPage,
} from '../pages/SecretaryPages.js';

test.describe('S.03 — Secretário acompanha as ofertas', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs(USERS.secretario);
  });

  test('lista as ofertas com semestre, período, status e número de inscritos (RN-1)', async ({ page, scenario }) => {
    const s = await scenario();
    await s.enrollStudent();
    await s.enrollStudent();
    const list = new SecretaryOffersPage(page);
    await list.goto();

    const row = list.offerRow(s.offer.name);
    await expect(row).toContainText(s.offer.semester);
    await expect(row).toContainText(brDate(s.offer.startDate));
    await expect(row).toContainText(brDate(s.offer.endDate));
    await expect(row).toContainText('Em andamento');
    await expect(row.locator('td').nth(4)).toHaveText('2');
  });

  test('"Detalhes" mostra os alunos inscritos e o status de cada um (RN-2)', async ({ page, scenario }) => {
    const s = await scenario();
    const semEnvio = await s.enrollStudent('SemEnvio');
    const comPlano = await s.enrollStudent('ComPlano');
    await s.submitPlan(comPlano);
    const list = new SecretaryOffersPage(page);
    await list.goto();

    await list.openDetails(s.offer.name);

    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await expect(page).toHaveURL(new RegExp(`/secretaria/ofertas/${s.offer.id}$`));
    await expect(details.heading).toHaveText(s.offer.name);
    await expect(details.studentRow(semEnvio.email)).toContainText('Não enviado');
    await expect(details.studentRow(comPlano.email)).toContainText('Plano enviado');
  });

  test('sem alunos inscritos, mostra uma mensagem informando a situação (RN-2)', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await expect(details.emptyStudents).toBeVisible();
  });

  test('"Ver detalhes" do aluno mostra seus dados e o histórico de mudanças de status (RN-3)', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.openStudentDetails(aluno.email);

    const student = new SecretaryStudentDetailsPage(page);
    await expect(page).toHaveURL(new RegExp(`/secretaria/ofertas/${s.offer.id}/alunos/\\d+$`));
    await expect(student.infoCard).toContainText(aluno.fullName);
    await expect(student.infoCard).toContainText(aluno.email);
    await expect(student.infoCard).toContainText('Plano aprovado');
    await expect(student.infoCard).toContainText(s.supervisor.fullName);
    await expect(student.historyCard).toContainText('Plano enviado');
    await expect(student.historyCard).toContainText('Plano aprovado');
  });

  test('o status da oferta passa a "Aguardando encerramento do secretário" após o responsável encerrar', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toConcludedByDocumentation(aluno);
    await s.responsibleCloseOffer();
    const list = new SecretaryOffersPage(page);
    await list.goto();

    await expect(list.offerRow(s.offer.name)).toContainText('Aguardando encerramento do secretário');
  });

  test('somente o secretário acessa a lista de ofertas (RNG-1)', async ({ page, loginAs }) => {
    await loginAs(USERS.lucas);
    await page.goto('/secretaria/ofertas');
    await expect(page).toHaveURL(/\/$/);
  });
});
