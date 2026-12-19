export enum JobType {
  AI_RECOMMEND = 'AI_RECOMMEND',
  RECEIPT_GEN = 'RECEIPT_GEN',
  ORDER_NOTIFICATION = 'ORDER_NOTIFICATION',
}

export enum JobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface JobRecord {
  id: string;
  type: JobType;
  status: JobStatus;
  ownerId: string;
  resultJson: Record<string, unknown> | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}