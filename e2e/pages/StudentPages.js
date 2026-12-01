import { BasePage } from './BasePage.js';

/** AL.01 — lista das ofertas do aluno. */
export class StudentOffersPage extends BasePage {
  get path() {
    return '/aluno/ofertas';
  }

  offerRow(name) {
    return this.row(name);
  }

  async open(name) {
    await this.offerRow(name).getByRole('link', { name: 'Abrir' }).click();
  }
}

/** AL.01 — detalhes da inscrição: status, envios feitos e histórico. */
export class StudentOfferDetailsPage extends BasePage {
  constructor(page, enrollmentId) {
    super(page);
    this.enrollmentId = enrollmentId;
    this.statusBadge = page.locator('.badge').first();
    this.sendPlanLink = page.getByRole('link', { name: /Enviar plano/ });
    this.sendDocumentationLink = page.getByRole('link', { name: /Enviar documentação/ });
    this.sendReportLink = page.getByRole('link', { name: /Enviar relatório/ });
    this.historyCard = page.locator('.card').filter({ hasText: 'Histórico de status' });
  }

  get path() {
    return `/aluno/ofertas/${this.enrollmentId}`;
  }

  /** Card de um envio ("Plano de trabalho", "Documentação comprobatória", "Relatório final"). */
  fileCard(title) {
    return this.page.locator('.card').filter({ has: this.page.getByRole('heading', { name: title }) });
  }
}

/** Base dos formulários de envio de PDF do aluno. */
class UploadFormPage extends BasePage {
  constructor(page, enrollmentId) {
    super(page);
    this.enrollmentId = enrollmentId;
    this.fileInput = page.locator('input[type=file]');
  }

  async attach(file) {
    await this.fileInput.setInputFiles(file);
  }
}

/** AL.02 — envio do plano de trabalho. */
export class WorkPlanFormPage extends UploadFormPage {
  constructor(page, enrollmentId) {
    super(page, enrollmentId);
    this.submitButton = page.getByRole('button', { name: /Enviar plano|Enviando/ });
  }

  get path() {
    return `/aluno/ofertas/${this.enrollmentId}/plano`;
  }

  get supervisorOptions() {
    return this.field('Professor supervisor').locator('option');
  }

  async fill({ code, name, course, supervisor, file }) {
    if (code !== undefined) await this.field('Código da disciplina').fill(code);
    if (name !== undefined) await this.field('Nome da disciplina').fill(name);
    if (course !== undefined) await this.field('Curso da disciplina').fill(course);
    if (supervisor !== undefined) await this.field('Professor supervisor').selectOption({ label: supervisor });
    if (file) await this.attach(file);
  }

  async submit() {
    await this.submitButton.click();
  }
}

/** AL.03 — envio da documentação comprobatória. */
export class DocumentationFormPage extends UploadFormPage {
  constructor(page, enrollmentId) {
    super(page, enrollmentId);
    this.submitButton = page.getByRole('button', { name: /Enviar documentação|Enviando/ });
  }

  get path() {
    return `/aluno/ofertas/${this.enrollmentId}/documentacao`;
  }

  async fill({ institution, name, course, hours, file }) {
    if (institution !== undefined) await this.field('Instituição').fill(institution);
    if (name !== undefined) await this.field('Nome da disciplina').fill(name);
    if (course !== undefined) await this.field('Curso da disciplina').fill(course);
    if (hours !== undefined) await this.field('Carga horária').fill(String(hours));
    if (file) await this.attach(file);
  }

  async submit() {
    await this.submitButton.click();
  }
}

/** AL.04 — envio do relatório final. */
export class ReportFormPage extends UploadFormPage {
  constructor(page, enrollmentId) {
    super(page, enrollmentId);
    this.submitButton = page.getByRole('button', { name: /Enviar relatório|Enviando/ });
    this.approvedPlanCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Plano de trabalho aprovado' }) });
  }

  get path() {
    return `/aluno/ofertas/${this.enrollmentId}/relatorio`;
  }

  async fill({ frequency, file }) {
    if (frequency !== undefined) await this.field('Frequência (%)').fill(String(frequency));
    if (file) await this.attach(file);
  }

  async submit() {
    await this.submitButton.click();
  }
}
