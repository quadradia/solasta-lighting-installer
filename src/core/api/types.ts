/**
 * Shapes of the Solasta API's api/me endpoints (quadradia/solasta-lighting-est-api,
 * Solasta.Business/Models/WRK). Keep them in step with the API's DTOs.
 * Dates come as ISO strings; `workDate`-style dates (no offset) are yyyy-MM-ddT00:00:00.
 */

export type JobStatus = 'Scheduled' | 'InProgress' | 'Completed' | 'Canceled'
export type JobPhase = 'PreWire' | 'Install' | 'Service'
export type CrewRole = 'Lead' | 'Installer' | 'Helper'
export type DayOutcome = 'Full' | 'Partial' | 'NoShow'
export type WorkLogStatus = 'Submitted' | 'Approved' | 'Held' | 'Rejected'
export type AgreementKind = 'InstallPerFoot' | 'InstallPerJob' | 'InstallHourly' | 'SalesCommission'
export type EarningKind = 'InstallPay' | 'CommissionDeposit' | 'CommissionFinal' | 'Bonus' | 'Adjustment' | 'Chargeback'
export type EarningStatus = 'Pending' | 'Approved' | 'Paid' | 'Void'
export type PayoutStatus = 'Draft' | 'Paid' | 'Void'

export interface EarningSummary {
  teamMemberProxy: string
  teamMemberName: string
  pending: number
  payableNow: number
  payableLater: number
  paid: number
}

export interface MyAgreement {
  proxy: string
  title: string
  agreementKind: AgreementKind
  rate?: number | null
  bonusPercent?: number | null
  aboveRetailPercent?: number | null
  paySchedule: string
  effectiveFrom: string
  effectiveTo?: string | null
  isDefault: boolean
  signedDate?: string | null
}

export interface MyProfile {
  teamMemberProxy: string
  firstName: string
  lastName: string
  email?: string | null
  phoneMobile?: string | null
  workerType: string
  companyName?: string | null
  isInstaller: boolean
  isSalesRep: boolean
  isCrewLead: boolean
  isHelper: boolean
  agreements: MyAgreement[]
  earnings: EarningSummary
}

export interface InstallJobCrew {
  id: number
  teamMemberProxy: string
  teamMemberName: string
  crewRole: CrewRole
  /** Blank for crewmates: only your own pay terms are shown. */
  agreementProxy?: string | null
  agreementKind?: AgreementKind | null
  rate?: number | null
  paySchedule?: string | null
  jobAmount?: number | null
  plannedDays?: number | null
  dailyAmount?: number | null
  splitPercent?: number | null
  notes?: string | null
}

export interface InstallJob {
  proxy: string
  leadId: number
  leadName?: string | null
  quoteProxy?: string | null
  quoteNumber?: string | null
  customerId?: number | null
  invoiceProxy?: string | null
  invoiceNumber?: string | null
  appointmentProxy?: string | null
  phase: JobPhase
  status: JobStatus
  scheduledStart?: string | null
  plannedDays?: number | null
  startedDate?: string | null
  completedDate?: string | null
  plannedFeet?: number | null
  installedFeet?: number | null
  crewNotes?: string | null
  crew: InstallJobCrew[]
  workLogCounts: Record<string, number>
  version?: string | null
  modifiedDate: string
}

export interface JobSite {
  customerName?: string | null
  phone?: string | null
  streetAddress?: string | null
  streetAddress2?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  isNewConstruction: boolean
  builderName?: string | null
  subdivision?: string | null
  lotNumber?: string | null
}

export interface WorkLog {
  proxy: string
  installJobProxy: string
  leadId: number
  leadName?: string | null
  crewId: number
  teamMemberProxy: string
  teamMemberName: string
  crewRole?: CrewRole | null
  agreementKind?: AgreementKind | null
  workDate: string
  hours?: number | null
  feetInstalled?: number | null
  dayOutcome: DayOutcome
  notes?: string | null
  status: WorkLogStatus
  reviewedDate?: string | null
  reviewNotes?: string | null
  agreedAmount?: number | null
  version?: string | null
  modifiedDate: string
}

export interface MyJob {
  job: InstallJob
  myCrewId: number
  myCrewRole: CrewRole
  /** True for the job's crew Lead, who can log days for the rest of the crew. */
  canLogForCrew: boolean
  site: JobSite
  /** Only on GET api/me/jobs/{proxy}. */
  workLogs?: WorkLog[] | null
}

/** Body of POST api/me/jobs/{proxy}/work-logs and PUT api/me/work-logs/{proxy}. */
export interface SaveWorkLog {
  /** Leave out to log your own day. Only the crew Lead may name another crew row. */
  crewId?: number | null
  /** yyyy-MM-dd, the local work day. */
  workDate?: string | null
  hours?: number | null
  feetInstalled?: number | null
  dayOutcome?: DayOutcome | null
  notes?: string | null
  /** Required on PUT: the version you read (409 when someone saved since). */
  version?: string | null
}

export interface Earning {
  proxy: string
  teamMemberProxy: string
  teamMemberName: string
  kind: EarningKind
  description?: string | null
  basis?: number | null
  basisUnit?: string | null
  rate?: number | null
  amount: number
  status: EarningStatus
  earnedDate: string
  payableAfter?: string | null
  isPayable: boolean
  approvedDate?: string | null
  installJobProxy?: string | null
  workLogProxy?: string | null
  leadId?: number | null
  leadName?: string | null
  quoteProxy?: string | null
  payoutProxy?: string | null
  reversesEarningProxy?: string | null
  modifiedDate: string
}

export interface Payout {
  proxy: string
  teamMemberProxy: string
  teamMemberName: string
  workerType: string
  total: number
  method: string
  reference?: string | null
  status: PayoutStatus
  periodStart?: string | null
  periodEnd?: string | null
  paidDate?: string | null
  notes?: string | null
  hasReceipt: boolean
  receiptFileName?: string | null
  earningCount: number
  /** Only on GET api/me/payouts/{proxy}. */
  earnings?: Earning[] | null
  modifiedDate: string
}

export interface JobFilter {
  status?: 'Open' | JobStatus
  from?: string
  to?: string
}

export interface WorkLogFilter {
  job?: string
  status?: WorkLogStatus
  from?: string
  to?: string
}

export interface EarningFilter {
  status?: EarningStatus
  kind?: EarningKind
  from?: string
  to?: string
}

export interface PayoutFilter {
  status?: PayoutStatus
  from?: string
  to?: string
}
