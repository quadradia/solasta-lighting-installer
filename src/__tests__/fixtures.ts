import type { MyJob, WorkLog } from '../core/api/types'

export function makeJob(overrides: Partial<MyJob> = {}): MyJob {
  return {
    job: {
      proxy: 'WKJB:1',
      leadId: 10,
      leadName: 'Smith',
      phase: 'Install',
      status: 'Scheduled',
      scheduledStart: '2026-12-20T15:00:00+00:00',
      crew: [
        { id: 1, teamMemberProxy: 'WKTM:1', teamMemberName: 'Ana Lead', crewRole: 'Lead', agreementKind: 'InstallPerFoot', rate: 2 },
        { id: 2, teamMemberProxy: 'WKTM:2', teamMemberName: 'Ben Helper', crewRole: 'Helper' },
      ],
      workLogCounts: {},
      modifiedDate: '2026-12-19T00:00:00+00:00',
    },
    myCrewId: 1,
    myCrewRole: 'Lead',
    canLogForCrew: true,
    site: { customerName: 'Jane Smith', phone: '+18015551234', streetAddress: '1 Main St', city: 'Provo', state: 'UT', postalCode: '84606', isNewConstruction: false },
    workLogs: [],
    ...overrides,
  }
}

export function makeLog(overrides: Partial<WorkLog> = {}): WorkLog {
  return {
    proxy: 'WKWL:1',
    installJobProxy: 'WKJB:1',
    leadId: 10,
    crewId: 1,
    teamMemberProxy: 'WKTM:1',
    teamMemberName: 'Ana Lead',
    workDate: '2026-12-18T00:00:00',
    dayOutcome: 'Full',
    status: 'Submitted',
    modifiedDate: '2026-12-18T00:00:00+00:00',
    ...overrides,
  }
}
