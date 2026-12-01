import { BasePage } from './BasePage.js';

/**
 * Dashboard do professor (PS.01 supervisor / PR.04 responsável): uma lista de
 * cartões, um por oferta, cada um com a tabela de seus alunos.
 */
class OffersWithStudentsPage extends BasePage {
  /** Cartão da oferta pelo nome. */
  offerCard(offerName) {
    return this.page.locator('.card').filter({
      has: this.page.getByRole('heading', { name: offerName, exact: true }),
    });
  }

  studentRow(offerName, studentName) {
    return this.row(studentName, this.offerCard(offerName));
  }

  /** Botão/link de ação contextual do aluno (ex.: "Aprovar plano"). */
  actionFor(offerName, studentName, actionName) {
    return this.studentRow(offerName, studentName).getByRole('link', { name: actionName });
  }
}

/** PS.01 — ofertas e alunos sob supervisão. */
export class SupervisorDashboardPage extends OffersWithStudentsPage {
  get path() {
    return '/professor/supervisor';
  }
}

/** PR.04 — ofertas pelas quais o professor é responsável. */
export class ResponsibleDashboardPage extends OffersWithStudentsPage {
  get path() {
    return '/professor/responsavel';
  }

  viewOfferLink(offerName) {
    return this.offerCard(offerName).getByRole('link', { name: 'Ver oferta' });
  }

  closeOfferLink(offerName) {
    return this.offerCard(offerName).getByRole('link', { name: 'Encerrar oferta' });
  }
}

/** Base das telas de revisão de um aluno (supervisor/responsável). */
class ReviewPage extends BasePage {
  constructor(page) {
    super(page);
    this.statusBadge = page.locator('.page-header .badge');
    this.historyCard = page.locator('.card').filter({ hasText: 'Histórico de status' });
    this.timelineItems = this.historyCard.locator('.timeline li');
  }

  /** Cartão de dados somente-leitura (ex.: "Plano de trabalho (enviado pelo aluno)"). */
  infoCard(title) {
    return this.page.locator('.card').filter({ hasText: title });
  }
}

/** PS.02 (aprovar plano) e PS.03 (aprovar relatório). */
export class SupervisorReviewPage extends ReviewPage {
  constructor(page, offerId, studentId) {
    super(page);
    this.offerId = offerId;
    this.studentId = studentId;
    this.approvePlanButton = page.getByRole('button', { name: /Aprovar plano/ });
    this.approveReportButton = page.getByRole('button', { name: /Aprovar relatório/ });
  }

  get path() {
    return `/professor/supervisor/ofertas/${this.offerId}/alunos/${this.studentId}`;
  }

  async approvePlan(parecer) {
    await this.field('Parecer').fill(parecer);
    await this.approvePlanButton.click();
  }

  async approveReport({ parecer, frequencia, nota }) {
    await this.field('Parecer').fill(parecer);
    if (frequencia !== undefined) await this.field('Frequência confirmada').fill(String(frequencia));
    await this.field('Sugestão de nota').selectOption(nota);
    await this.approveReportButton.click();
  }
}

/** PR.01 (concluir relatório) e PR.02 (analisar documentação). */
export class ResponsibleReviewPage extends ReviewPage {
  constructor(page, offerId, studentId) {
    super(page);
    this.offerId = offerId;
    this.studentId = studentId;
    this.concludeReportButton = page.getByRole('button', { name: /Concluir relatório/ });
    this.analyzeDocumentationButton = page.getByRole('button', { name: /Concluir análise/ });
    this.supervisorBox = page.locator('.supervisor-box');
    // Mud4 — devolver a documentação ao aluno
    this.returnDocumentationButton = page.getByRole('button', { name: /Devolver ao aluno/ });
  }

  get path() {
    return `/professor/responsavel/ofertas/${this.offerId}/alunos/${this.studentId}`;
  }

  async returnDocumentation(parecer) {
    await this.field('Parecer da devolução').fill(parecer);
    await this.returnDocumentationButton.click();
  }

  async fillReview({ parecer, frequencia, nota }) {
    await this.field('Parecer').fill(parecer);
    await this.field('Frequência').fill(String(frequencia));
    await this.field('Nota final').selectOption(nota);
  }

  async concludeReport(review) {
    await this.fillReview(review);
    await this.concludeReportButton.click();
  }

  async analyzeDocumentation(review) {
    await this.fillReview(review);
    await this.analyzeDocumentationButton.click();
  }
}

/** PR.04 — acompanhamento de uma oferta (busca de alunos por nome). */
export class ResponsibleOfferDetailsPage extends BasePage {
  constructor(page, offerId) {
    super(page);
    this.offerId = offerId;
    this.searchInput = page.getByPlaceholder('Buscar aluno pelo nome');
    this.searchButton = page.getByRole('button', { name: 'Buscar' });
    this.infoCard = page.locator('.card').filter({ hasText: 'Informações da oferta' });
  }

  get path() {
    return `/professor/responsavel/ofertas/${this.offerId}`;
  }

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }
}

/** PR.03 — encerramento da oferta pelo responsável. */
export class ResponsibleCloseOfferPage extends BasePage {
  constructor(page, offerId) {
    super(page);
    this.offerId = offerId;
    this.summaryCard = page.locator('.card').filter({ hasText: 'Frequência média' });
    this.finalGradesCard = page.locator('.card').filter({ hasText: 'Notas finais dos alunos' });
    this.submitButton = page.getByRole('button', { name: 'Encerrar oferta' });
  }

  get path() {
    return `/professor/responsavel/ofertas/${this.offerId}/encerrar`;
  }

  async close(lessonsLearned) {
    await this.field('Lições aprendidas').fill(lessonsLearned);
    await this.submitButton.click();
  }
}
