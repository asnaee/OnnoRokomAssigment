// Backend DTO-র হুবহু TypeScript রূপ (JSON camelCase)

export interface Branch {
  id: string;
  code: string;
  name: string;
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  fee: number;
}

export interface Program {
  id: string;
  name: string;
  createdAt: string;
  courses: Course[];
}

export interface CreateProgramRequest {
  name: string;
  courses: { name: string; fee: number }[];
}

export interface CreateStudentRequest {
  name: string;
  mobile: string;
  branchId: string;
  programId: string;
  courseIds: string[];
  discountPercent: number;
}

export interface StudentSummary {
  id: string;
  name: string;
  mobile: string;
  branchId: string;
  branchName: string;
  programId: string;
  programName: string;
  totalFee: number;
  discountPercent: number;
  discountAmount: number;
  totalPayable: number;
  totalPaid: number;
  due: number;
  createdAt: string;
}

export interface StudentCourse {
  courseId: string;
  courseName: string;
  fee: number;
  discount: number;
  payable: number;
}

export interface Reversal {
  id: string;
  reason: string;
  reversedAt: string;
}

export interface Payment {
  id: string;
  receiptNo: string;
  branchId: string;
  branchName: string;
  amount: number;
  receivedAt: string;
  createdAt: string;
  isReversed: boolean;
  reversal: Reversal | null;
}

export interface StudentDetail extends StudentSummary {
  courses: StudentCourse[];
  payments: Payment[];
}

export interface CreatePaymentRequest {
  amount: number;
  branchId: string;
  receivedAt?: string;
}

export interface PaymentCreated {
  id: string;
  receiptNo: string;
  studentId: string;
  branchId: string;
  branchName: string;
  amount: number;
  receivedAt: string;
  createdAt: string;
  totalPayable: number;
  totalPaid: number;
  due: number;
}

export interface ReversalResult {
  reversalId: string;
  paymentId: string;
  receiptNo: string;
  studentId: string;
  amount: number;
  reason: string;
  reversedAt: string;
  totalPayable: number;
  totalPaid: number;
  due: number;
}

export interface CollectionItem {
  paymentId: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  amount: number;
  receivedAt: string;
  isReversed: boolean;
}

export interface ReversalItem {
  reversalId: string;
  paymentId: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  amount: number;
  reason: string;
  reversedAt: string;
  paymentReceivedAt: string;
}

export interface CollectionReport {
  branchId: string;
  branchCode: string;
  branchName: string;
  date: string;
  paymentCount: number;
  totalCollected: number;
  reversalCount: number;
  totalReversed: number;
  netCollection: number;
  payments: CollectionItem[];
  reversals: ReversalItem[];
}

export interface ProgramDue {
  programId: string;
  programName: string;
  studentCount: number;
  studentsWithDue: number;
  totalPayable: number;
  totalPaid: number;
  totalDue: number;
}

export interface BranchDueReport {
  branchId: string;
  branchCode: string;
  branchName: string;
  studentCount: number;
  totalPayable: number;
  totalPaid: number;
  totalDue: number;
  programs: ProgramDue[];
}
