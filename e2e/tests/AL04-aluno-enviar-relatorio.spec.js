import { test, expect } from '../support/fixtures.js';
import { pdfFile } from '../support/data.js';
import { ReportFormPage, StudentOfferDetailsPage } from '../pages/StudentPages.js';

test.describe('AL.04 — Aluno envia o relatório final do estágio', () => {
  test('com o plano aprovado, envia o relatório e o status passa para "Relatório enviado" (RN-1, RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();
    await expect(details.statusBadge).toHaveText('Plano aprovado');

    await details.sendReportLink.click();
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}/relatorio$`));
    await form.fill({ frequency: 95, file: pdfFile('relatorio-final.pdf') });
    await form.submit();

    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}$`));
    await expect(details.statusBadge).toHaveText('Relatório enviado');
    const card = details.fileCard('Relatório final');
    await expect(card).toContainText('95%');
    await expect(card).toContainText('relatorio-final.pdf');
    await expect(details.historyCard).toContainText('Relatório enviado');
  });

  test('a tela mostra o plano aprovado e o histórico de status (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    await expect(form.approvedPlanCard).toContainText('E2E-101');
    await expect(form.approvedPlanCard).toContainText('Disciplina E2E');
    await expect(page.locator('.card').filter({ hasText: 'Histórico de status' })).toContainText('Plano aprovado');
  });

  test('o link para enviar relatório só existe com o plano aprovado (PC-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();
    await expect(details.sendReportLink).toHaveCount(0);

    await s.submitPlan(aluno); // plano enviado, ainda não aprovado
    await details.goto();
    await expect(details.sendReportLink).toHaveCount(0);
  });

  test('sem o plano aprovado, o envio do relatório é recusado (PC-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({ frequency: 80, file: pdfFile() });
    await form.submit();

    await form.expectError('Ação indisponível');
  });

  test('a frequência deve estar entre 0 e 100 (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({ frequency: 150, file: pdfFile() });
    await form.submit();

    await expect(page).toHaveURL(/\/relatorio$/);
    expect(await form.field('Frequência (%)').evaluate((el) => el.validity.rangeOverflow)).toBe(true);
  });

  test('frequência e arquivo são obrigatórios (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    expect(await form.isRequired('Frequência (%)')).toBe(true);
    expect(await form.fileInput.evaluate((el) => el.required)).toBe(true);
  });

  test('rejeita arquivo que não é PDF (RN-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({
      frequency: 90,
      file: { name: 'relatorio.docx', mimeType: 'application/msword', buffer: Buffer.from('doc') },
    });
    await form.submit();

    await form.expectError('O arquivo deve estar no formato PDF.');
  });

  test('rejeita PDF com mais de 5 MB (RN-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toPlanApproved(aluno);
    await loginAs(aluno);
    const form = new ReportFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({ frequency: 90, file: pdfFile('grande.pdf', 5 * 1024 * 1024 + 1024) });
    await form.submit();

    await expect(form.errorAlert).toBeVisible();
    await expect(page).toHaveURL(/\/relatorio$/);
  });
});
