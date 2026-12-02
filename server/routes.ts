import { Router, Request, Response } from 'express';
import { db } from './db.js';
import { broadcastEvent } from './realtime.js';
import {
  escapeHtml,
  getEmailConfigStatus,
  sendAccountRequestEmail,
  sendApprovalResultEmail,
  sendEmail,
  verifyApprovalToken,
} from './mailer.js';
import { User } from '../src/types/index.js';

export const apiRouter = Router();

function getPublicBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL;
  if (envUrl && envUrl.startsWith('http') && !envUrl.includes('MY_APP_URL')) {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

// Helper to authenticate user from header or query param
function getActor(req: Request): User {
  const userId = (req.headers['x-user-id'] as string) || (req.query.actorId as string) || 'user-super-admin';
  const user = db.getUserById(userId);
  if (!user) {
    // Fallback to primary super admin / leadership account
    return db.getUserById('user-super-admin') || db.getUsers()[0];
  }
  return user;
}

// Login with email, password, and portal
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password, portal } = req.body;
    if (!email || !password || !portal) {
      return res.status(400).json({ success: false, message: 'Email, password, and portal selection are required.' });
    }
    const user = db.authenticateUser(email, password, portal);
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(401).json({ success: false, message: err.message });
  }
});

// Request new account access (dispatches approval email + live portal notification)
apiRouter.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, requestedRole, requestedTeamId, requestedTeamName, title, phone, reason } = req.body;
    if (!name || !email || !password || !requestedRole || !title || !reason) {
      return res.status(400).json({ success: false, message: 'Please fill in all required registration fields.' });
    }
    if (requestedRole !== 'ec' && requestedRole !== 'leadership') {
      return res.status(400).json({ success: false, message: 'Requested role must be either Leadership or Enrollment Counselor.' });
    }
    const teams = db.getTeams();
    const matchedTeam = requestedTeamId ? teams.find(t => t.id === requestedTeamId) : undefined;
    const settings = db.getSettings();
    const approverEmail = settings.approverEmail || 'uduakumoh77592@gmail.com';
    const result = db.requestAccount({
      name,
      email,
      password,
      requestedRole,
      requestedTeamId: matchedTeam?.id || requestedTeamId,
      requestedTeamName: matchedTeam?.name || requestedTeamName,
      title,
      phone,
      reason,
    });

    const baseUrl = getPublicBaseUrl(req);
    const mailRes = await sendAccountRequestEmail(
      result.request,
      approverEmail,
      baseUrl,
      settings.portalDisplayName || 'EC Registration Performance Tracker'
    );

    const deliveryStatus: 'sent' | 'not_configured' | 'failed' = mailRes.sent
      ? 'sent'
      : mailRes.provider === 'none'
      ? 'not_configured'
      : 'failed';
    db.updateAccountRequestDelivery(result.request.id, deliveryStatus, mailRes.error);

    broadcastEvent('account_request:created', { request: result.request });
    broadcastEvent('notification:updated');

    res.json({
      success: true,
      emailSent: mailRes.sent,
      emailProvider: mailRes.provider,
      emailError: mailRes.error,
      approverEmail,
      message: mailRes.sent
        ? `Access request submitted and emailed immediately to ${approverEmail} for approval.`
        : `Access request submitted to the Leadership Portal queue for ${approverEmail} (live email delivery is not configured yet in server Secrets).`,
      request: result.request,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// One-click signed approval/rejection directly from administrator email
apiRouter.get('/account-requests/email-action', (req: Request, res: Response) => {
  const token = String(req.query.token || '');
  const verified = verifyApprovalToken(token);
  const baseUrl = getPublicBaseUrl(req);

  const renderHtml = (title: string, heading: string, body: string, isError = false) => {
    const color = isError ? '#b91c1c' : '#059669';
    return res.status(isError ? 400 : 200).send(`
      <!doctype html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
        <body style="margin:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;">
          <div style="max-width:480px;width:100%;background:#ffffff;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
            <h2 style="margin:0 0 10px;color:${color};font-size:20px;">${escapeHtml(heading)}</h2>
            <p style="margin:0 0 20px;color:#334155;font-size:14px;line-height:1.6;">${body}</p>
            <a href="${escapeHtml(baseUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:11px 18px;border-radius:8px;">Open Leadership Portal</a>
          </div>
        </body>
      </html>
    `);
  };

  if (!verified) {
    return renderHtml('Invalid Link', 'Approval Link Invalid or Expired', 'This email approval link is invalid or has expired. Please review the request directly inside the Leadership Portal.', true);
  }

  const allReqs = db.getAccountRequests();
  const target = allReqs.find(r => r.id === verified.requestId);
  if (!target) {
    return renderHtml('Not Found', 'Account Request Not Found', 'The requested account application could not be located.', true);
  }

  if (target.status !== 'pending') {
    return renderHtml(
      'Already Processed',
      `Request Already ${target.status === 'approved' ? 'Approved' : 'Declined'}`,
      `Access for <strong>${escapeHtml(target.name)}</strong> (${escapeHtml(target.email)}) was already ${escapeHtml(target.status)}.`
    );
  }

  const approver = db.getUserById('user-super-admin') || db.getUsers()[0];
  const settings = db.getSettings();

  if (verified.action === 'approve') {
    const approved = db.approveAccountRequest(target.id, approver);
    broadcastEvent('account_request:updated', { request: approved });
    broadcastEvent('user:updated');
    broadcastEvent('notification:updated');
    void sendApprovalResultEmail(target.email, target.name, true, baseUrl, settings.portalDisplayName);
    return renderHtml(
      'Access Approved',
      'Access Approved Successfully',
      `<strong>${escapeHtml(target.name)}</strong> (${escapeHtml(target.email)}) has been activated and can now sign in to the portal immediately.`
    );
  } else {
    const rejected = db.rejectAccountRequest(target.id, 'Declined via administrator approval email', approver);
    broadcastEvent('account_request:updated', { request: rejected });
    broadcastEvent('notification:updated');
    void sendApprovalResultEmail(target.email, target.name, false, baseUrl, settings.portalDisplayName, 'Declined via administrator approval email');
    return renderHtml(
      'Request Declined',
      'Account Request Declined',
      `The access request for <strong>${escapeHtml(target.name)}</strong> (${escapeHtml(target.email)}) has been declined.`
    );
  }
});

// Current user profile
apiRouter.get('/auth/me', (req: Request, res: Response) => {
  const actor = getActor(req);
  res.json({ success: true, user: actor });
});

// Account Access Requests
apiRouter.get('/account-requests', (req: Request, res: Response) => {
  const actor = getActor(req);
  if (actor.role !== 'admin' && actor.role !== 'leadership') {
    return res.status(403).json({ success: false, message: 'Unauthorized' });
  }
  const requests = db.getAccountRequests();
  res.json({ success: true, requests });
});

apiRouter.post('/account-requests/:id/approve', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Only Administrators and Leadership can approve access requests.' });
    }
    const approved = db.approveAccountRequest(req.params.id, actor);
    broadcastEvent('account_request:updated', { request: approved });
    broadcastEvent('user:updated');
    broadcastEvent('notification:updated');

    const settings = db.getSettings();
    void sendApprovalResultEmail(approved.email, approved.name, true, getPublicBaseUrl(req), settings.portalDisplayName);

    res.json({ success: true, request: approved });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.post('/account-requests/:id/reject', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Only Administrators and Leadership can reject access requests.' });
    }
    const { reason } = req.body;
    const rejected = db.rejectAccountRequest(req.params.id, reason || 'Access criteria not met.', actor);
    broadcastEvent('account_request:updated', { request: rejected });
    broadcastEvent('notification:updated');

    const settings = db.getSettings();
    void sendApprovalResultEmail(rejected.email, rejected.name, false, getPublicBaseUrl(req), settings.portalDisplayName, reason);

    res.json({ success: true, request: rejected });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Users
apiRouter.get('/users', (req: Request, res: Response) => {
  const users = db.getUsers();
  res.json({ success: true, users });
});

apiRouter.post('/users', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only Administrators can create users.' });
    }
    const user = db.createUser(req.body, actor);
    broadcastEvent('user:updated', { user });
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.put('/users/:id', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    const user = db.updateUser(req.params.id, req.body, actor);
    broadcastEvent('user:updated', { user });
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Teams
apiRouter.get('/teams', (req: Request, res: Response) => {
  const teams = db.getTeams();
  res.json({ success: true, teams });
});

apiRouter.post('/teams', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    const team = db.createTeam(req.body, actor);
    broadcastEvent('team:updated', { team });
    res.json({ success: true, team });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.put('/teams/:id', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    const team = db.updateTeam(req.params.id, req.body, actor);
    broadcastEvent('team:updated', { team });
    broadcastEvent('user:updated');
    res.json({ success: true, team });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.delete('/teams/:id', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    db.deleteTeam(req.params.id, actor);
    broadcastEvent('team:updated');
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Registration Windows
apiRouter.get('/windows', (req: Request, res: Response) => {
  const windows = db.getWindows();
  res.json({ success: true, windows });
});

apiRouter.post('/windows', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized to create registration windows' });
    }
    const window = db.createWindow(req.body, actor);
    broadcastEvent('window:updated', { window });
    res.json({ success: true, window });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.put('/windows/:id', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    const window = db.updateWindow(req.params.id, req.body, actor);
    broadcastEvent('window:updated', { window });
    res.json({ success: true, window });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Submissions
apiRouter.get('/submissions', (req: Request, res: Response) => {
  const actor = getActor(req);
  const { ecId, teamId, windowId, status, startDate, endDate, channel } = req.query as Record<string, string>;

  // Role scoping:
  // EC can only view their own submissions
  // Team Lead can view their team's submissions unless admin/leadership
  let scopedEcId: string | undefined = ecId;
  let scopedTeamId: string | undefined = teamId;
  let scopedTeamLeadId: string | undefined = undefined;

  if (actor.role === 'ec') {
    scopedEcId = actor.id;
  } else if (actor.role === 'team_lead') {
    if (!scopedTeamId) {
      scopedTeamId = actor.teamId;
      scopedTeamLeadId = actor.id;
    }
  }

  const submissions = db.getSubmissions({
    ecId: scopedEcId,
    teamId: scopedTeamId,
    teamLeadId: scopedTeamLeadId,
    windowId,
    status,
    startDate,
    endDate,
    channel,
  });

  res.json({ success: true, submissions });
});

apiRouter.get('/submissions/:id', (req: Request, res: Response) => {
  const sub = db.getSubmissionById(req.params.id);
  if (!sub) return res.status(404).json({ success: false, message: 'Submission not found' });
  
  // Find related multi-touch history for this student
  const related = db.findExistingSubmissionsForStudent(sub.studentIdNumber, sub.registrationWindowId);
  res.json({ success: true, submission: sub, relatedInteractions: related });
});

// Create submission (EC or authorized user)
apiRouter.post('/submissions', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const {
      studentName,
      studentIdNumber,
      registrationWindowId,
      studentRegistrationDate,
      outreachDate,
      outreachChannel,
      assistanceDescription,
      additionalNotes,
      customFieldValues,
    } = req.body;

    if (!studentName || !studentIdNumber || !registrationWindowId || !studentRegistrationDate || !outreachDate || !outreachChannel || !assistanceDescription) {
      return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
    }

    const result = db.createSubmission({
      studentName,
      studentIdNumber,
      registrationWindowId,
      studentRegistrationDate,
      outreachDate,
      outreachChannel,
      assistanceDescription,
      additionalNotes,
      customFieldValues,
    }, actor);

    broadcastEvent('submission:created', { submission: result.submission });
    broadcastEvent('notification:updated');
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Check duplicate student before submitting (interactive check)
apiRouter.get('/submissions/check-duplicate/:windowId/:studentId', (req: Request, res: Response) => {
  const { windowId, studentId } = req.params;
  const existing = db.findExistingSubmissionsForStudent(studentId, windowId);
  res.json({
    isDuplicate: existing.length > 0,
    count: existing.length,
    existingSubmissions: existing.map(e => ({
      id: e.id,
      ecName: e.ecName,
      outreachDate: e.outreachDate,
      channel: e.outreachChannel,
      status: e.status,
    })),
  });
});

// Verify submission
apiRouter.post('/submissions/:id/verify', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const { comments } = req.body;
    const verified = db.verifySubmission(req.params.id, comments, actor);
    broadcastEvent('submission:updated', { submission: verified });
    broadcastEvent('notification:updated');
    res.json({ success: true, submission: verified });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Reject submission
apiRouter.post('/submissions/:id/reject', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const { reason } = req.body;
    const rejected = db.rejectSubmission(req.params.id, reason, actor);
    broadcastEvent('submission:updated', { submission: rejected });
    broadcastEvent('notification:updated');
    res.json({ success: true, submission: rejected });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Manual attribution override
apiRouter.post('/submissions/:id/override-attribution', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const { newEcId, reason } = req.body;
    if (!newEcId || !reason) {
      return res.status(400).json({ success: false, message: 'New EC and audit reason are required.' });
    }
    const updated = db.overrideAttribution(req.params.id, newEcId, reason, actor);
    broadcastEvent('submission:updated', { submission: updated });
    broadcastEvent('notification:updated');
    res.json({ success: true, submission: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Leadership Dashboard Analytics
apiRouter.get('/analytics/leadership', (req: Request, res: Response) => {
  const actor = getActor(req);
  if (actor.role === 'ec') {
    return res.status(403).json({ success: false, message: 'Access restricted to Leadership, Team Leads, and Admins.' });
  }

  const { windowId, teamId, ecId, startDate, endDate, channel } = req.query as Record<string, string>;

  // If actor is team_lead, restrict to their team by default
  let effectiveTeamId: string | undefined = teamId;
  if (actor.role === 'team_lead' && !effectiveTeamId) {
    effectiveTeamId = actor.teamId;
  }

  const analytics = db.getLeadershipAnalytics({
    windowId,
    teamId: effectiveTeamId,
    ecId,
    startDate,
    endDate,
    channel,
  });

  res.json({ success: true, analytics });
});

// Historical Window Comparisons & All-Time Performance
apiRouter.get('/analytics/historical', (req: Request, res: Response) => {
  const actor = getActor(req);
  if (actor.role === 'ec') {
    return res.status(403).json({ success: false, message: 'Access restricted.' });
  }
  const historical = db.getHistoricalAnalytics();
  res.json({ success: true, historical });
});

// Official SIS Reconciliation
apiRouter.get('/reconciliation', (req: Request, res: Response) => {
  const official = db.getOfficialRegistrations();
  res.json({ success: true, officialRegistrations: official });
});

apiRouter.post('/reconciliation/import', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or empty records array' });
    }
    const result = db.importOfficialRegistrations(records, actor);
    broadcastEvent('reconciliation:updated');
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.post('/reconciliation/run', (req: Request, res: Response) => {
  try {
    const { academicTerm } = req.body;
    if (!academicTerm) {
      return res.status(400).json({ success: false, message: 'Academic Term is required' });
    }
    const report = db.runReconciliation(academicTerm);
    broadcastEvent('reconciliation:updated');
    res.json({ success: true, report });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Notifications
apiRouter.get('/notifications', (req: Request, res: Response) => {
  const actor = getActor(req);
  const notifications = db.getNotifications(actor.id, actor.role);
  res.json({ success: true, notifications });
});

apiRouter.post('/notifications/:id/read', (req: Request, res: Response) => {
  db.markNotificationRead(req.params.id);
  broadcastEvent('notification:updated');
  res.json({ success: true });
});

apiRouter.post('/notifications/read-all', (req: Request, res: Response) => {
  const actor = getActor(req);
  db.markAllNotificationsRead(actor.id);
  broadcastEvent('notification:updated');
  res.json({ success: true });
});

// Audit Logs
apiRouter.get('/audit-logs', (req: Request, res: Response) => {
  const actor = getActor(req);
  if (actor.role !== 'admin' && actor.role !== 'leadership') {
    return res.status(403).json({ success: false, message: 'Unauthorized' });
  }
  const { userId, action, entityType, startDate, endDate } = req.query as Record<string, string>;
  const logs = db.getAuditLogs({ userId, action, entityType, startDate, endDate });
  res.json({ success: true, logs });
});

// Settings & Self-Service Data Controls
apiRouter.get('/settings', (req: Request, res: Response) => {
  res.json({ success: true, settings: db.getSettings() });
});

apiRouter.put('/settings', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const settings = db.updateSettings(req.body, actor);
    broadcastEvent('settings:updated', { settings });
    res.json({ success: true, settings });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.get('/settings/export-backup', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const backup = db.exportBackup(actor);
    res.json({ success: true, backup });
  } catch (err: any) {
    res.status(403).json({ success: false, message: err.message });
  }
});

apiRouter.get('/settings/email-status', (req: Request, res: Response) => {
  const actor = getActor(req);
  if (actor.role !== 'admin' && actor.role !== 'leadership') {
    return res.status(403).json({ success: false, message: 'Unauthorized' });
  }
  const status = getEmailConfigStatus();
  const approverEmail = db.getSettings().approverEmail || 'uduakumoh77592@gmail.com';
  res.json({ success: true, ...status, approverEmail });
});

apiRouter.post('/settings/test-email', async (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin' && actor.role !== 'leadership') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    const settings = db.getSettings();
    const approverEmail = settings.approverEmail || 'uduakumoh77592@gmail.com';
    const portalName = settings.portalDisplayName || 'EC Registration Performance Tracker';
    const baseUrl = getPublicBaseUrl(req);
    const result = await sendEmail({
      to: approverEmail,
      subject: `Test Alert: ${portalName} Email Delivery Connected`,
      html: `<div style="font-family:sans-serif;padding:20px;max-width:520px;border:1px solid #e2e8f0;border-radius:10px;"><h3 style="margin-top:0;color:#059669;">Email Delivery Verified</h3><p>Account approval notifications for <strong>${escapeHtml(portalName)}</strong> are configured and delivering rapidly to <strong>${escapeHtml(approverEmail)}</strong>.</p><p><a href="${escapeHtml(baseUrl)}">Open Portal</a></p></div>`,
      text: `Email delivery verified for ${portalName}. Approval notifications will arrive immediately at ${approverEmail}. Portal: ${baseUrl}`,
    });
    res.json({ success: true, ...result, approverEmail });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

apiRouter.post('/settings/clear-submissions', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    db.clearAllSubmissions(actor);
    broadcastEvent('submissions:cleared');
    broadcastEvent('notification:updated');
    res.json({ success: true });
  } catch (err: any) {
    res.status(403).json({ success: false, message: err.message });
  }
});
