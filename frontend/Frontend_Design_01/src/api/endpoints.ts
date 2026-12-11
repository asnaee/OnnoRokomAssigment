import { request } from './client';
import type {
  Branch,
  BranchDueReport,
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

// #1, #2
export const createBranch = (name: string) => request<Branch>('POST', '/branches', { body: { name } });
export const listBranches = () => request<Branch[]>('GET', '/branches');

// #3, #4
export const createProgram = (body: CreateProgramRequest) => request<Program>('POST', '/programs', { body });
export const listPrograms = () => request<Program[]>('GET', '/programs');

// #5
export const updateCourseFee = (courseId: string, fee: number) =>
  request<Course>('PATCH', `/courses/${courseId}`, { body: { fee } });

// #6, #7, #8
export const createStudent = (body: CreateStudentRequest) => request<StudentDetail>('POST', '/students', { body });
export const listStudents = (search: string, branchId: string) =>
  request<StudentSummary[]>('GET', '/students', { query: { search: search.trim(), branchId } });
export const getStudent = (studentId: string) => request<StudentDetail>('GET', `/students/${studentId}`);

// #9
export const takePayment = (studentId: string, body: CreatePaymentRequest, idemKey: string) =>
  request<PaymentCreated>('POST', `/students/${studentId}/payments`, { body, idemKey });

// #10
export const reversePayment = (paymentId: string, reason: string, idemKey: string) =>
  request<ReversalResult>('POST', `/payments/${paymentId}/reversal`, { body: { reason }, idemKey });

// #11
export const getCollections = (branchId: string, date: string) =>
  request<CollectionReport>('GET', `/branches/${branchId}/collections`, { query: { date } });

// bonus: due report
export const getDueReport = (branchId: string) =>
  request<BranchDueReport>('GET', `/branches/${branchId}/due-report`);
