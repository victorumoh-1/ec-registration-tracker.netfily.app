import { 
  User, Team, RegistrationWindow, StudentSubmission, AuditLog, 
  AppNotification, OfficialRegistration, ReconciliationReport, SystemSettings,
  ECPerformanceStat, TeamPerformanceStat, AccountRequest
} from '../types/index.ts';

let currentActorId = '';

export function setApiActorId(userId: string) {
  currentActorId = userId;
  if (userId) {
    try { sessionStorage.setItem('ec_tracker_actor_id', userId); } catch (e) {}
  } else {
    try { sessionStorage.removeItem('ec_tracker_actor_id'); } catch (e) {}
  }
}

export function getApiActorId(): string {
  if (!currentActorId) {
    try { currentActorId = sessionStorage.getItem('ec_tracker_actor_id') || ''; } catch (e) {}
  }
  return currentActorId;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const actorId = getApiActorId();
  const headers = {
    'Content-Type': 'application/json',
    ...(actorId ? { 'X-User-Id': actorId } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const rawText = await response.text();
  let data: any = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(
        `Backend API returned a non-JSON response (${response.status} ${response.statusText || 'Error'}). This app requires its Node.js/Express server (server.ts) to be running.`
      );
    }
  }

  if (!data) {
    throw new Error(
      `Backend API returned an empty response (${response.status} ${response.statusText || 'Error'}). Make sure the Node.js server (server.ts) is running and handling /api routes.`
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `API error: ${response.statusText}`);
  }
  return data;
}

export const api = {
  // Authentication
  async login(email: string, password: string, portal: 'ec' | 'leadership'): Promise<User> {
    const res = await request<{ success: boolean; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, portal }),
    });
    setApiActorId(res.user.id);
    return res.user;
  },

  async registerAccount(data: {
    name: string;
    email: string;
    password: string;
    requestedRole: string;
    requestedTeamId?: string;
    requestedTeamName?: string;
    title: string;
    phone?: string;
    reason: string;
  }): Promise<{
    message: string;
    request: AccountRequest;
    emailSent?: boolean;
    emailProvider?: string;
    emailError?: string;
    approverEmail?: string;
  }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAccountRequests(): Promise<AccountRequest[]> {
    const res = await request<{ success: boolean; requests: AccountRequest[] }>('/api/account-requests');
    return res.requests;
  },

  async approveAccountRequest(id: string): Promise<AccountRequest> {
    const res = await request<{ success: boolean; request: AccountRequest }>(`/api/account-requests/${id}/approve`, {
      method: 'POST',
    });
    return res.request;
  },

  async rejectAccountRequest(id: string, reason: string): Promise<AccountRequest> {
    const res = await request<{ success: boolean; request: AccountRequest }>(`/api/account-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return res.request;
  },

  // Current user
  async getCurrentUser(): Promise<User> {
    const res = await request<{ success: boolean; user: User }>('/api/auth/me');
    return res.user;
  },

  // Users
  async getUsers(): Promise<User[]> {
    const res = await request<{ success: boolean; users: User[] }>('/api/users');
    return res.users;
  },

  async createUser(userData: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    const res = await request<{ success: boolean; user: User }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return res.user;
  },

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const res = await request<{ success: boolean; user: User }>(`/api/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.user;
  },

  // Teams
  async getTeams(): Promise<Team[]> {
    const res = await request<{ success: boolean; teams: Team[] }>('/api/teams');
    return res.teams;
  },

  async createTeam(teamData: Omit<Team, 'id' | 'createdAt'>): Promise<Team> {
    const res = await request<{ success: boolean; team: Team }>('/api/teams', {
      method: 'POST',
      body: JSON.stringify(teamData),
    });
    return res.team;
  },

  async updateTeam(id: string, updates: Partial<Team>): Promise<Team> {
    const res = await request<{ success: boolean; team: Team }>(`/api/teams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.team;
  },

  async deleteTeam(id: string): Promise<void> {
    await request(`/api/teams/${id}`, { method: 'DELETE' });
  },

  // Registration Windows
  async getWindows(): Promise<RegistrationWindow[]> {
    const res = await request<{ success: boolean; windows: RegistrationWindow[] }>('/api/windows');
    return res.windows;
  },

  async createWindow(data: Omit<RegistrationWindow, 'id' | 'createdAt'>): Promise<RegistrationWindow> {
    const res = await request<{ success: boolean; window: RegistrationWindow }>('/api/windows', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.window;
  },

  async updateWindow(id: string, updates: Partial<RegistrationWindow>): Promise<RegistrationWindow> {
    const res = await request<{ success: boolean; window: RegistrationWindow }>(`/api/windows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.window;
  },

  // Submissions
  async getSubmissions(params?: Record<string, string | undefined>): Promise<StudentSubmission[]> {
    const cleanParams: Record<string, string> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== '') cleanParams[k] = v;
      }
    }
    const query = Object.keys(cleanParams).length > 0 ? '?' + new URLSearchParams(cleanParams).toString() : '';
    const res = await request<{ success: boolean; submissions: StudentSubmission[] }>(`/api/submissions${query}`);
    return res.submissions;
  },

  async getSubmissionById(id: string): Promise<{ submission: StudentSubmission; relatedInteractions: StudentSubmission[] }> {
    return request<{ success: boolean; submission: StudentSubmission; relatedInteractions: StudentSubmission[] }>(`/api/submissions/${id}`);
  },

  async checkDuplicate(windowId: string, studentId: string): Promise<{
    isDuplicate: boolean;
    count: number;
    existingSubmissions: Array<{ id: string; ecName: string; outreachDate: string; channel: string; status: string }>;
  }> {
    return request(`/api/submissions/check-duplicate/${encodeURIComponent(windowId)}/${encodeURIComponent(studentId)}`);
  },

  async createSubmission(input: {
    studentName: string;
    studentIdNumber: string;
    registrationWindowId: string;
    studentRegistrationDate: string;
    outreachDate: string;
    outreachChannel: string;
    assistanceDescription: string;
    additionalNotes?: string;
    customFieldValues?: Record<string, string>;
  }): Promise<{ submission: StudentSubmission; isDuplicate: boolean; warning?: string }> {
    return request('/api/submissions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async verifySubmission(id: string, comments?: string): Promise<StudentSubmission> {
    const res = await request<{ success: boolean; submission: StudentSubmission }>(`/api/submissions/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ comments }),
    });
    return res.submission;
  },

  async rejectSubmission(id: string, reason: string): Promise<StudentSubmission> {
    const res = await request<{ success: boolean; submission: StudentSubmission }>(`/api/submissions/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return res.submission;
  },

  async overrideAttribution(id: string, newEcId: string, reason: string): Promise<StudentSubmission> {
    const res = await request<{ success: boolean; submission: StudentSubmission }>(`/api/submissions/${id}/override-attribution`, {
      method: 'POST',
      body: JSON.stringify({ newEcId, reason }),
    });
    return res.submission;
  },

  // Leadership Analytics
  async getLeadershipAnalytics(filters?: Record<string, string | undefined>): Promise<{
    summary: {
      totalVerified: number;
      totalSubmissions: number;
      totalPending: number;
      totalRejected: number;
      activeEcsCount: number;
      activeTeamsCount: number;
      avgRegistrationsPerActiveEc: number;
      departmentAttributionRate: number;
    };
    ecRankings: ECPerformanceStat[];
    teamPerformance: TeamPerformanceStat[];
    trendsByDate: Array<{ date: string; verified: number; submissions: number }>;
    channelDistribution: Array<{ channel: string; count: number; percentage: number }>;
  }> {
    const cleanParams: Record<string, string> = {};
    if (filters) {
      for (const [k, v] of Object.entries(filters)) {
        if (v !== undefined && v !== '') cleanParams[k] = v;
      }
    }
    const query = Object.keys(cleanParams).length > 0 ? '?' + new URLSearchParams(cleanParams).toString() : '';
    const res = await request<{ success: boolean; analytics: any }>(`/api/analytics/leadership${query}`);
    return res.analytics;
  },

  async getHistoricalAnalytics(): Promise<{
    windowComparisons: Array<{
      windowId: string;
      windowName: string;
      academicTerm: string;
      status: string;
      totalSubmissions: number;
      verifiedCount: number;
      pendingCount: number;
      rejectedCount: number;
    }>;
    topImprovers: Array<{
      ecId: string;
      ecName: string;
      teamName: string;
      currentVerified: number;
      previousVerified: number;
      delta: number;
      pctGrowth: number;
    }>;
  }> {
    const res = await request<{ success: boolean; historical: any }>('/api/analytics/historical');
    return res.historical;
  },

  // Reconciliation
  async getOfficialRegistrations(): Promise<OfficialRegistration[]> {
    const res = await request<{ success: boolean; officialRegistrations: OfficialRegistration[] }>('/api/reconciliation');
    return res.officialRegistrations;
  },

  async importOfficialRegistrations(records: Array<Omit<OfficialRegistration, 'id'>>): Promise<{ importedCount: number; duplicates: number }> {
    return request('/api/reconciliation/import', {
      method: 'POST',
      body: JSON.stringify({ records }),
    });
  },

  async runReconciliation(academicTerm: string): Promise<ReconciliationReport> {
    const res = await request<{ success: boolean; report: ReconciliationReport }>('/api/reconciliation/run', {
      method: 'POST',
      body: JSON.stringify({ academicTerm }),
    });
    return res.report;
  },

  // Notifications
  async getNotifications(): Promise<AppNotification[]> {
    const res = await request<{ success: boolean; notifications: AppNotification[] }>('/api/notifications');
    return res.notifications;
  },

  async markNotificationRead(id: string): Promise<void> {
    await request(`/api/notifications/${id}/read`, { method: 'POST' });
  },

  async markAllNotificationsRead(): Promise<void> {
    await request('/api/notifications/read-all', { method: 'POST' });
  },

  // Audit Logs
  async getAuditLogs(filters?: Record<string, string>): Promise<AuditLog[]> {
    const query = filters ? '?' + new URLSearchParams(filters).toString() : '';
    const res = await request<{ success: boolean; logs: AuditLog[] }>(`/api/audit-logs${query}`);
    return res.logs;
  },

  // Settings
  async getSettings(): Promise<SystemSettings> {
    const res = await request<{ success: boolean; settings: SystemSettings }>('/api/settings');
    return res.settings;
  },

  async updateSettings(settings: Partial<SystemSettings>): Promise<SystemSettings> {
    const res = await request<{ success: boolean; settings: SystemSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    return res.settings;
  },

  async exportBackup(): Promise<any> {
    const res = await request<{ success: boolean; backup: any }>('/api/settings/export-backup');
    return res.backup;
  },

  async getEmailStatus(): Promise<{
    configured: boolean;
    provider: 'resend' | 'smtp' | 'webhook' | 'none';
    senderLabel: string;
    approverEmail: string;
  }> {
    return request('/api/settings/email-status');
  },

  async sendTestEmail(): Promise<{
    sent: boolean;
    provider: string;
    error?: string;
    approverEmail: string;
  }> {
    return request('/api/settings/test-email', { method: 'POST' });
  },

  async clearAllSubmissions(): Promise<void> {
    await request('/api/settings/clear-submissions', { method: 'POST' });
  },
};
