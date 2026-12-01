import { test, expect } from '../support/fixtures.js';
import { USERS } from '../support/data.js';
import { SupervisorDashboardPage, SupervisorReviewPage } from '../pages/ProfessorPages.js';

// O supervisor padrão dos cenários é o professor Murilo Naldi.
const SUPERVISOR = USERS.naldi;

test.describe('PS.01 — Supervisor visualiza as ofertas e os alunos sob sua supervisão', () => {
  test('lista a oferta com o aluno, seu status e a ação disponível (RN-1, RN-2, RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(SUPERVISOR);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.heading).toHaveText('Professor supervisor');
    await expect(dashboard.offerCard(s.offer.name)).toContainText(s.offer.semester);
    const row = dashboard.studentRow(s.offer.name, aluno.fullName);
    await expect(row).toContainText(aluno.email);
    await expect(row).toContainText('Plano enviado');
    await expect(dashboard.actionFor(s.offer.name, aluno.fullName, 'Aprovar plano')).toBeVisible();
  });

  test('para o relatório enviado a ação disponível é "Aprovar relatório"', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno);
    await loginAs(SUPERVISOR);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.actionFor(s.offer.name, aluno.fullName, 'Aprovar relatório')).toBeVisible();
  });

  test('sem ação pendente, o aluno aparece apenas com "Ver detalhes"', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(SUPERVISOR);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.studentRow(s.offer.name, aluno.fullName)).toContainText('Plano aprovado');
    await expect(dashboard.actionFor(s.offer.name, aluno.fullName, 'Ver detalhes')).toBeVisible();
    await expect(dashboard.actionFor(s.offer.name, aluno.fullName, /Aprovar/)).toHaveCount(0);
  });

  test('o supervisor não vê alunos supervisionados por outro professor', async ({ page, scenario, loginAs }) => {
    const s = await scenario(); // supervisor do cenário: Naldi
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(USERS.endo);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await expect(page.getByText(aluno.fullName)).toHaveCount(0);
  });
});

test.describe('PS.02 — Supervisor aprova o plano de trabalho', () => {
  test('aprova o plano com parecer e o aluno passa para "Plano aprovado" (RN-1 a RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(SUPERVISOR);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await dashboard.actionFor(s.offer.name, aluno.fullName, 'Aprovar plano').click();

    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await expect(page).toHaveURL(new RegExp(`/professor/supervisor/ofertas/${s.offer.id}/alunos/${aluno.userId}$`));
    await expect(review.heading).toHaveText(aluno.fullName);
    // Dados do plano (somente leitura).
    const plano = review.infoCard('Plano de trabalho (enviado pelo aluno)');
    await expect(plano).toContainText('E2E-101');
    await expect(plano).toContainText('Disciplina E2E');
    await expect(plano).toContainText('Curso E2E');

    await review.approvePlan('Plano consistente com os objetivos do estágio.');

    await review.expectSuccess('Plano de trabalho aprovado.');
    await expect(review.statusBadge).toHaveText('Plano aprovado');
    await expect(review.approvePlanButton).toHaveCount(0);
    await expect(review.historyCard).toContainText('Plano aprovado');
  });

  test('o parecer é obrigatório (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await review.approvePlanButton.click();

    expect(await review.isRequired('Parecer')).toBe(true);
    await expect(review.statusBadge).toHaveText('Plano enviado');
    await expect(review.successAlert).toHaveCount(0);
  });

  test('"Voltar" retorna ao painel sem alterar o status (RN-3, cancelar)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await page.getByRole('link', { name: 'Voltar' }).click();

    await expect(page).toHaveURL(/\/professor\/supervisor$/);
    const dashboard = new SupervisorDashboardPage(page);
    await expect(dashboard.studentRow(s.offer.name, aluno.fullName)).toContainText('Plano enviado');
  });

  test('o formulário de aprovação só existe com o status "Plano enviado" (PC-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await expect(review.approvePlanButton).toHaveCount(0);
  });
});

test.describe('PS.03 — Supervisor aprova o relatório do estágio', () => {
  test('aprova o relatório com parecer, frequência e nota (RN-1 a RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno); // relatório com frequência 90
    await loginAs(SUPERVISOR);
    const dashboard = new SupervisorDashboardPage(page);
    await dashboard.goto();

    await dashboard.actionFor(s.offer.name, aluno.fullName, 'Aprovar relatório').click();

    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await expect(review.heading).toHaveText(aluno.fullName);
    // Plano e relatório do aluno em modo leitura, mais o histórico de status.
    await expect(review.infoCard('Plano de trabalho (enviado pelo aluno)')).toContainText('E2E-101');
    await expect(review.infoCard('Relatório final (enviado pelo aluno)')).toContainText('90%');
    await expect(review.historyCard).toContainText('Relatório enviado');

    await review.approveReport({ parecer: 'Relatório completo e bem fundamentado.', frequencia: 92, nota: 'A' });

    await review.expectSuccess('Relatório aprovado.');
    await expect(review.statusBadge).toHaveText('Relatório aprovado pelo supervisor');
    await expect(review.approveReportButton).toHaveCount(0);
    await expect(review.historyCard).toContainText('Relatório aprovado pelo supervisor');
  });

  test('parecer, frequência e nota são obrigatórios (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    for (const label of ['Parecer', 'Frequência confirmada', 'Sugestão de nota']) {
      expect(await review.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
  });

  test('a nota sugerida oferece as opções A, B, C, D e E (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    const values = await review.field('Sugestão de nota').locator('option').evaluateAll(
      (opts) => opts.map((o) => o.value).filter(Boolean),
    );
    expect(values).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  test('a frequência deve estar entre 0 e 100 (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno);
    await loginAs(SUPERVISOR);
    const review = new SupervisorReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await review.approveReport({ parecer: 'Ok', frequencia: 101, nota: 'B' });

    await expect(review.statusBadge).toHaveText('Relatório enviado');
    expect(await review.field('Frequência confirmada').evaluate((el) => el.validity.rangeOverflow)).toBe(true);
  });
});
