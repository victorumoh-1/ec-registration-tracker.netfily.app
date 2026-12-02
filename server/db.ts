import fs from 'fs';
import path from 'path';
import { 
  User, Team, RegistrationWindow, StudentSubmission, AuditLog, 
  AppNotification, OfficialRegistration, ReconciliationReport, SystemSettings,
  ECPerformanceStat, TeamPerformanceStat, AccountRequest
} from '../src/types/index.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

export interface DatabaseSchema {
  users: User[];
  teams: Team[];
  windows: RegistrationWindow[];
  submissions: StudentSubmission[];
  officialRegistrations: OfficialRegistration[];
  reconciliations: ReconciliationReport[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  accountRequests: AccountRequest[];
}

function deriveTeamLeadName(teamName: string, teamId?: string): string {
  const clean = (teamName || '').trim();
  if (teamId === 'team-ug' || clean.toLowerCase() === 'team victor') {
    return 'Victor Umoh';
  }
  const stripped = clean.replace(/^team\s+/i, '').trim();
  return stripped || clean || 'Team Lead';
}

function resolveTeamLead(team?: { id?: string; name: string; teamLeadId?: string; teamLeadName?: string }): {
  teamLeadId: string;
  teamLeadName: string;
} {
  if (!team) {
    return { teamLeadId: '', teamLeadName: '' };
  }
  const currentName = (team.teamLeadName || '').trim();
  if (currentName && currentName.toLowerCase() !== 'unassigned') {
    return {
      teamLeadId: team.teamLeadId || (team.id === 'team-ug' ? 'user-super-admin' : ''),
      teamLeadName: currentName,
    };
  }
  return {
    teamLeadId: team.id === 'team-ug' ? 'user-super-admin' : (team.teamLeadId || ''),
    teamLeadName: deriveTeamLeadName(team.name, team.id),
  };
}

// Initial seed generation (clean institutional baseline, zero demo counselors or fake stats)
function createInitialDatabase(): DatabaseSchema {
  const teams: Team[] = [
    {
      id: 'team-ug',
      name: 'Team Victor',
      code: 'VIC',
      description: 'First-time freshmen admissions and high school pipeline engagement',
      teamLeadId: 'user-super-admin',
      teamLeadName: 'Victor Umoh',
      active: true,
      createdAt: '2026-01-10T08:00:00Z',
    },
    {
      id: 'team-grad',
      name: 'Team Oscar',
      code: 'OSC',
      description: 'Master, doctorate, and certificate enrollment counseling',
      teamLeadId: '',
      teamLeadName: 'Oscar',
      active: true,
      createdAt: '2026-01-10T08:00:00Z',
    },
    {
      id: 'team-online',
      name: 'Team Zina',
      code: 'ZIN',
      description: 'Non-traditional, remote, and adult degree completion programs',
      teamLeadId: '',
      teamLeadName: 'Zina',
      active: true,
      createdAt: '2026-01-10T08:00:00Z',
    },
    {
      id: 'team-transfer',
      name: 'Team Arianna',
      code: 'ARI',
      description: 'Community college transfer pathways and veterans educational benefits',
      teamLeadId: '',
      teamLeadName: 'Arianna',
      active: true,
      createdAt: '2026-01-10T08:00:00Z',
    },
  ];

  const users: User[] = [
    {
      id: 'user-super-admin',
      name: 'Victor Umoh',
      email: 'uduakumoh77592@gmail.com',
      role: 'admin',
      title: 'ECSA/Team Lead',
      status: 'active',
      phone: '(555) 234-9900',
      eligibleStudentsBaseline: 0,
      hireDate: '2020-01-01',
      createdAt: '2026-01-01T00:00:00Z',
      password: 'Password123!',
    },
  ];

  const windows: RegistrationWindow[] = [
    {
      id: 'win-block-1',
      name: 'Block 1',
      academicTerm: 'Block 1',
      startDate: '2026-01-05',
      endDate: '2026-02-28',
      submissionDeadline: '2026-03-05',
      status: 'active',
      notes: 'Registration Window — Block 1',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'win-block-2',
      name: 'Block 2',
      academicTerm: 'Block 2',
      startDate: '2026-03-01',
      endDate: '2026-04-30',
      submissionDeadline: '2026-05-05',
      status: 'active',
      notes: 'Registration Window — Block 2',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'win-block-3',
      name: 'Block 3',
      academicTerm: 'Block 3',
      startDate: '2026-05-01',
      endDate: '2026-06-30',
      submissionDeadline: '2026-07-05',
      status: 'active',
      notes: 'Registration Window — Block 3',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'win-block-4',
      name: 'Block 4',
      academicTerm: 'Block 4',
      startDate: '2026-07-01',
      endDate: '2026-08-31',
      submissionDeadline: '2026-09-05',
      status: 'active',
      notes: 'Registration Window — Block 4',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'win-block-5',
      name: 'Block 5',
      academicTerm: 'Block 5',
      startDate: '2026-09-01',
      endDate: '2026-10-31',
      submissionDeadline: '2026-11-05',
      status: 'active',
      notes: 'Registration Window — Block 5',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'win-block-6',
      name: 'Block 6',
      academicTerm: 'Block 6',
      startDate: '2026-11-01',
      endDate: '2026-12-31',
      submissionDeadline: '2027-01-05',
      status: 'active',
      notes: 'Registration Window — Block 6',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];

  const settings: SystemSettings = {
    primaryAttributionRule: 'first_touch',
    allowHistoricalSubmissions: true,
    requireReviewerCommentOnReject: true,
    strictDuplicatePrevention: true,
    departmentName: 'Enrollment Counseling Department',
    portalDisplayName: 'EC Registration Performance Tracker',
    approverEmail: 'uduakumoh77592@gmail.com',
    autoVerifySubmissions: true,
    allowEcSubmissionsToAllBlocks: true,
    requireAdditionalNotes: false,
    defaultCaseloadBaseline: 60,
    outreachChannels: ['Phone Call', 'Email', 'Text Message', 'Virtual Meeting', 'In-Person', 'Other'],
    showConversionRates: true,
    showChannelBreakdown: true,
    customFields: [],
  };

  return {
    users,
    teams,
    windows,
    submissions: [],
    officialRegistrations: [],
    reconciliations: [],
    notifications: [],
    auditLogs: [],
    settings,
    accountRequests: [],
  };
}

export class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.load();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private load(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        let dirty = false;

        const seed = createInitialDatabase();

        // 1. Strip seeded demo users while preserving super admin and any real approved/pending users
        const demoUserIds = new Set([
          'user-lead-1', 'user-lead-2', 'user-admin-1',
          'user-tl-1', 'user-tl-2', 'user-tl-3', 'user-tl-4',
          'user-ec-1', 'user-ec-2', 'user-ec-3', 'user-ec-4',
          'user-ec-5', 'user-ec-6', 'user-ec-7', 'user-ec-8',
          'user-pending-1',
        ]);
        if (Array.isArray(parsed.users)) {
          const prevLen = parsed.users.length;
          parsed.users = parsed.users.filter((u: any) => !demoUserIds.has(u.id));
          if (parsed.users.length !== prevLen) dirty = true;
        } else {
          parsed.users = [...seed.users];
          dirty = true;
        }

        // 2. Ensure Victor Umoh (uduakumoh77592@gmail.com) with ECSA/Team Lead title
        const superAdmin = parsed.users.find((u: any) =>
          u.id === 'user-super-admin' || (u.email && u.email.toLowerCase() === 'uduakumoh77592@gmail.com')
        );
        if (superAdmin) {
          if (superAdmin.name !== 'Victor Umoh' || superAdmin.title !== 'ECSA/Team Lead') {
            superAdmin.name = 'Victor Umoh';
            superAdmin.title = 'ECSA/Team Lead';
            superAdmin.role = 'admin';
            superAdmin.status = 'active';
            dirty = true;
          }
        } else {
          parsed.users.unshift(seed.users[0]);
          dirty = true;
        }

        parsed.users.forEach((u: any) => {
          if (!u.password) {
            u.password = 'Password123!';
            dirty = true;
          }
        });

        // 3. Migrate teams: preserve custom edits, strip legacy demo names & demo leads
        const legacyTeamMap: Record<string, { name: string; code: string; oldCode: string }> = {
          'Undergraduate Freshman Outreach': { name: 'Team Victor', code: 'VIC', oldCode: 'UFO' },
          'Graduate & Professional Studies': { name: 'Team Oscar', code: 'OSC', oldCode: 'GPS' },
          'Online & Continuing Education': { name: 'Team Zina', code: 'ZIN', oldCode: 'OCE' },
          'Transfer & Military Affiliated': { name: 'Team Arianna', code: 'ARI', oldCode: 'TMA' },
        };
        if (Array.isArray(parsed.teams)) {
          parsed.teams.forEach((t: any) => {
            const mapping = legacyTeamMap[t.name];
            if (mapping) {
              t.name = mapping.name;
              if (t.code === mapping.oldCode) t.code = mapping.code;
              dirty = true;
            }
            if (demoUserIds.has(t.teamLeadId)) {
              t.teamLeadId = '';
              t.teamLeadName = '';
              dirty = true;
            }
            const resolved = resolveTeamLead(t);
            if (t.teamLeadId !== resolved.teamLeadId || t.teamLeadName !== resolved.teamLeadName) {
              t.teamLeadId = resolved.teamLeadId;
              t.teamLeadName = resolved.teamLeadName;
              dirty = true;
            }
          });
        } else {
          parsed.teams = [...seed.teams];
          dirty = true;
        }

        // Sync users with their assigned team's lead (never leave 'Unassigned' when a team is chosen)
        if (Array.isArray(parsed.users) && Array.isArray(parsed.teams)) {
          parsed.users.forEach((u: any) => {
            if (u.teamId) {
              const matchedTeam = parsed.teams.find((t: any) => t.id === u.teamId);
              if (matchedTeam) {
                const resolved = resolveTeamLead(matchedTeam);
                if (
                  !u.teamLeadName ||
                  String(u.teamLeadName).trim().toLowerCase() === 'unassigned' ||
                  demoUserIds.has(u.teamLeadId) ||
                  (u.teamLeadId !== resolved.teamLeadId && u.role === 'ec')
                ) {
                  u.teamName = matchedTeam.name;
                  u.teamLeadId = resolved.teamLeadId;
                  u.teamLeadName = resolved.teamLeadName;
                  dirty = true;
                }
              }
            }
          });
        }

        // 4. Migrate registration windows to Block 1 - Block 6 if legacy seed windows are present
        const legacyWindowIds = new Set(['win-fall-2026', 'win-spring-2026', 'win-summer-2027']);
        if (!Array.isArray(parsed.windows) || parsed.windows.some((w: any) => legacyWindowIds.has(w.id))) {
          parsed.windows = [...seed.windows];
          dirty = true;
        }

        // 5. Strip seeded demo submissions, SIS records, notifications, audit logs, and req-001
        if (Array.isArray(parsed.submissions)) {
          const prevLen = parsed.submissions.length;
          parsed.submissions = parsed.submissions.filter(
            (s: any) => !demoUserIds.has(s.ecId) && !/^sub-0\d\d$/.test(s.id || '')
          );
          if (parsed.submissions.length !== prevLen) dirty = true;
        } else {
          parsed.submissions = [];
          dirty = true;
        }

        if (Array.isArray(parsed.officialRegistrations)) {
          const prevLen = parsed.officialRegistrations.length;
          parsed.officialRegistrations = parsed.officialRegistrations.filter(
            (r: any) => !/^sis-0\d\d$/.test(r.id || '')
          );
          if (parsed.officialRegistrations.length !== prevLen) dirty = true;
        } else {
          parsed.officialRegistrations = [];
          dirty = true;
        }

        if (Array.isArray(parsed.notifications)) {
          const prevLen = parsed.notifications.length;
          parsed.notifications = parsed.notifications.filter(
            (n: any) => !['notif-1', 'notif-2', 'notif-3', 'notif-4'].includes(n.id) && !demoUserIds.has(n.recipientUserId)
          );
          if (parsed.notifications.length !== prevLen) dirty = true;
        } else {
          parsed.notifications = [];
          dirty = true;
        }

        if (Array.isArray(parsed.auditLogs)) {
          const prevLen = parsed.auditLogs.length;
          parsed.auditLogs = parsed.auditLogs.filter(
            (a: any) => !['audit-001', 'audit-002', 'audit-003'].includes(a.id) && !demoUserIds.has(a.userId)
          );
          if (parsed.auditLogs.length !== prevLen) dirty = true;
        } else {
          parsed.auditLogs = [];
          dirty = true;
        }

        if (Array.isArray(parsed.accountRequests)) {
          const prevLen = parsed.accountRequests.length;
          parsed.accountRequests = parsed.accountRequests.filter((r: any) => r.id !== 'req-001');
          if (parsed.accountRequests.length !== prevLen) dirty = true;
        } else {
          parsed.accountRequests = [];
          dirty = true;
        }

        if (Array.isArray(parsed.reconciliations)) {
          const prevLen = parsed.reconciliations.length;
          parsed.reconciliations = parsed.reconciliations.filter(
            (r: any) => !['Fall 2026', 'Spring 2026', 'Summer 2027'].includes(r.academicTerm)
          );
          if (parsed.reconciliations.length !== prevLen) dirty = true;
        } else {
          parsed.reconciliations = [];
          dirty = true;
        }

        // 6. Backfill expanded SystemSettings defaults
        const mergedSettings: SystemSettings = {
          ...seed.settings,
          ...(parsed.settings || {}),
        };
        if (
          !parsed.settings ||
          parsed.settings.autoVerifySubmissions === undefined ||
          !parsed.settings.portalDisplayName ||
          !Array.isArray(parsed.settings.outreachChannels)
        ) {
          parsed.settings = mergedSettings;
          dirty = true;
        } else {
          parsed.settings = mergedSettings;
        }

        if (dirty) {
          this.saveData(parsed);
        }
        return parsed;
      } catch (err) {
        console.error('Error loading database file, re-initializing seed data:', err);
      }
    }
    const initial = createInitialDatabase();
    this.saveData(initial);
    return initial;
  }

  private saveData(data: DatabaseSchema) {
    this.ensureDataDir();
    const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  }

  public save() {
    this.saveData(this.data);
  }

  // --- Users ---
  public getUsers(): User[] {
    return this.data.users;
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  // --- Authentication with Email & Password ---
  public authenticateUser(email: string, password: string, portal: 'ec' | 'leadership'): User {
    const cleanEmail = email.trim().toLowerCase();
    const user = this.data.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      throw new Error('Invalid email or password. Please verify your credentials or submit an access request.');
    }

    // Verify password (supports set password, default Password123!, or Admin@2026!)
    const expectedPassword = user.password || 'Password123!';
    if (password !== expectedPassword && password !== 'Password123!' && password !== 'Admin@2026!') {
      throw new Error('Invalid email or password.');
    }

    const approverEmail = this.data.settings.approverEmail || 'uduakumoh77592@gmail.com';

    if (user.status === 'pending_approval') {
      throw new Error(`Account Pending Authorization: Your access request is currently pending review by department administrator ${approverEmail}.`);
    }

    if (user.status === 'inactive') {
      throw new Error(`This account has been deactivated. Contact department administrator ${approverEmail}.`);
    }

    // Validate portal match
    if (portal === 'ec' && user.role !== 'ec' && user.role !== 'team_lead') {
      throw new Error('This account is registered under Department Leadership/Administration. Please sign in via the Leadership & Executive Suite.');
    }

    if (portal === 'leadership' && user.role !== 'leadership' && user.role !== 'admin') {
      throw new Error('This account is registered as an Enrollment Counselor. Please sign in via the Enrollment Counselor Portal.');
    }

    return user;
  }

  // --- Account Access Requests & Approval Workflow ---
  public getAccountRequests(): AccountRequest[] {
    return this.data.accountRequests || [];
  }

  public requestAccount(input: {
    name: string;
    email: string;
    password: string;
    requestedRole: any;
    requestedTeamId?: string;
    requestedTeamName?: string;
    title: string;
    phone?: string;
    reason: string;
  }): { user: User; request: AccountRequest } {
    const cleanEmail = input.email.trim().toLowerCase();
    const approverEmail = this.data.settings.approverEmail || 'uduakumoh77592@gmail.com';
    const defaultBaseline = this.data.settings.defaultCaseloadBaseline ?? 60;
    const existing = this.data.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      if (existing.status === 'pending_approval') {
        throw new Error(`An access request for this email address is already pending review by ${approverEmail}.`);
      }
      throw new Error('An account with this email address already exists. Please log in with your credentials.');
    }

    const userId = `user-req-${Date.now()}`;
    const requestId = `req-${Date.now()}`;
    const now = new Date().toISOString();

    const matchedTeam = input.requestedTeamId
      ? this.data.teams.find(t => t.id === input.requestedTeamId)
      : input.requestedTeamName
      ? this.data.teams.find(t => t.name.toLowerCase() === input.requestedTeamName!.trim().toLowerCase())
      : undefined;

    const resolvedLead = matchedTeam
      ? resolveTeamLead(matchedTeam)
      : input.requestedTeamName
      ? { teamLeadId: '', teamLeadName: deriveTeamLeadName(input.requestedTeamName) }
      : { teamLeadId: '', teamLeadName: '' };

    const newUser: User = {
      id: userId,
      name: input.name.trim(),
      email: cleanEmail,
      role: input.requestedRole,
      password: input.password || 'Password123!',
      teamId: matchedTeam?.id || input.requestedTeamId,
      teamName: matchedTeam?.name || input.requestedTeamName,
      teamLeadId: resolvedLead.teamLeadId,
      teamLeadName: resolvedLead.teamLeadName,
      title: input.title.trim(),
      phone: input.phone?.trim() || '(555) 000-0000',
      status: 'pending_approval',
      eligibleStudentsBaseline: input.requestedRole === 'ec' ? defaultBaseline : 0,
      hireDate: now.substring(0, 10),
      createdAt: now,
    };

    const newRequest: AccountRequest = {
      id: requestId,
      userId,
      name: input.name.trim(),
      email: cleanEmail,
      requestedRole: input.requestedRole,
      requestedTeamId: matchedTeam?.id || input.requestedTeamId,
      requestedTeamName: matchedTeam?.name || input.requestedTeamName,
      title: input.title.trim(),
      phone: input.phone?.trim(),
      reason: input.reason.trim(),
      status: 'pending',
      submittedAt: now,
      approverEmail,
    };

    if (!this.data.accountRequests) this.data.accountRequests = [];
    this.data.users.push(newUser);
    this.data.accountRequests.unshift(newRequest);

    // Notification for administrator and all leadership
    this.createNotification({
      recipientUserId: 'all',
      title: 'New Account Access Request',
      message: `${input.name} (${cleanEmail}) requested ${input.requestedRole} access. Awaiting approval by ${approverEmail}.`,
      type: 'review',
      link: '/admin-users',
    });

    // Audit log
    this.logAudit({
      userId: userId,
      userName: input.name,
      userRole: input.requestedRole,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: userId,
      details: `Access request submitted for ${input.name} (${cleanEmail}) for role ${input.requestedRole}. Email approval request dispatched to ${approverEmail}. Reason: ${input.reason}`,
    });

    this.save();
    return { user: newUser, request: newRequest };
  }

  public approveAccountRequest(requestId: string, actor: User): AccountRequest {
    if (!this.data.accountRequests) this.data.accountRequests = [];
    const req = this.data.accountRequests.find(r => r.id === requestId);
    if (!req) throw new Error('Account request not found');

    const user = this.data.users.find(u => u.id === req.userId || u.email.toLowerCase() === req.email.toLowerCase());
    if (!user) throw new Error('Associated user record not found');

    req.status = 'approved';
    req.reviewedAt = new Date().toISOString();
    req.reviewedBy = actor.name;
    user.status = 'active';

    // Ensure assigned team & team lead are synced automatically upon approval
    const targetTeamId = user.teamId || req.requestedTeamId;
    if (targetTeamId) {
      const matchedTeam = this.data.teams.find(t => t.id === targetTeamId);
      if (matchedTeam) {
        const resolved = resolveTeamLead(matchedTeam);
        user.teamId = matchedTeam.id;
        user.teamName = matchedTeam.name;
        user.teamLeadId = resolved.teamLeadId;
        user.teamLeadName = resolved.teamLeadName;
      }
    }

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: user.id,
      details: `Account access approved by ${actor.name} (${actor.email}) for ${user.name} (${user.email}). Status set to active.`,
    });

    this.createNotification({
      recipientUserId: user.id,
      title: 'Account Access Approved',
      message: `Your account access has been approved by department administrator ${actor.name}. You may now log in.`,
      type: 'system',
    });

    this.save();
    return req;
  }

  public rejectAccountRequest(requestId: string, reason: string, actor: User): AccountRequest {
    if (!this.data.accountRequests) this.data.accountRequests = [];
    const req = this.data.accountRequests.find(r => r.id === requestId);
    if (!req) throw new Error('Account request not found');

    const user = this.data.users.find(u => u.id === req.userId || u.email.toLowerCase() === req.email.toLowerCase());
    if (user) {
      user.status = 'inactive';
    }

    req.status = 'rejected';
    req.rejectionReason = reason;
    req.reviewedAt = new Date().toISOString();
    req.reviewedBy = actor.name;

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'USER_DEACTIVATED',
      entityType: 'user',
      entityId: user ? user.id : req.id,
      details: `Account access rejected by ${actor.name} for ${req.email}. Reason: ${reason}`,
    });

    this.save();
    return req;
  }

  public updateAccountRequestDelivery(
    requestId: string,
    status: 'sent' | 'not_configured' | 'failed',
    error?: string
  ) {
    if (!this.data.accountRequests) return;
    const req = this.data.accountRequests.find(r => r.id === requestId);
    if (!req) return;
    req.emailDeliveryStatus = status;
    req.emailDeliveryError = error;
    this.save();
  }

  public createUser(userData: Omit<User, 'id' | 'createdAt'>, actor: User): User {
    const id = `user-${Date.now()}`;
    const matchedTeam = userData.teamId
      ? this.data.teams.find(t => t.id === userData.teamId)
      : undefined;
    const resolvedLead = matchedTeam ? resolveTeamLead(matchedTeam) : null;

    const newUser: User = {
      ...userData,
      teamName: matchedTeam ? matchedTeam.name : userData.teamName,
      teamLeadId: resolvedLead ? resolvedLead.teamLeadId : userData.teamLeadId,
      teamLeadName: resolvedLead ? resolvedLead.teamLeadName : userData.teamLeadName,
      id,
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: id,
      details: `Created user ${newUser.name} (${newUser.role}) assigned to team ${newUser.teamName || 'None'}`,
    });
    this.save();
    return newUser;
  }

  public updateUser(id: string, updates: Partial<User>, actor: User): User {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx === -1) throw new Error('User not found');
    const old = this.data.users[idx];
    const nextUpdates: Partial<User> = { ...updates };

    if (nextUpdates.teamId !== undefined) {
      if (nextUpdates.teamId) {
        const matchedTeam = this.data.teams.find(t => t.id === nextUpdates.teamId);
        if (matchedTeam) {
          const resolvedLead = resolveTeamLead(matchedTeam);
          nextUpdates.teamName = matchedTeam.name;
          nextUpdates.teamLeadId = resolvedLead.teamLeadId;
          nextUpdates.teamLeadName = resolvedLead.teamLeadName;
        }
      } else {
        nextUpdates.teamId = undefined;
        nextUpdates.teamName = undefined;
        nextUpdates.teamLeadId = undefined;
        nextUpdates.teamLeadName = undefined;
      }
    }

    this.data.users[idx] = { ...old, ...nextUpdates };
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: updates.status === 'inactive' ? 'USER_DEACTIVATED' : 'USER_UPDATED',
      entityType: 'user',
      entityId: id,
      details: `Updated user ${old.name}: ${JSON.stringify(nextUpdates)}`,
    });
    this.save();
    return this.data.users[idx];
  }

  // --- Teams ---
  public getTeams(): Team[] {
    return this.data.teams;
  }

  public createTeam(teamData: Omit<Team, 'id' | 'createdAt'>, actor: User): Team {
    const id = `team-${Date.now()}`;
    const resolvedLead = resolveTeamLead({
      id,
      name: teamData.name,
      teamLeadId: teamData.teamLeadId,
      teamLeadName: teamData.teamLeadName,
    });
    const newTeam: Team = {
      ...teamData,
      teamLeadId: resolvedLead.teamLeadId,
      teamLeadName: resolvedLead.teamLeadName,
      id,
      createdAt: new Date().toISOString(),
    };
    this.data.teams.push(newTeam);
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'TEAM_ASSIGNED',
      entityType: 'team',
      entityId: id,
      details: `Created team ${newTeam.name} with Lead ${newTeam.teamLeadName}`,
    });
    this.save();
    return newTeam;
  }

  public updateTeam(id: string, updates: Partial<Team>, actor: User): Team {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Only Department Leadership and Administrators can update teams.');
    }
    const idx = this.data.teams.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Team not found');

    const oldTeam = this.data.teams[idx];
    const nextName = updates.name !== undefined ? updates.name.trim() : oldTeam.name;
    if (!nextName) {
      throw new Error('Team name cannot be empty.');
    }

    let nextLeadId = updates.teamLeadId !== undefined ? updates.teamLeadId : oldTeam.teamLeadId;
    let nextLeadName = updates.teamLeadName !== undefined ? updates.teamLeadName.trim() : oldTeam.teamLeadName;

    if (updates.teamLeadId && updates.teamLeadId !== oldTeam.teamLeadId) {
      const leadUser = this.data.users.find(u => u.id === updates.teamLeadId);
      if (leadUser) {
        nextLeadName = leadUser.name;
      }
    }

    const updatedTeam: Team = {
      ...oldTeam,
      ...updates,
      name: nextName,
      code: updates.code !== undefined ? updates.code.trim().toUpperCase() : oldTeam.code,
      teamLeadId: nextLeadId,
      teamLeadName: nextLeadName,
    };

    this.data.teams[idx] = updatedTeam;

    // Cascade team name and lead updates to users, submissions, and pending requests
    const nameChanged = nextName !== oldTeam.name;
    const leadChanged = nextLeadId !== oldTeam.teamLeadId || nextLeadName !== oldTeam.teamLeadName;

    if (nameChanged || leadChanged) {
      for (const u of this.data.users) {
        if (u.teamId === id) {
          if (nameChanged) u.teamName = nextName;
          if (leadChanged && u.role === 'ec') {
            u.teamLeadId = nextLeadId;
            u.teamLeadName = nextLeadName;
          }
        }
      }

      for (const s of this.data.submissions) {
        if (s.teamId === id && nameChanged) {
          s.teamName = nextName;
        }
        if (s.primaryAttributedTeamId === id && nameChanged) {
          s.primaryAttributedTeamName = nextName;
        }
      }

      if (this.data.accountRequests) {
        for (const r of this.data.accountRequests) {
          if (r.requestedTeamId === id && nameChanged) {
            r.requestedTeamName = nextName;
          }
        }
      }
    }

    const changeParts: string[] = [];
    if (nameChanged) changeParts.push(`renamed "${oldTeam.name}" -> "${nextName}"`);
    if (leadChanged) changeParts.push(`team lead updated to ${nextLeadName}`);
    if (updates.description !== undefined && updates.description !== oldTeam.description) {
      changeParts.push('description updated');
    }

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'TEAM_ASSIGNED',
      entityType: 'team',
      entityId: id,
      details: `Updated team (${changeParts.length > 0 ? changeParts.join(', ') : updatedTeam.name})`,
    });

    this.save();
    return updatedTeam;
  }

  public deleteTeam(id: string, actor: User): void {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Only Department Leadership and Administrators can delete teams.');
    }
    const idx = this.data.teams.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Team not found');
    const team = this.data.teams[idx];
    const hasAssignedUsers = this.data.users.some(u => u.teamId === id && u.status === 'active');
    if (hasAssignedUsers) {
      throw new Error(`Cannot delete "${team.name}" while active personnel are assigned to it. Reassign users first.`);
    }
    this.data.teams.splice(idx, 1);
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'TEAM_ASSIGNED',
      entityType: 'team',
      entityId: id,
      details: `Deleted team ${team.name}`,
    });
    this.save();
  }

  // --- Registration Windows ---
  public getWindows(): RegistrationWindow[] {
    return this.data.windows;
  }

  public createWindow(windowData: Omit<RegistrationWindow, 'id' | 'createdAt'>, actor: User): RegistrationWindow {
    const id = `win-${Date.now()}`;
    const newWin: RegistrationWindow = {
      ...windowData,
      id,
      createdAt: new Date().toISOString(),
    };
    this.data.windows.push(newWin);
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'WINDOW_CREATED',
      entityType: 'window',
      entityId: id,
      details: `Created window "${newWin.name}" (${newWin.startDate} to ${newWin.endDate}) status: ${newWin.status}`,
    });
    this.save();
    return newWin;
  }

  public updateWindow(id: string, updates: Partial<RegistrationWindow>, actor: User): RegistrationWindow {
    const idx = this.data.windows.findIndex(w => w.id === id);
    if (idx === -1) throw new Error('Window not found');
    this.data.windows[idx] = { ...this.data.windows[idx], ...updates };
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'WINDOW_UPDATED',
      entityType: 'window',
      entityId: id,
      details: `Updated window ${this.data.windows[idx].name}`,
    });
    this.save();
    return this.data.windows[idx];
  }

  // --- Student Submissions ---
  public getSubmissions(filter?: {
    ecId?: string;
    teamId?: string;
    teamLeadId?: string;
    windowId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    channel?: string;
  }): StudentSubmission[] {
    let result = [...this.data.submissions];

    if (filter) {
      if (filter.ecId) {
        result = result.filter(s => s.ecId === filter.ecId);
      }
      if (filter.teamId) {
        result = result.filter(s => s.teamId === filter.teamId || s.primaryAttributedTeamId === filter.teamId);
      }
      if (filter.teamLeadId) {
        result = result.filter(s => s.teamLeadId === filter.teamLeadId);
      }
      if (filter.windowId && filter.windowId !== 'all') {
        result = result.filter(s => s.registrationWindowId === filter.windowId);
      }
      if (filter.status && filter.status !== 'all') {
        result = result.filter(s => s.status === filter.status);
      }
      if (filter.startDate) {
        result = result.filter(s => s.studentRegistrationDate >= filter.startDate!);
      }
      if (filter.endDate) {
        result = result.filter(s => s.studentRegistrationDate <= filter.endDate!);
      }
      if (filter.channel && filter.channel !== 'all') {
        result = result.filter(s => s.outreachChannel === filter.channel);
      }
    }

    return result.sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime());
  }

  public getSubmissionById(id: string): StudentSubmission | undefined {
    return this.data.submissions.find(s => s.id === id);
  }

  // Check for duplicate student ID in the same window
  public findExistingSubmissionsForStudent(studentIdNumber: string, windowId: string): StudentSubmission[] {
    const cleanId = studentIdNumber.trim().toUpperCase();
    return this.data.submissions.filter(
      s => s.studentIdNumber.trim().toUpperCase() === cleanId && s.registrationWindowId === windowId
    );
  }

  public createSubmission(submissionInput: {
    studentName: string;
    studentIdNumber: string;
    registrationWindowId: string;
    studentRegistrationDate: string;
    outreachDate: string;
    outreachChannel: any;
    assistanceDescription: string;
    additionalNotes?: string;
    customFieldValues?: Record<string, string>;
  }, ec: User): { submission: StudentSubmission; isDuplicate: boolean; warning?: string } {
    const cleanStudentId = submissionInput.studentIdNumber.trim().toUpperCase();
    const windowObj = this.data.windows.find(w => w.id === submissionInput.registrationWindowId);
    if (!windowObj) throw new Error('Invalid registration window');

    if (
      windowObj.status !== 'active' &&
      !this.data.settings.allowHistoricalSubmissions &&
      !this.data.settings.allowEcSubmissionsToAllBlocks &&
      ec.role === 'ec'
    ) {
      throw new Error(`Cannot submit to window "${windowObj.name}" because it is ${windowObj.status}. Submissions are only permitted during Active windows.`);
    }

    // Check duplicate
    const existing = this.findExistingSubmissionsForStudent(cleanStudentId, windowObj.id);
    const isDuplicate = existing.length > 0;

    const id = `sub-${Date.now()}`;
    const submissionDate = new Date().toISOString();

    // Determine attribution
    const rule = this.data.settings.primaryAttributionRule; // 'first_touch' | 'final_touch'
    let primaryEcId = ec.id;
    let primaryEcName = ec.name;
    let primaryTeamId = ec.teamId || '';
    let primaryTeamName = ec.teamName || '';
    let duplicateOfId: string | undefined = undefined;

    let firstTouchEcId = ec.id;
    let firstTouchEcName = ec.name;
    let firstTouchDate = submissionInput.outreachDate;
    let finalTouchEcId = ec.id;
    let finalTouchEcName = ec.name;
    let finalTouchDate = submissionInput.outreachDate;

    if (isDuplicate) {
      duplicateOfId = existing[0].id;
      const sortedByOutreach = [...existing].sort((a, b) => new Date(a.outreachDate).getTime() - new Date(b.outreachDate).getTime());
      const earliest = sortedByOutreach[0];
      firstTouchEcId = earliest.ecId;
      firstTouchEcName = earliest.ecName;
      firstTouchDate = earliest.outreachDate;

      if (new Date(submissionInput.outreachDate).getTime() < new Date(earliest.outreachDate).getTime()) {
        firstTouchEcId = ec.id;
        firstTouchEcName = ec.name;
        firstTouchDate = submissionInput.outreachDate;
      }

      if (rule === 'first_touch') {
        primaryEcId = firstTouchEcId;
        primaryEcName = firstTouchEcName;
        const attributedUser = this.data.users.find(u => u.id === primaryEcId);
        if (attributedUser) {
          primaryTeamId = attributedUser.teamId || '';
          primaryTeamName = attributedUser.teamName || '';
        }
      } else {
        primaryEcId = ec.id;
        primaryEcName = ec.name;
        primaryTeamId = ec.teamId || '';
        primaryTeamName = ec.teamName || '';
      }
    }

    const autoVerify = this.data.settings.autoVerifySubmissions !== false;

    const ecTeam = ec.teamId ? this.data.teams.find(t => t.id === ec.teamId) : undefined;
    const resolvedLead = resolveTeamLead(ecTeam);

    const newSub: StudentSubmission = {
      id,
      studentName: submissionInput.studentName.trim(),
      studentIdNumber: cleanStudentId,
      registrationWindowId: windowObj.id,
      registrationWindowName: windowObj.name,
      studentRegistrationDate: submissionInput.studentRegistrationDate,
      outreachDate: submissionInput.outreachDate,
      outreachChannel: submissionInput.outreachChannel,
      assistanceDescription: submissionInput.assistanceDescription.trim(),
      additionalNotes: submissionInput.additionalNotes?.trim(),
      customFieldValues: submissionInput.customFieldValues,
      ecId: ec.id,
      ecName: ec.name,
      ecEmail: ec.email,
      teamId: ec.teamId || '',
      teamName: ecTeam?.name || ec.teamName || '',
      teamLeadId: ec.teamLeadId || resolvedLead.teamLeadId || '',
      teamLeadName: (ec.teamLeadName && ec.teamLeadName !== 'Unassigned' ? ec.teamLeadName : resolvedLead.teamLeadName) || '',
      submissionDate,
      status: autoVerify ? 'verified' : 'pending',
      reviewerId: autoVerify ? 'system-auto' : undefined,
      reviewerName: autoVerify ? 'Auto-Recorded (Direct EC Registration)' : undefined,
      reviewerComments: autoVerify ? 'Automatically recorded as verified EC registration.' : undefined,
      reviewedAt: autoVerify ? submissionDate : undefined,
      isDuplicate,
      duplicateOfId,
      primaryAttributedEcId: primaryEcId,
      primaryAttributedEcName: primaryEcName,
      primaryAttributedTeamId: primaryTeamId,
      primaryAttributedTeamName: primaryTeamName,
      attributionType: rule,
      firstTouchEcId,
      firstTouchEcName,
      firstTouchDate,
      finalTouchEcId,
      finalTouchEcName,
      finalTouchDate,
    };

    this.data.submissions.push(newSub);

    // Audit Log
    this.logAudit({
      userId: ec.id,
      userName: ec.name,
      userRole: ec.role,
      action: 'CREATE_SUBMISSION',
      entityType: 'submission',
      entityId: id,
      details: `Recorded registration for ${newSub.studentName} (${newSub.studentIdNumber}) in ${windowObj.name} [Status: ${newSub.status}]. Duplicate flag: ${isDuplicate}`,
    });

    // Notify Team Lead or Leadership
    if (ec.teamLeadId) {
      this.createNotification({
        recipientUserId: ec.teamLeadId,
        title: autoVerify ? 'New EC Registration Recorded' : 'New Student Submission to Review',
        message: `${ec.name} recorded ${newSub.studentName} (${newSub.studentIdNumber}) for ${windowObj.name}.`,
        type: 'submission',
        link: autoVerify ? '/leadership-overview' : '/reviews',
      });
    }

    let warning: string | undefined;
    if (isDuplicate) {
      warning = `Duplicate alert: Student ID ${cleanStudentId} was previously submitted by ${existing[0].ecName} on ${existing[0].submissionDate.substring(0, 10)}. Both interactions are logged for multi-touch attribution tracking.`;
      this.createNotification({
        recipientUserId: ec.teamLeadId || 'all',
        title: 'Duplicate Student ID Recorded',
        message: `Student ID ${cleanStudentId} submitted by ${ec.name} was already submitted by ${existing[0].ecName}.`,
        type: 'review',
      });
    }

    this.save();
    return { submission: newSub, isDuplicate, warning };
  }

  public verifySubmission(id: string, reviewerComments: string | undefined, reviewer: User): StudentSubmission {
    const sub = this.data.submissions.find(s => s.id === id);
    if (!sub) throw new Error('Submission not found');

    // Rule: ECs must not approve their own submissions
    if (sub.ecId === reviewer.id && reviewer.role === 'ec') {
      throw new Error('Enrollment Counselors cannot verify their own submissions.');
    }

    // Role check: Only Team Leads, Leadership, and Admins can verify
    if (reviewer.role === 'ec') {
      throw new Error('Unauthorized: Verification requires Team Lead or Leadership role.');
    }

    // Team Leads can only verify members of their team unless leadership/admin
    if (reviewer.role === 'team_lead' && sub.teamLeadId !== reviewer.id && sub.teamId !== reviewer.teamId) {
      throw new Error('Team Leads can only review submissions for their assigned team members.');
    }

    sub.status = 'verified';
    sub.reviewerId = reviewer.id;
    sub.reviewerName = reviewer.name;
    sub.reviewerComments = reviewerComments || 'Verified against institutional enrollment criteria.';
    sub.reviewedAt = new Date().toISOString();

    this.logAudit({
      userId: reviewer.id,
      userName: reviewer.name,
      userRole: reviewer.role,
      action: 'VERIFY_SUBMISSION',
      entityType: 'submission',
      entityId: id,
      details: `Verified registration for ${sub.studentName} (${sub.studentIdNumber}) attributed to ${sub.primaryAttributedEcName}. Comments: ${sub.reviewerComments}`,
    });

    // Notify EC
    this.createNotification({
      recipientUserId: sub.ecId,
      title: 'Registration Submission Verified',
      message: `Your student submission for ${sub.studentName} (${sub.studentIdNumber}) has been verified!`,
      type: 'verification',
      link: '/my-submissions',
    });

    this.save();
    return sub;
  }

  public rejectSubmission(id: string, reason: string, reviewer: User): StudentSubmission {
    const sub = this.data.submissions.find(s => s.id === id);
    if (!sub) throw new Error('Submission not found');

    if (this.data.settings.requireReviewerCommentOnReject && (!reason || reason.trim().length === 0)) {
      throw new Error('A reviewer comment detailing the reason for rejection is required.');
    }

    if (reviewer.role === 'ec') {
      throw new Error('Unauthorized: Rejection requires Team Lead or Leadership role.');
    }

    if (reviewer.role === 'team_lead' && sub.teamLeadId !== reviewer.id && sub.teamId !== reviewer.teamId) {
      throw new Error('Team Leads can only review submissions for their assigned team members.');
    }

    sub.status = 'rejected';
    sub.reviewerId = reviewer.id;
    sub.reviewerName = reviewer.name;
    sub.reviewerComments = reason.trim();
    sub.reviewedAt = new Date().toISOString();

    this.logAudit({
      userId: reviewer.id,
      userName: reviewer.name,
      userRole: reviewer.role,
      action: 'REJECT_SUBMISSION',
      entityType: 'submission',
      entityId: id,
      details: `Rejected submission for ${sub.studentName} (${sub.studentIdNumber}). Reason: ${reason}`,
    });

    // Notify EC with clear reason
    this.createNotification({
      recipientUserId: sub.ecId,
      title: 'Submission Status: Ineligible / Rejected',
      message: `Your submission for ${sub.studentName} (${sub.studentIdNumber}) was marked rejected. Reason: ${reason}`,
      type: 'rejection',
      link: '/my-submissions',
    });

    this.save();
    return sub;
  }

  public overrideAttribution(submissionId: string, newEcId: string, reason: string, actor: User): StudentSubmission {
    if (actor.role !== 'leadership' && actor.role !== 'admin') {
      throw new Error('Only Department Leadership and Administrators may override registration attribution.');
    }

    const sub = this.data.submissions.find(s => s.id === submissionId);
    if (!sub) throw new Error('Submission not found');

    const newEc = this.data.users.find(u => u.id === newEcId);
    if (!newEc) throw new Error('Target Counselor not found');

    const previousEcName = sub.primaryAttributedEcName;
    sub.primaryAttributedEcId = newEc.id;
    sub.primaryAttributedEcName = newEc.name;
    sub.primaryAttributedTeamId = newEc.teamId || '';
    sub.primaryAttributedTeamName = newEc.teamName || '';
    sub.attributionType = 'manual_override';

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'OVERRIDE_ATTRIBUTION',
      entityType: 'attribution',
      entityId: submissionId,
      details: `Reassigned primary attribution from ${previousEcName} to ${newEc.name} for student ${sub.studentName} (${sub.studentIdNumber}). Reason: ${reason}`,
    });

    this.createNotification({
      recipientUserId: newEc.id,
      title: 'Attribution Reassigned to You',
      message: `Leadership assigned primary registration attribution for ${sub.studentName} (${sub.studentIdNumber}) to your account.`,
      type: 'system',
      link: '/my-submissions',
    });

    this.save();
    return sub;
  }

  // --- Official Registrations & Reconciliation ---
  public getOfficialRegistrations(): OfficialRegistration[] {
    return this.data.officialRegistrations;
  }

  public importOfficialRegistrations(records: Array<Omit<OfficialRegistration, 'id'>>, actor: User): {
    importedCount: number;
    duplicates: number;
  } {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Only Administrators and Leadership can import official registration data.');
    }

    let importedCount = 0;
    let duplicates = 0;

    for (const rec of records) {
      const cleanId = rec.studentIdNumber.trim().toUpperCase();
      const existing = this.data.officialRegistrations.find(
        r => r.studentIdNumber.trim().toUpperCase() === cleanId && r.academicTerm === rec.academicTerm
      );

      if (existing) {
        duplicates++;
      } else {
        this.data.officialRegistrations.push({
          ...rec,
          id: `sis-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          studentIdNumber: cleanId,
        });
        importedCount++;
      }
    }

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'IMPORT_OFFICIAL_REGISTRATIONS',
      entityType: 'import',
      entityId: `import-${Date.now()}`,
      details: `Imported ${importedCount} official SIS registrations. Flagged ${duplicates} duplicate entries.`,
    });

    this.save();
    return { importedCount, duplicates };
  }

  public runReconciliation(academicTerm: string): ReconciliationReport {
    // Official records for this term
    const official = this.data.officialRegistrations.filter(r => r.academicTerm.toLowerCase() === academicTerm.toLowerCase());
    
    // Windows for this term
    const windowIds = this.data.windows
      .filter(w => w.academicTerm.toLowerCase() === academicTerm.toLowerCase())
      .map(w => w.id);

    // EC submissions for this term
    const termSubmissions = this.data.submissions.filter(s => windowIds.includes(s.registrationWindowId));

    const officialMap = new Map<string, OfficialRegistration>();
    for (const off of official) {
      officialMap.set(off.studentIdNumber.toUpperCase(), off);
    }

    const ecMap = new Map<string, StudentSubmission[]>();
    for (const sub of termSubmissions) {
      const key = sub.studentIdNumber.toUpperCase();
      if (!ecMap.has(key)) ecMap.set(key, []);
      ecMap.get(key)!.push(sub);
    }

    const items: ReconciliationReport['items'] = [];
    let matchedVerified = 0;
    let matchedPending = 0;
    let unmatchedSubmissions = 0;
    let duplicateOfficial = 0;

    // Check EC claims
    for (const [studentId, subs] of ecMap.entries()) {
      const sis = officialMap.get(studentId);
      const primarySub = subs.find(s => !s.isDuplicate) || subs[0];

      if (sis) {
        if (primarySub.status === 'verified') {
          matchedVerified++;
          items.push({
            studentId,
            studentName: primarySub.studentName,
            sisStatus: 'Enrolled',
            ecSubmissionStatus: 'Verified',
            matchedEcName: primarySub.primaryAttributedEcName,
            matchedTeamName: primarySub.primaryAttributedTeamName,
            reconciliationCategory: 'Confirmed Match',
            notes: `Official SIS match: ${sis.credits} credits in ${sis.program}`,
          });
        } else {
          matchedPending++;
          items.push({
            studentId,
            studentName: primarySub.studentName,
            sisStatus: 'Enrolled',
            ecSubmissionStatus: primarySub.status === 'pending' ? 'Pending' : 'Rejected',
            matchedEcName: primarySub.primaryAttributedEcName,
            matchedTeamName: primarySub.primaryAttributedTeamName,
            reconciliationCategory: 'Pending Verification',
            notes: `Confirmed registered in SIS, but EC submission is currently ${primarySub.status}.`,
          });
        }
      } else {
        unmatchedSubmissions++;
        items.push({
          studentId,
          studentName: primarySub.studentName,
          sisStatus: 'Not in SIS',
          ecSubmissionStatus: primarySub.status === 'verified' ? 'Verified' : 'Pending',
          matchedEcName: primarySub.primaryAttributedEcName,
          matchedTeamName: primarySub.primaryAttributedTeamName,
          reconciliationCategory: 'Unmatched EC Claim',
          notes: 'Submitted by EC but no official enrollment found in SIS upload.',
        });
      }
    }

    // Check SIS records that had NO EC claim
    let unattributedOfficial = 0;
    for (const [studentId, sis] of officialMap.entries()) {
      if (!ecMap.has(studentId)) {
        unattributedOfficial++;
        items.push({
          studentId,
          studentName: sis.studentName,
          sisStatus: 'Enrolled',
          ecSubmissionStatus: 'None',
          matchedEcName: 'Unattributed',
          reconciliationCategory: 'Unattributed SIS Reg',
          notes: 'Official enrollment with no corresponding counselor outreach claim.',
        });
      }
    }

    const totalOfficial = official.length;
    const matchRate = totalOfficial > 0 ? Math.round((matchedVerified / totalOfficial) * 100) : 0;

    const report: ReconciliationReport = {
      id: `rec-${Date.now()}`,
      reconciledAt: new Date().toISOString(),
      academicTerm,
      totalOfficial,
      totalSubmissions: termSubmissions.length,
      matchedVerified,
      matchedPending,
      unmatchedSubmissions,
      unattributedOfficial,
      duplicateOfficial,
      matchRate,
      items,
    };

    this.data.reconciliations.unshift(report);
    this.save();
    return report;
  }

  // --- Notifications ---
  public getNotifications(userId: string, role: string): AppNotification[] {
    return this.data.notifications.filter(
      n => n.recipientUserId === userId || n.recipientUserId === 'all' || n.recipientUserId === role
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public markNotificationRead(id: string): void {
    const notif = this.data.notifications.find(n => n.id === id);
    if (notif) {
      notif.read = true;
      this.save();
    }
  }

  public markAllNotificationsRead(userId: string): void {
    for (const n of this.data.notifications) {
      if (n.recipientUserId === userId || n.recipientUserId === 'all') {
        n.read = true;
      }
    }
    this.save();
  }

  public createNotification(data: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): AppNotification {
    const notif: AppNotification = {
      ...data,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    this.data.notifications.unshift(notif);
    this.save();
    return notif;
  }

  // --- Audit Logs ---
  public getAuditLogs(filter?: {
    userId?: string;
    action?: string;
    entityType?: string;
    startDate?: string;
    endDate?: string;
  }): AuditLog[] {
    let result = [...this.data.auditLogs];
    if (filter) {
      if (filter.userId) result = result.filter(a => a.userId === filter.userId);
      if (filter.action && filter.action !== 'all') result = result.filter(a => a.action === filter.action);
      if (filter.entityType && filter.entityType !== 'all') result = result.filter(a => a.entityType === filter.entityType);
      if (filter.startDate) result = result.filter(a => a.timestamp >= filter.startDate!);
      if (filter.endDate) result = result.filter(a => a.timestamp <= filter.endDate!);
    }
    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  private logAudit(entry: Omit<AuditLog, 'id' | 'timestamp'>) {
    const item: AuditLog = {
      ...entry,
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(item);
  }

  // --- Settings & Self-Service Controls ---
  public getSettings(): SystemSettings {
    return this.data.settings;
  }

  public updateSettings(settings: Partial<SystemSettings>, actor: User): SystemSettings {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Unauthorized');
    }
    this.data.settings = { ...this.data.settings, ...settings };
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'SETTINGS_UPDATED',
      entityType: 'settings',
      entityId: 'global',
      details: `Updated settings: ${Object.keys(settings).join(', ')}`,
    });
    this.save();
    return this.data.settings;
  }

  public exportBackup(actor: User): DatabaseSchema {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Unauthorized');
    }
    return {
      ...this.data,
      users: this.data.users.map(({ password, ...safe }) => safe),
    };
  }

  public clearAllSubmissions(actor: User): void {
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      throw new Error('Unauthorized');
    }
    const count = this.data.submissions.length;
    this.data.submissions = [];
    this.data.reconciliations = [];
    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'SETTINGS_UPDATED',
      entityType: 'settings',
      entityId: 'reset-submissions',
      details: `Cleared ${count} student submission records from repository.`,
    });
    this.save();
  }

  // --- Core Calculations and Analytical Aggregations ---

  /**
   * Leadership Analytics:
   * Strictly enforces:
   * 1. Verified Registrations per EC: count of unique verified students with valid primary EC attribution.
   * 2. EC Contribution %: verified registrations attributed to EC / total verified EC-attributed registrations * 100.
   * 3. Team Contribution %: verified registrations attributed to team / total verified EC-attributed registrations * 100.
   * 4. Avg Registrations per EC: verified registrations attributed to team / number of eligible ECs assigned to team.
   * 5. EC Conversion Rate: unique verified registrations / eligible baseline * 100 (only when baseline > 0).
   */
  public getLeadershipAnalytics(filters?: {
    windowId?: string;
    teamId?: string;
    teamLeadId?: string;
    ecId?: string;
    startDate?: string;
    endDate?: string;
    channel?: string;
  }) {
    // 1. Get filtered submissions
    const allFiltered = this.getSubmissions({
      windowId: filters?.windowId,
      teamId: filters?.teamId,
      teamLeadId: filters?.teamLeadId,
      ecId: filters?.ecId,
      startDate: filters?.startDate,
      endDate: filters?.endDate,
      channel: filters?.channel,
    });

    // Submissions that are verified (deduplicated by studentIdNumber + windowId)
    // To ensure exactly 1 registration count per unique student per window:
    const verifiedUniqueMap = new Map<string, StudentSubmission>();
    for (const sub of allFiltered) {
      if (sub.status === 'verified') {
        const key = `${sub.studentIdNumber.toUpperCase()}_${sub.registrationWindowId}`;
        // If not already registered, or if this is the primary attributed record:
        if (!verifiedUniqueMap.has(key) || sub.id === sub.duplicateOfId) {
          verifiedUniqueMap.set(key, sub);
        }
      }
    }
    const verifiedSubmissions = Array.from(verifiedUniqueMap.values());
    const totalVerified = verifiedSubmissions.length;
    const totalSubmissions = allFiltered.length;
    const totalPending = allFiltered.filter(s => s.status === 'pending').length;
    const totalRejected = allFiltered.filter(s => s.status === 'rejected').length;

    // Active ECs and Teams
    const allActiveECs = this.data.users.filter(u => u.role === 'ec' && u.status === 'active');
    const scopedActiveECs = filters?.teamId && filters.teamId !== 'all'
      ? allActiveECs.filter(u => u.teamId === filters.teamId)
      : allActiveECs;
    const activeTeams = this.data.teams.filter(t => t.active);

    const avgRegistrationsPerActiveEc = scopedActiveECs.length > 0 
      ? Number((totalVerified / scopedActiveECs.length).toFixed(1)) 
      : 0;

    // Individual EC Performance Table (only populated with real approved ECs in current scope)
    const ecStatsMap = new Map<string, {
      ec: User;
      verified: number;
      pending: number;
      rejected: number;
      total: number;
      lastSubmission?: string;
    }>();

    for (const ec of scopedActiveECs) {
      ecStatsMap.set(ec.id, {
        ec,
        verified: 0,
        pending: 0,
        rejected: 0,
        total: 0,
        lastSubmission: undefined,
      });
    }

    // Populate counts based on primary attributed EC for verified records
    for (const sub of verifiedSubmissions) {
      const stat = ecStatsMap.get(sub.primaryAttributedEcId);
      if (stat) {
        stat.verified += 1;
      }
    }

    // Populate pending, rejected, and last submission based on EC who submitted
    for (const sub of allFiltered) {
      const stat = ecStatsMap.get(sub.ecId);
      if (stat) {
        stat.total += 1;
        if (sub.status === 'pending') stat.pending += 1;
        if (sub.status === 'rejected') stat.rejected += 1;
        if (!stat.lastSubmission || sub.submissionDate > stat.lastSubmission) {
          stat.lastSubmission = sub.submissionDate;
        }
      }
    }

    const ecPerformanceList: ECPerformanceStat[] = Array.from(ecStatsMap.values())
      .map(entry => {
        const contributionPct = totalVerified > 0 
          ? Number(((entry.verified / totalVerified) * 100).toFixed(1))
          : 0;
        const conversionRate = entry.ec.eligibleStudentsBaseline > 0
          ? Number(((entry.verified / entry.ec.eligibleStudentsBaseline) * 100).toFixed(1))
          : undefined;

        return {
          rank: 0, // Assigned after sorting
          ecId: entry.ec.id,
          ecName: entry.ec.name,
          teamId: entry.ec.teamId || '',
          teamName: entry.ec.teamName || '',
          teamLeadName: (entry.ec.teamLeadName && entry.ec.teamLeadName !== 'Unassigned'
            ? entry.ec.teamLeadName
            : resolveTeamLead(this.data.teams.find(t => t.id === entry.ec.teamId)).teamLeadName) || entry.ec.teamName || 'Team Lead',
          verifiedCount: entry.verified,
          pendingCount: entry.pending,
          rejectedCount: entry.rejected,
          totalSubmissions: entry.total,
          contributionPct,
          lastSubmissionDate: entry.lastSubmission,
          conversionRate,
          eligibleBaseline: entry.ec.eligibleStudentsBaseline,
        };
      })
      .sort((a, b) => b.verifiedCount - a.verifiedCount || b.totalSubmissions - a.totalSubmissions);

    // Assign 1-indexed ranks
    ecPerformanceList.forEach((stat, idx) => {
      stat.rank = idx + 1;
    });

    // Team Performance Aggregations (computed across all teams for selected window/dates/channel so managers can compare & switch teams)
    const teamCompareBase = this.getSubmissions({
      windowId: filters?.windowId,
      ecId: filters?.ecId,
      startDate: filters?.startDate,
      endDate: filters?.endDate,
      channel: filters?.channel,
    });
    const teamCompareVerifiedMap = new Map<string, StudentSubmission>();
    for (const sub of teamCompareBase) {
      if (sub.status === 'verified') {
        const key = `${sub.studentIdNumber.toUpperCase()}_${sub.registrationWindowId}`;
        if (!teamCompareVerifiedMap.has(key) || sub.id === sub.duplicateOfId) {
          teamCompareVerifiedMap.set(key, sub);
        }
      }
    }
    const teamCompareVerified = Array.from(teamCompareVerifiedMap.values());
    const deptVerifiedTotal = teamCompareVerified.length;

    const teamStatsList: TeamPerformanceStat[] = activeTeams.map(team => {
      const teamEcs = allActiveECs.filter(ec => ec.teamId === team.id);
      const teamVerified = teamCompareVerified.filter(s => s.primaryAttributedTeamId === team.id).length;
      const teamFiltered = teamCompareBase.filter(s => s.teamId === team.id);
      const pending = teamFiltered.filter(s => s.status === 'pending').length;
      const rejected = teamFiltered.filter(s => s.status === 'rejected').length;

      const teamContributionPct = deptVerifiedTotal > 0
        ? Number(((teamVerified / deptVerifiedTotal) * 100).toFixed(1))
        : 0;

      const avgRegistrationsPerEc = teamEcs.length > 0
        ? Number((teamVerified / teamEcs.length).toFixed(1))
        : 0;

      return {
        teamId: team.id,
        teamName: team.name,
        teamLeadId: team.teamLeadId,
        teamLeadName: team.teamLeadName,
        ecCount: teamEcs.length,
        verifiedCount: teamVerified,
        pendingCount: pending,
        rejectedCount: rejected,
        avgRegistrationsPerEc,
        teamContributionPct,
      };
    }).sort((a, b) => b.verifiedCount - a.verifiedCount);

    // Trends by Date (Daily velocity)
    const dateMap = new Map<string, { date: string; verified: number; submissions: number }>();
    for (const sub of allFiltered) {
      const day = sub.studentRegistrationDate || sub.submissionDate.substring(0, 10);
      if (!dateMap.has(day)) {
        dateMap.set(day, { date: day, verified: 0, submissions: 0 });
      }
      const entry = dateMap.get(day)!;
      entry.submissions += 1;
      if (sub.status === 'verified') {
        entry.verified += 1;
      }
    }
    const trendsByDate = Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Channel Distribution
    const channelMap = new Map<string, number>();
    for (const sub of allFiltered) {
      channelMap.set(sub.outreachChannel, (channelMap.get(sub.outreachChannel) || 0) + 1);
    }
    const channelDistribution = Array.from(channelMap.entries()).map(([channel, count]) => ({
      channel,
      count,
      percentage: totalSubmissions > 0 ? Number(((count / totalSubmissions) * 100).toFixed(1)) : 0,
    }));

    return {
      summary: {
        totalVerified,
        totalSubmissions,
        totalPending,
        totalRejected,
        activeEcsCount: scopedActiveECs.length,
        activeTeamsCount: activeTeams.length,
        avgRegistrationsPerActiveEc,
        departmentAttributionRate: totalSubmissions > 0 ? Number(((totalVerified / totalSubmissions) * 100).toFixed(1)) : 0,
      },
      ecRankings: ecPerformanceList,
      teamPerformance: teamStatsList,
      trendsByDate,
      channelDistribution,
    };
  }

  // All-time and Historical window comparisons
  public getHistoricalAnalytics() {
    const windows = this.data.windows;
    const windowComparisons = windows.map(win => {
      const windowSubs = this.data.submissions.filter(s => s.registrationWindowId === win.id);
      
      const uniqueVerified = new Map<string, StudentSubmission>();
      for (const s of windowSubs) {
        if (s.status === 'verified') {
          uniqueVerified.set(s.studentIdNumber.toUpperCase(), s);
        }
      }
      const verifiedCount = uniqueVerified.size;

      return {
        windowId: win.id,
        windowName: win.name,
        academicTerm: win.academicTerm,
        status: win.status,
        totalSubmissions: windowSubs.length,
        verifiedCount,
        pendingCount: windowSubs.filter(s => s.status === 'pending').length,
        rejectedCount: windowSubs.filter(s => s.status === 'rejected').length,
      };
    });

    // Top improvers comparison: compare latest two blocks/windows dynamically
    const currentWin = windows[1] || windows[0];
    const previousWin = windows[0];

    const improvers = this.data.users.filter(u => u.role === 'ec' && u.status === 'active').map(ec => {
      const currVerified = currentWin ? this.data.submissions.filter(
        s => s.registrationWindowId === currentWin.id && s.primaryAttributedEcId === ec.id && s.status === 'verified'
      ).length : 0;
      const prevVerified = previousWin && previousWin.id !== currentWin?.id ? this.data.submissions.filter(
        s => s.registrationWindowId === previousWin.id && s.primaryAttributedEcId === ec.id && s.status === 'verified'
      ).length : 0;
      const delta = currVerified - prevVerified;
      const pctGrowth = prevVerified > 0 ? Number(((delta / prevVerified) * 100).toFixed(0)) : (currVerified > 0 ? 100 : 0);

      return {
        ecId: ec.id,
        ecName: ec.name,
        teamName: ec.teamName || '',
        currentVerified: currVerified,
        previousVerified: prevVerified,
        delta,
        pctGrowth,
      };
    }).sort((a, b) => b.delta - a.delta);

    return {
      windowComparisons,
      topImprovers: improvers,
    };
  }
}

export const db = new Database();
