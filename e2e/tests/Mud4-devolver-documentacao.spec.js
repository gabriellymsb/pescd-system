import { test, expect } from '../support/fixtures.js';
import { USERS, pdfFile } from '../support/data.js';
import { ResponsibleReviewPage } from '../pages/ProfessorPages.js';
import { DocumentationFormPage, StudentOfferDetailsPage } from '../pages/StudentPages.js';

const RESPONSAVEL = USERS.levada;
const PARECER = 'Anexe o comprovante de carga horária assinado.';

test.describe('Mud4 — Responsável devolve a documentação ao aluno', () => {
  test('devolve com parecer, o aluno o vê e o status volta para "Não enviado"', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await review.returnDocumentation(PARECER);

    await review.expectSuccess('Documentação devolvida ao aluno.');
    await expect(review.statusBadge).toHaveText('Não enviado');
    await expect(review.returnDocumentationButton).toHaveCount(0);
    await expect(review.historyCard).toContainText('Documentação devolvida pelo professor responsável');

    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();
    await expect(details.statusBadge).toHaveText('Não enviado');
    await expect(details.fileCard('Documentação comprobatória')).toContainText(PARECER);
    await expect(details.sendDocumentationLink).toBeVisible();
  });

  test('o aluno reenvia a documentação e o parecer da devolução some', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();
    await review.returnDocumentation(PARECER);
    await review.expectSuccess('Documentação devolvida ao aluno.');

    await loginAs(aluno);
    const details = new StudentOfferDetailsPage(page, aluno.enrollmentId);
    await details.goto();
    await details.sendDocumentationLink.click();
    const form = new DocumentationFormPage(page, aluno.enrollmentId);
    await form.fill({
      institution: 'Universidade Estadual de Campinas',
      name: 'Banco de Dados',
      course: 'Ciência da Computação',
      hours: 60,
      file: pdfFile('comprovante-corrigido.pdf'),
    });
    await form.submit();

    await expect(details.statusBadge).toHaveText('Documentação enviada');
    const card = details.fileCard('Documentação comprobatória');
    await expect(card).toContainText('comprovante-corrigido.pdf');
    await expect(card).not.toContainText(PARECER);
  });

  test('o parecer da devolução é obrigatório', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    expect(await review.isRequired('Parecer da devolução'), 'parecer da devolução deve ser obrigatório').toBe(true);
  });

  test('só aparece a opção de devolver com o status "Documentação enviada"', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await expect(review.returnDocumentationButton).toHaveCount(0);
  });
});
