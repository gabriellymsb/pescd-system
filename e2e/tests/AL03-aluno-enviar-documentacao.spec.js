import { test, expect } from '../support/fixtures.js';
import { pdfFile } from '../support/data.js';
import { DocumentationFormPage, StudentOfferDetailsPage } from '../pages/StudentPages.js';

const DOC = {
  institution: 'Universidade Estadual de Campinas',
  name: 'Banco de Dados',
  course: 'Ciência da Computação',
  hours: 60,
};

test.describe('AL.03 — Aluno envia a documentação de aulas ministradas', () => {
  test('envia a documentação e o status passa para "Documentação enviada" (RN-1, RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();

    await details.sendDocumentationLink.click();
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}/documentacao$`));
    await form.fill({ ...DOC, file: pdfFile('comprovante.pdf') });
    await form.submit();

    await expect(page).toHaveURL(new RegExp(`/aluno/ofertas/${aluno.enrollmentId}$`));
    await expect(details.statusBadge).toHaveText('Documentação enviada');
    const card = details.fileCard('Documentação comprobatória');
    await expect(card).toContainText(DOC.institution);
    await expect(card).toContainText(DOC.name);
    await expect(card).toContainText('60 h');
    await expect(card).toContainText('comprovante.pdf');
    await expect(details.historyCard).toContainText('Documentação enviada');
  });

  test('todos os campos do formulário são obrigatórios (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await form.goto();

    for (const label of ['Instituição', 'Nome da disciplina', 'Curso da disciplina', 'Carga horária']) {
      expect(await form.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
    expect(await form.fileInput.evaluate((el) => el.required)).toBe(true);
  });

  test('a carga horária deve ser positiva (RN-1)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({ ...DOC, hours: 0, file: pdfFile() });
    await form.submit();

    // O navegador bloqueia o envio (min="1"): permanece na tela, sem mudar o status.
    await expect(page).toHaveURL(/\/documentacao$/);
    expect(await form.field('Carga horária').evaluate((el) => el.validity.rangeUnderflow)).toBe(true);
  });

  test('rejeita arquivo que não é PDF (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({
      ...DOC,
      file: { name: 'comprovante.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
    });
    await form.submit();

    await form.expectError('O arquivo deve estar no formato PDF.');
  });

  test('rejeita PDF com mais de 5 MB (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(aluno);
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await form.goto();

    await form.fill({ ...DOC, file: pdfFile('grande.pdf', 5 * 1024 * 1024 + 1024) });
    await form.submit();

    await expect(form.errorAlert).toBeVisible();
    await expect(page).toHaveURL(/\/documentacao$/);
  });

  test('só é possível enviar documentação com o aluno em "Não enviado" (PC-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitPlan(aluno);
    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();

    await expect(details.sendDocumentationLink).toHaveCount(0);
  });
});
