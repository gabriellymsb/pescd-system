import { test, expect } from '../support/fixtures.js';
import { USERS, pdfFile } from '../support/data.js';
import { StudentOfferDetailsPage, WorkPlanFormPage } from '../pages/StudentPages.js';

const PLANO = {
  code: 'CCP-101',
  name: 'Algoritmos e Estruturas de Dados',
  course: 'Bacharelado em Ciência da Computação',
};

test.describe('AL.02 — Aluno envia o plano de trabalho', () => {
  test('envia o plano e o status passa para "Plano enviado" (RN-1, RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();
    await expect(details.statusBadge).toHaveText('Não enviado');

    await details.sendPlanLink.click();
    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}/plano$`));
    await form.fill({ ...PLANO, supervisor: USERS.naldi.fullName, file: pdfFile('plano.pdf') });
    await form.submit();

    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}$`));
    await expect(details.statusBadge).toHaveText('Plano enviado');
    const card = details.fileCard('Plano de trabalho');
    await expect(card).toContainText(`${PLANO.code} — ${PLANO.name}`);
    await expect(card).toContainText(PLANO.course);
    await expect(card).toContainText(USERS.naldi.fullName);
    await expect(card).toContainText('plano.pdf');
    await expect(details.historyCard).toContainText('Plano enviado');
  });

  test('o supervisor é escolhido da lista de professores do BD (RN-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await form.goto();

    const options = await form.supervisorOptions.allTextContents();
    expect(options).toEqual(expect.arrayContaining([
      USERS.levada.fullName,
      USERS.naldi.fullName,
      USERS.comin.fullName,
      USERS.endo.fullName,
    ]));
    expect(options).not.toContain(USERS.secretario.fullName);
  });

  test('todos os campos do formulário são obrigatórios (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await form.goto();

    for (const label of ['Código da disciplina', 'Nome da disciplina', 'Curso da disciplina', 'Professor supervisor']) {
      expect(await form.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
    expect(await form.fileInput.evaluate((el) => el.required)).toBe(true);
  });

  test('rejeita arquivo que não é PDF (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({
      ...PLANO,
      supervisor: USERS.naldi.fullName,
      file: { name: 'plano.txt', mimeType: 'text/plain', buffer: Buffer.from('não sou um PDF') },
    });
    await form.submit();

    await form.expectError('O arquivo deve estar no formato PDF.');
    await expect(page).toHaveURL(/\/plano$/);
  });

  test('rejeita PDF com mais de 5 MB (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({
      ...PLANO,
      supervisor: USERS.naldi.fullName,
      file: pdfFile('grande.pdf', 5 * 1024 * 1024 + 1024),
    });
    await form.submit();

    await expect(form.errorAlert).toBeVisible();
    await expect(page).toHaveURL(/\/plano$/);
  });

  test('após o envio, o plano não pode ser enviado novamente (PC-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();

    await expect(details.statusBadge).toHaveText('Plano enviado');
    await expect(details.sendPlanLink).toHaveCount(0);
    await expect(details.sendDocumentationLink).toHaveCount(0);

    const form = new WorkPlanFormPage(page, aluno.enrollmentId);
    await form.goto();
    await form.fill({ ...PLANO, supervisor: USERS.naldi.fullName, file: pdfFile('plano2.pdf') });
    await form.submit();
    await form.expectError('Ação indisponível');
  });
});
