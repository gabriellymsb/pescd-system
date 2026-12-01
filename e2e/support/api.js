import { expect, request as playwrightRequest } from '@playwright/test';
import { USERS, isoDate, newStudent, pdfFile, uid } from './data.js';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

/**
 * Cliente da REST API usado SOMENTE para montar o cenário (arrange) dos testes.
 * A funcionalidade sob teste é sempre exercitada pela interface (Page Objects).
 */
export class ApiSession {
  constructor(ctx) {
    this.ctx = ctx;
  }

  static async login({ username, password }) {
    const ctx = await playwrightRequest.newContext({ baseURL: BASE_URL });
    const res = await ctx.post('/api/auth/login', { data: { username, password } });
    expect(res.ok(), `login de ${username} via API deve funcionar (status ${res.status()})`).toBeTruthy();
    return new ApiSession(ctx);
  }

  async dispose() {
    await this.ctx.dispose();
  }

  async parse(res, what) {
    const body = await res.text();
    expect(res.ok(), `${what} falhou: ${res.status()} ${body}`).toBeTruthy();
    return body ? JSON.parse(body) : null;
  }

  async get(url) {
    return this.parse(await this.ctx.get(url), `GET ${url}`);
  }

  async post(url, data) {
    return this.parse(await this.ctx.post(url, { data }), `POST ${url}`);
  }

  async postMultipart(url, multipart) {
    return this.parse(await this.ctx.post(url, { multipart }), `POST ${url}`);
  }
}

/** Retorna o id do professor (lista do BD) a partir do nome completo. */
async function professorId(api, listUrl, fullName) {
  const professors = await api.get(listUrl);
  const found = professors.find((p) => p.fullName === fullName);
  expect(found, `professor "${fullName}" deve existir no seed`).toBeTruthy();
  return found.id;
}

/**
 * Cenário de uma oferta, montado pela API. Permite levar os alunos até
 * qualquer ponto do workflow:
 *   NAO_ENVIADO -> PLANO_ENVIADO -> PLANO_APROVADO -> RELATORIO_ENVIADO
 *   -> RELATORIO_APROVADO_SUPERVISOR -> CONCLUIDO_RESPONSAVEL
 * ou NAO_ENVIADO -> DOCUMENTACAO_ENVIADA -> CONCLUIDO_RESPONSAVEL.
 */
export class Scenario {
  constructor({ secretary, offer, responsible, supervisor }) {
    this.secretary = secretary;
    this.offer = offer; // { id, name, semester }
    this.responsible = responsible; // entrada de USERS
    this.supervisor = supervisor; // entrada de USERS
  }

  /** Cria uma oferta nova (sem alunos) sob responsabilidade de `responsible`. */
  static async create({ responsible = USERS.levada, supervisor = USERS.naldi } = {}) {
    const secretary = await ApiSession.login(USERS.secretario);
    const name = `E2E Oferta ${uid()}`;
    const startDate = isoDate(-30);
    const endDate = isoDate(90);
    const created = await secretary.post('/api/secretary/offers', {
      name,
      semester: '2027/1',
      startDate,
      endDate,
      responsibleProfessorId: await professorId(
        secretary,
        '/api/secretary/offers/professors',
        responsible.fullName,
      ),
    });
    return new Scenario({
      secretary,
      offer: { id: created.id, name, semester: '2027/1', startDate, endDate },
      responsible,
      supervisor,
    });
  }

  /** Inscreve um aluno novo e único na oferta e devolve seus dados (com ids). */
  async enrollStudent(prefix = 'Aluno') {
    const student = newStudent(prefix);
    const details = await this.secretary.post(`/api/secretary/offers/${this.offer.id}/students`, {
      fullName: student.fullName,
      email: student.email,
      ra: student.ra,
    });
    const row = details.students.find((s) => s.student.email === student.email);
    expect(row, 'aluno recém-inscrito deve aparecer na oferta').toBeTruthy();
    return {
      ...student,
      username: student.email,
      password: student.ra,
      enrollmentId: row.enrollmentId,
      userId: row.student.id,
      role: 'ALUNO',
    };
  }

  /** Executa `fn` com uma sessão de API autenticada como `user`. */
  async as(user, fn) {
    const api = await ApiSession.login(user);
    try {
      return await fn(api);
    } finally {
      await api.dispose();
    }
  }

  /** AL.02 pela API: aluno envia o plano indicando o supervisor do cenário. */
  submitPlan(student) {
    return this.as(student, async (api) => {
      const supervisorId = await professorId(api, '/api/aluno/ofertas/professors', this.supervisor.fullName);
      await api.postMultipart(`/api/aluno/ofertas/${student.enrollmentId}/plano`, {
        disciplineCode: 'E2E-101',
        disciplineName: 'Disciplina E2E',
        disciplineCourse: 'Curso E2E',
        supervisorId: String(supervisorId),
        file: pdfFile('plano.pdf'),
      });
    });
  }

  /** AL.03 pela API. */
  submitDocumentation(student) {
    return this.as(student, (api) =>
      api.postMultipart(`/api/aluno/ofertas/${student.enrollmentId}/documentacao`, {
        institutionName: 'Instituição E2E',
        disciplineName: 'Disciplina E2E',
        disciplineCourse: 'Curso E2E',
        workloadHours: '60',
        file: pdfFile('documentacao.pdf'),
      }));
  }

  /** AL.04 pela API (exige plano aprovado). */
  submitReport(student, frequency = 90) {
    return this.as(student, (api) =>
      api.postMultipart(`/api/aluno/ofertas/${student.enrollmentId}/relatorio`, {
        frequency: String(frequency),
        file: pdfFile('relatorio.pdf'),
      }));
  }

  /** PS.02 pela API. */
  approvePlan(student, parecer = 'Plano adequado.') {
    return this.as(this.supervisor, (api) =>
      api.post(
        `/api/professor/supervisor/offers/${this.offer.id}/students/${student.userId}/work-plan/approve`,
        { parecer },
      ));
  }

  /** PS.03 pela API. */
  approveReport(student, { parecer = 'Relatório adequado.', frequencia = 88, notaSugestao = 'B' } = {}) {
    return this.as(this.supervisor, (api) =>
      api.post(
        `/api/professor/supervisor/offers/${this.offer.id}/students/${student.userId}/report/approve`,
        { parecer, frequencia, notaSugestao },
      ));
  }

  /** PR.01 pela API. */
  concludeReport(student, { parecer = 'Concluído.', frequencia = 88, nota = 'B' } = {}) {
    return this.as(this.responsible, (api) =>
      api.post(
        `/api/professor/responsavel/offers/${this.offer.id}/students/${student.userId}/report/conclude`,
        { parecer, frequencia, nota },
      ));
  }

  /** PR.02 pela API. */
  analyzeDocumentation(student, { parecer = 'Documentação aceita.', frequencia = 100, nota = 'A' } = {}) {
    return this.as(this.responsible, (api) =>
      api.post(
        `/api/professor/responsavel/offers/${this.offer.id}/students/${student.userId}/documentation/analyze`,
        { parecer, frequencia, nota },
      ));
  }

  /** PR.03 pela API. */
  responsibleCloseOffer(lessonsLearned = 'Lições aprendidas do cenário E2E.') {
    return this.as(this.responsible, (api) =>
      api.post(`/api/professor/responsavel/offers/${this.offer.id}/close`, { lessonsLearned }));
  }

  // Atalhos que levam um aluno até um status do workflow ----------------------

  async toPlanApproved(student) {
    await this.submitPlan(student);
    await this.approvePlan(student);
  }

  async toReportSent(student) {
    await this.toPlanApproved(student);
    await this.submitReport(student);
  }

  async toReportApprovedBySupervisor(student) {
    await this.toReportSent(student);
    await this.approveReport(student);
  }

  async toConcludedByReport(student) {
    await this.toReportApprovedBySupervisor(student);
    await this.concludeReport(student);
  }

  async toConcludedByDocumentation(student) {
    await this.submitDocumentation(student);
    await this.analyzeDocumentation(student);
  }

  async dispose() {
    await this.secretary.dispose();
  }
}
