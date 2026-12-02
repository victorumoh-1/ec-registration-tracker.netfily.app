/**
 * Core Domain Types for EC Registration Performance & Attribution System
 */

export type UserRole = 'ec' | 'team_lead' | 'leadership' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  teamId?: string;
  teamName?: string;
  teamLeadId?: string;
  teamLeadName?: string;
  title: string;
  status: 'active' | 'inactive' | 'pending_approval';
  avatarUrl?: string;
  phone?: string;
  eligibleStudentsBaseline: number; // Denominator for true conversion rate
  hireDate: string;
  createdAt: string;
}

export interface AccountRequest {
  id: string;
  userId: string;
  name: string;
  email: string;
  requestedRole: UserRole;
  requestedTeamId?: string;
  requestedTeamName?: string;
  title: string;
  phone?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  approverEmail: string; // 'uduakumoh77592@gmail.com'
  rejectionReason?: string;
  emailDeliveryStatus?: 'sent' | 'not_configured' | 'failed';
  emailDeliveryError?: string;
}

export interface Team {
  id: string;
  name: string;
  code: string;
  description: string;
  teamLeadId: string;
  teamLeadName: string;
  active: boolean;
  createdAt: string;
}

export type WindowStatus = 'upcoming' | 'active' | 'closed';

export interface RegistrationWindow {
  id: string;
  name: string;
  academicTerm: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  submissionDeadline: string; // YYYY-MM-DD
  status: WindowStatus;
  notes?: string;
  createdAt: string;
}

export type OutreachChannel = string;

export type SubmissionStatus = 'pending' | 'verified' | 'rejected';

export type AttributionType = 'first_touch' | 'final_touch' | 'manual_override';

export interface CustomFieldDefinition {
  id: string;
  label: string;
  type: 'text' | 'select';
  required: boolean;
  options?: string[];
}

export interface StudentSubmission {
  id: string;
  studentName: string;
  studentIdNumber: string;
  registrationWindowId: string;
  registrationWindowName: string;
  studentRegistrationDate: string;
  outreachDate: string;
  outreachChannel: OutreachChannel;
  assistanceDescription: string;
  additionalNotes?: string;
  customFieldValues?: Record<string, string>;
  
  // Counselor & Team Association at submission time
  ecId: string;
  ecName: string;
  ecEmail: string;
  teamId: string;
  teamName: string;
  teamLeadId: string;
  teamLeadName: string;
  submissionDate: string; // ISO
  
  // Verification details
  status: SubmissionStatus;
  reviewerId?: string;
  reviewerName?: string;
  reviewerComments?: string;
  reviewedAt?: string;
  
  // Duplicate detection & multi-touch tracking
  isDuplicate: boolean;
  duplicateOfId?: string;
  
  // Primary attribution assigned
  primaryAttributedEcId: string;
  primaryAttributedEcName: string;
  primaryAttributedTeamId: string;
  primaryAttributedTeamName: string;
  attributionType: AttributionType;
  
  // Multi-touch reference
  firstTouchEcId?: string;
  firstTouchEcName?: string;
  firstTouchDate?: string;
  finalTouchEcId?: string;
  finalTouchEcName?: string;
  finalTouchDate?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string; // ISO
  userId: string;
  userName: string;
  userRole: UserRole;
  action: 
    | 'CREATE_SUBMISSION'
    | 'UPDATE_SUBMISSION'
    | 'VERIFY_SUBMISSION'
    | 'REJECT_SUBMISSION'
    | 'OVERRIDE_ATTRIBUTION'
    | 'USER_CREATED'
    | 'USER_UPDATED'
    | 'USER_DEACTIVATED'
    | 'TEAM_ASSIGNED'
    | 'WINDOW_CREATED'
    | 'WINDOW_UPDATED'
    | 'IMPORT_OFFICIAL_REGISTRATIONS'
    | 'SETTINGS_UPDATED';
  entityType: 'submission' | 'user' | 'team' | 'window' | 'attribution' | 'import' | 'settings';
  entityId: string;
  details: string;
}

export interface AppNotification {
  id: string;
  recipientUserId: string; // specific user ID or 'all' | 'leadership' | 'team_lead'
  title: string;
  message: string;
  type: 'submission' | 'verification' | 'rejection' | 'deadline' | 'review' | 'system';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface OfficialRegistration {
  id: string;
  studentIdNumber: string;
  studentName: string;
  academicTerm: string;
  officialRegistrationDate: string;
  credits: number;
  program: string;
  status: string;
}

export interface ReconciliationReport {
  id: string;
  reconciledAt: string;
  academicTerm: string;
  totalOfficial: number;
  totalSubmissions: number;
  matchedVerified: number;
  matchedPending: number;
  unmatchedSubmissions: number;
  unattributedOfficial: number;
  duplicateOfficial: number;
  matchRate: number;
  items: Array<{
    studentId: string;
    studentName: string;
    sisStatus: 'Enrolled' | 'Not in SIS';
    ecSubmissionStatus: 'None' | 'Pending' | 'Verified' | 'Rejected';
    matchedEcName?: string;
    matchedTeamName?: string;
    reconciliationCategory: 'Confirmed Match' | 'Unmatched EC Claim' | 'Unattributed SIS Reg' | 'Pending Verification';
    notes?: string;
  }>;
}

export interface SystemSettings {
  primaryAttributionRule: 'first_touch' | 'final_touch';
  allowHistoricalSubmissions: boolean;
  requireReviewerCommentOnReject: boolean;
  strictDuplicatePrevention: boolean;
  departmentName: string;
  portalDisplayName: string;
  approverEmail: string;
  autoVerifySubmissions: boolean;
  allowEcSubmissionsToAllBlocks: boolean;
  requireAdditionalNotes: boolean;
  defaultCaseloadBaseline: number;
  outreachChannels: string[];
  showConversionRates: boolean;
  showChannelBreakdown: boolean;
  customFields: CustomFieldDefinition[];
}

export interface ECPerformanceStat {
  rank: number;
  ecId: string;
  ecName: string;
  teamId: string;
  teamName: string;
  teamLeadName: string;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalSubmissions: number;
  contributionPct: number;
  lastSubmissionDate?: string;
  conversionRate?: number;
  eligibleBaseline: number;
}

export interface TeamPerformanceStat {
  teamId: string;
  teamName: string;
  teamLeadId: string;
  teamLeadName: string;
  ecCount: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  avgRegistrationsPerEc: number;
  teamContributionPct: number;
}
