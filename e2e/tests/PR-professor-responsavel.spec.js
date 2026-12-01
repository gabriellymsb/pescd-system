import { test, expect } from '../support/fixtures.js';
import { USERS, brDate } from '../support/data.js';
import {
  ResponsibleCloseOfferPage,
  ResponsibleDashboardPage,
  ResponsibleOfferDetailsPage,
  ResponsibleReviewPage,
} from '../pages/ProfessorPages.js';

// O responsável padrão dos cenários é o professor Alexandre Levada.
const RESPONSAVEL = USERS.levada;

test.describe('PR.01 — Responsável conclui o relatório do estágio', () => {
  test('conclui o relatório com parecer, frequência e nota (RN-1 a RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportApprovedBySupervisor(aluno); // supervisor: parecer, 88%, nota B
    await loginAs(RESPONSAVEL);
    const dashboard = new ResponsibleDashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.studentRow(s.offer.name, aluno.fullName)).toContainText('Relatório aprovado pelo supervisor');

    await dashboard.actionFor(s.offer.name, aluno.fullName, 'Concluir relatório').click();

    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await expect(page).toHaveURL(new RegExp(`/professor/responsavel/ofertas/${s.offer.id}/alunos/${aluno.userId}$`));
    await expect(review.heading).toHaveText(aluno.fullName);
    // Relatório do aluno e avaliação do supervisor, em leitura.
    await expect(review.infoCard('Relatório e avaliação do supervisor')).toContainText('90%');
    await expect(review.supervisorBox).toContainText('88%');
    await expect(review.supervisorBox).toContainText('Relatório adequado.');

    await review.concludeReport({ parecer: 'Aluno cumpriu o plano integralmente.', frequencia: 90, nota: 'A' });

    await review.expectSuccess('Relatório concluído.');
    await expect(review.statusBadge).toHaveText('Concluído pelo responsável');
    await expect(review.concludeReportButton).toHaveCount(0);
    await expect(review.historyCard).toContainText('Concluído pelo responsável');
  });

  test('parecer, frequência e nota são obrigatórios (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportApprovedBySupervisor(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    for (const label of ['Parecer', 'Frequência', 'Nota final']) {
      expect(await review.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
  });

  test('o formulário só existe com o status "Relatório aprovado pelo supervisor" (PC-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toReportSent(aluno); // ainda aguarda o supervisor
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    await expect(review.concludeReportButton).toHaveCount(0);
    await expect(review.statusBadge).toHaveText('Relatório enviado');
  });
});

test.describe('PR.02 — Responsável analisa a documentação de aulas', () => {
  test('analisa a documentação e conclui o aluno (RN-1 a RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const dashboard = new ResponsibleDashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.studentRow(s.offer.name, aluno.fullName)).toContainText('Documentação enviada');

    await dashboard.actionFor(s.offer.name, aluno.fullName, 'Analisar documentação').click();

    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await expect(review.heading).toHaveText(aluno.fullName);
    const doc = review.infoCard('Documentação comprobatória');
    await expect(doc).toContainText('Instituição E2E');
    await expect(doc).toContainText('60h');
    await expect(doc).toContainText('Disciplina E2E');

    await review.analyzeDocumentation({ parecer: 'Documentação comprova a experiência docente.', frequencia: 100, nota: 'A' });

    await review.expectSuccess('Documentação analisada e aprovada.');
    await expect(review.statusBadge).toHaveText('Concluído pelo responsável');
    await expect(review.analyzeDocumentationButton).toHaveCount(0);
    await expect(review.historyCard).toContainText('Concluído pelo responsável');
  });

  test('parecer, frequência e nota são obrigatórios (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    for (const label of ['Parecer', 'Frequência', 'Nota final']) {
      expect(await review.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
  });

  test('as notas disponíveis são A, B, C, D e E (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const review = new ResponsibleReviewPage(page, s.offer.id, aluno.userId);
    await review.goto();

    const values = await review.field('Nota final').locator('option').evaluateAll(
      (opts) => opts.map((o) => o.value).filter(Boolean),
    );
    expect(values).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  test('só o responsável pela oferta analisa a documentação', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.submitDocumentation(aluno);
    await loginAs(USERS.endo); // não é o responsável desta oferta
    await page.goto(`/professor/responsavel/ofertas/${s.offer.id}/alunos/${aluno.userId}`);

    await expect(page.locator('.alert-error')).toBeVisible();
    await expect(page.getByRole('button', { name: /Concluir análise/ })).toHaveCount(0);
  });
});

test.describe('PR.03 — Responsável encerra a oferta', () => {
  test('com todos os alunos concluídos, mostra o resumo e encerra com as lições aprendidas (RN-1 a RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const porRelatorio = await s.enrollStudent('PorRelatorio');
    const porDocumentacao = await s.enrollStudent('PorDoc');
    await s.toConcludedByReport(porRelatorio); // frequência 88, nota B
    await s.toConcludedByDocumentation(porDocumentacao); // frequência 100, nota A
    await loginAs(RESPONSAVEL);
    const dashboard = new ResponsibleDashboardPage(page);
    await dashboard.goto();

    await dashboard.closeOfferLink(s.offer.name).click();

    const close = new ResponsibleCloseOfferPage(page, s.offer.id);
    await expect(page).toHaveURL(new RegExp(`/professor/responsavel/ofertas/${s.offer.id}/encerrar$`));
    await expect(close.heading).toHaveText('Encerrar oferta');
    // Estatísticas: média de frequência, quantidade por créditos/documentação e por nota.
    await expect(close.summaryCard).toContainText(/94(\.0)?%/);
    await expect(close.summaryCard).toContainText(/Concluídos por documentação\s*1/);
    await expect(close.summaryCard).toContainText(/Concluídos por relatório\s*1/);
    await expect(close.summaryCard).toContainText('A: 1');
    await expect(close.summaryCard).toContainText('B: 1');
    // Dados de cada aluno: forma de conclusão, frequência e nota.
    await expect(close.row(porRelatorio.fullName, close.finalGradesCard)).toContainText('Relatório');
    await expect(close.row(porRelatorio.fullName, close.finalGradesCard)).toContainText('88%');
    await expect(close.row(porDocumentacao.fullName, close.finalGradesCard)).toContainText('Documentação');
    await expect(close.row(porDocumentacao.fullName, close.finalGradesCard)).toContainText('100%');

    await close.close('A turma teve bom aproveitamento; melhorar o prazo de envio dos planos.');

    await expect(page).toHaveURL(/\/professor\/responsavel$/);
    await expect(dashboard.offerCard(s.offer.name)).toContainText('Aguardando encerramento do secretário');
  });

  test('a oferta encerrada pelo responsável passa a aguardar o secretário (RN-4)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toConcludedByDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const close = new ResponsibleCloseOfferPage(page, s.offer.id);
    await close.goto();

    await close.close('Lições aprendidas.');

    await expect(page).toHaveURL(/\/professor\/responsavel$/);
    const details = new ResponsibleOfferDetailsPage(page, s.offer.id);
    await details.goto();
    await expect(details.infoCard).toContainText('Aguardando encerramento do secretário');
  });

  test('não encerra enquanto houver aluno que não concluiu (PC-2)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const concluido = await s.enrollStudent();
    await s.enrollStudent('Pendente'); // continua em "Não enviado"
    await s.toConcludedByDocumentation(concluido);
    await loginAs(RESPONSAVEL);
    const close = new ResponsibleCloseOfferPage(page, s.offer.id);
    await close.goto();
    await expect(page.getByText('a oferta ainda pode não estar pronta para encerramento')).toBeVisible();

    await close.close('Tentativa antecipada.');

    await close.expectError('Todos os alunos devem estar concluídos antes do encerramento.');
    await expect(page).toHaveURL(/\/encerrar$/);
  });

  test('as lições aprendidas são obrigatórias (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toConcludedByDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const close = new ResponsibleCloseOfferPage(page, s.offer.id);
    await close.goto();

    expect(await close.isRequired('Lições aprendidas')).toBe(true);
  });

  test('"Voltar" cancela o encerramento sem alterar a oferta (RN-3)', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.toConcludedByDocumentation(aluno);
    await loginAs(RESPONSAVEL);
    const close = new ResponsibleCloseOfferPage(page, s.offer.id);
    await close.goto();

    await page.getByRole('link', { name: 'Voltar' }).click();

    await expect(page).toHaveURL(/\/professor\/responsavel$/);
    const dashboard = new ResponsibleDashboardPage(page);
    await expect(dashboard.offerCard(s.offer.name)).toContainText('Em andamento');
  });
});

test.describe('PR.04 — Responsável acompanha as ofertas', () => {
  test('lista apenas as ofertas pelas quais é responsável, com seus alunos (PC-2, RN-1)', async ({ page, scenario, loginAs }) => {
    const minha = await scenario({ responsible: USERS.levada });
    const dePeloOutro = await scenario({ responsible: USERS.comin });
    const aluno = await minha.enrollStudent();
    await dePeloOutro.enrollStudent();
    await loginAs(USERS.levada);
    const dashboard = new ResponsibleDashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.heading).toHaveText('Professor responsável');
    await expect(dashboard.offerCard(minha.offer.name)).toContainText('Em andamento');
    await expect(dashboard.studentRow(minha.offer.name, aluno.fullName)).toContainText('Não enviado');
    await expect(dashboard.offerCard(dePeloOutro.offer.name)).toHaveCount(0);
  });

  test('"Ver oferta" mostra status, responsável, inscritos e a lista de alunos', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    await s.enrollStudent();
    await loginAs(RESPONSAVEL);
    const dashboard = new ResponsibleDashboardPage(page);
    await dashboard.goto();

    await dashboard.viewOfferLink(s.offer.name).click();

    const details = new ResponsibleOfferDetailsPage(page, s.offer.id);
    await expect(details.heading).toHaveText(s.offer.name);
    await expect(page.getByText(`${s.offer.semester} · ${brDate(s.offer.startDate)} – ${brDate(s.offer.endDate)}`)).toBeVisible();
    await expect(details.infoCard).toContainText('Em andamento');
    await expect(details.infoCard).toContainText(RESPONSAVEL.fullName);
    await expect(details.row(aluno.fullName)).toContainText('Não enviado');
    await expect(details.infoCard).toContainText(/Inscritos\s*2/);
  });

  test('busca alunos da oferta pelo nome', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    const ana = await s.enrollStudent('Ana');
    const bruno = await s.enrollStudent('Bruno');
    await loginAs(RESPONSAVEL);
    const details = new ResponsibleOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.search('Bruno');

    await expect(details.row(bruno.fullName)).toBeVisible();
    await expect(details.row(ana.fullName)).toHaveCount(0);
  });

  test('busca sem resultado informa que nenhum aluno foi encontrado', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    await s.enrollStudent();
    await loginAs(RESPONSAVEL);
    const details = new ResponsibleOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.search('zzzz-inexistente');

    await expect(page.getByText('Nenhum aluno encontrado.')).toBeVisible();
  });

  test('professor que não é o responsável não acessa a oferta', async ({ page, scenario, loginAs }) => {
    const s = await scenario();
    await loginAs(USERS.endo);
    await page.goto(`/professor/responsavel/ofertas/${s.offer.id}`);

    await expect(page.locator('.alert-error')).toBeVisible();
    await expect(page.getByRole('heading', { name: s.offer.name })).toHaveCount(0);
  });
});
