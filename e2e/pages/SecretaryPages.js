import { BasePage } from './BasePage.js';

/** S.03 — lista de ofertas do secretário. */
export class SecretaryOffersPage extends BasePage {
  constructor(page) {
    super(page);
    this.newOfferLink = page.getByRole('link', { name: 'Nova oferta' });
  }

  get path() {
    return '/secretaria/ofertas';
  }

  offerRow(name) {
    return this.row(name);
  }

  async openDetails(name) {
    await this.offerRow(name).getByRole('link', { name: 'Detalhes' }).click();
  }
}

/** S.01 — formulário de criação de oferta. */
export class OfferFormPage extends BasePage {
  constructor(page) {
    super(page);
    this.submitButton = page.getByRole('button', { name: /Criar oferta|Salvando/ });
  }

  get path() {
    return '/secretaria/ofertas/nova';
  }

  /** Opções do select de professor (lista vinda do BD). */
  get professorOptions() {
    return this.field('Professor responsável').locator('option');
  }

  /**
   * @param {{name?: string, semester?: string, startDate?: string, endDate?: string, professor?: string}} data
   */
  async fillForm({ name, semester, startDate, endDate, professor }) {
    if (name !== undefined) await this.field('Nome (opcional)').fill(name);
    if (semester !== undefined) await this.field('Semestre').fill(semester);
    if (startDate !== undefined) await this.field('Início').fill(startDate);
    if (endDate !== undefined) await this.field('Fim').fill(endDate);
    if (professor !== undefined) await this.field('Professor responsável').selectOption({ label: professor });
  }

  async submit() {
    await this.submitButton.click();
  }
}

/** S.02 / S.03 / S.04 — detalhes de uma oferta (alunos, inscrição, CSV, encerramento). */
export class SecretaryOfferDetailsPage extends BasePage {
  constructor(page, offerId) {
    super(page);
    this.offerId = offerId;
    this.statusBadge = page.locator('.badge').first();
    this.closeButton = page.getByRole('button', { name: 'Encerrar oferta' });
    this.emptyStudents = page.getByText('Nenhum aluno inscrito ainda.');
    this.studentsTitle = page.getByRole('heading', { name: /Alunos inscritos/ });
    this.csvInput = page.locator('input[type=file]');
    this.importButton = page.getByRole('button', { name: 'Importar' });
    this.addStudentButton = page.getByRole('button', { name: 'Adicionar' });
  }

  get path() {
    return `/secretaria/ofertas/${this.offerId}`;
  }

  studentRow(text) {
    return this.row(text);
  }

  async addStudent({ fullName, email, ra }) {
    await this.field('Nome completo').fill(fullName);
    await this.field('E-mail').fill(email);
    await this.field('RA').fill(ra);
    await this.addStudentButton.click();
  }

  /** Envia um CSV (RA,NOME_COMPLETO,EMAIL) a partir de texto em memória. */
  async importCsv(content, name = 'alunos.csv') {
    await this.csvInput.setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content, 'utf-8') });
    await this.importButton.click();
  }

  async openStudentDetails(text) {
    await this.studentRow(text).getByRole('link', { name: 'Ver detalhes' }).click();
  }

  async close() {
    await this.closeButton.click();
  }
}

/** S.03 RN-3 — detalhes do aluno na oferta, com o histórico de status. */
export class SecretaryStudentDetailsPage extends BasePage {
  constructor(page) {
    super(page);
    this.infoCard = page.locator('.card').filter({ hasText: 'Informações do aluno' });
    this.historyCard = page.locator('.card').filter({ hasText: 'Histórico de status' });
  }

  get historyRows() {
    return this.historyCard.locator('tbody tr');
  }
}
