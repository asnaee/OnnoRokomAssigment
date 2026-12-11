import { request } from './client';
import type {
  Branch,
  BranchDueReportDto,
  CollectionReport,
  Course,
  CreatePaymentRequest,
  CreateProgramRequest,
  CreateStudentRequest,
  PaymentCreated,
  Program,
  ReversalResult,
  StudentDetail,
  StudentSummary,
} from './types';

// #1 POST /branches
export const createBranch = (name: string) =>
  request<Branch>('POST', '/branches', { body: { name } });

// #2 GET /branches
export const listBranches = () =>
  request<Branch[]>('GET', '/branches');

// #3 POST /programs
export const createProgram = (body: CreateProgramRequest) =>
  request<Program>('POST', '/programs', { body });

// #4 GET /programs
export const listPrograms = () =>
  request<Program[]>('GET', '/programs');

// #5 PATCH /courses/{courseId}
export const updateCourseFee = (courseId: string, fee: number) =>
  request<Course>('PATCH', `/courses/${courseId}`, { body: { fee } });

// #6 POST /students
export const createStudent = (body: CreateStudentRequest) =>
  request<StudentDetail>('POST', '/students', { body });

// #7 GET /students
export const listStudents = (search?: string, branchId?: string) =>
  request<StudentSummary[]>('GET', '/students', { query: { search, branchId } });

// #8 GET /students/{studentId}
export const getStudentDetail = (studentId: string) =>
  request<StudentDetail>('GET', `/students/${studentId}`);

// #9 POST /students/{studentId}/payments
export const createPayment = (
  studentId: string,
  body: CreatePaymentRequest,
  idemKey?: string
) =>
  request<PaymentCreated>('POST', `/students/${studentId}/payments`, {
    body,
    idemKey,
  });

// #10 POST /payments/{paymentId}/reversal
export const reversePayment = (
  paymentId: string,
  reason: string,
  idemKey?: string
) =>
  request<ReversalResult>('POST', `/payments/${paymentId}/reversal`, {
    body: { reason },
    idemKey,
  });

// #11 GET /branches/{branchId}/collections?date=YYYY-MM-DD
export const getCollections = (branchId: string, date?: string) =>
  request<CollectionReport>('GET', `/branches/${branchId}/collections`, {
    query: { date },
  });

// #12 GET /branches/{branchId}/due-report (A6 Bonus)
export const getBranchDueReport = (branchId: string) =>
  request<BranchDueReportDto>('GET', `/branches/${branchId}/due-report`);
