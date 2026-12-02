import crypto from 'crypto';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { AccountRequest } from '../src/types/index.js';

export interface EmailConfigStatus {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'webhook' | 'none';
  senderLabel: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: string;
  error?: string;
}

let cachedSmtpTransporter: Transporter | null = null;
let cachedSmtpKey = '';

function getTokenSecret(): string {
  return process.env.APPROVAL_TOKEN_SECRET || process.env.SESSION_SECRET || process.env.APP_URL || 'ec-tracker-approval-hmac-key';
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getEmailConfigStatus(): EmailConfigStatus {
  if (process.env.RESEND_API_KEY) {
    return {
      configured: true,
      provider: 'resend',
      senderLabel: process.env.MAIL_FROM || 'EC Tracker <onboarding@resend.dev>',
    };
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      configured: true,
      provider: 'smtp',
      senderLabel: process.env.MAIL_FROM || process.env.SMTP_USER,
    };
  }
  if (process.env.APPROVAL_WEBHOOK_URL) {
    return {
      configured: true,
      provider: 'webhook',
      senderLabel: 'Webhook Relay',
    };
  }
  return {
    configured: false,
    provider: 'none',
    senderLabel: 'Not configured',
  };
}

function getSmtpTransporter(): Transporter {
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const host = process.env.SMTP_HOST || (user.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : 'smtp.gmail.com');
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;
  const key = `${host}:${port}:${user}:${pass.length}`;

  if (cachedSmtpTransporter && cachedSmtpKey === key) {
    return cachedSmtpTransporter;
  }

  cachedSmtpTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 7000,
    auth: { user, pass },
  });
  cachedSmtpKey = key;
  return cachedSmtpTransporter;
}

export function createApprovalToken(requestId: string, action: 'approve' | 'reject'): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = `${requestId}.${action}.${exp}`;
  const sig = crypto.createHmac('sha256', getTokenSecret()).update(payload).digest('base64url');
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export function verifyApprovalToken(token: string): { requestId: string; action: 'approve' | 'reject' } | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split('.');
    if (parts.length !== 4) return null;
    const [requestId, action, expStr, providedSig] = parts;
    if (action !== 'approve' && action !== 'reject') return null;

    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return null;

    const payload = `${requestId}.${action}.${expStr}`;
    const expectedSig = crypto.createHmac('sha256', getTokenSecret()).update(payload).digest('base64url');

    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return { requestId, action };
  } catch {
    return null;
  }
}

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<EmailSendResult> {
  const status = getEmailConfigStatus();

  if (!status.configured) {
    return {
      sent: false,
      provider: 'none',
      error: 'Email delivery credentials (RESEND_API_KEY or SMTP_USER/SMTP_PASS) are not configured in server secrets.',
    };
  }

  if (status.provider === 'resend') {
    try {
      const from = process.env.MAIL_FROM || 'EC Registration Tracker <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
          ...(options.replyTo ? { reply_to: options.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        const errBody = await res.text();
        return { sent: false, provider: 'resend', error: `Resend API error (${res.status}): ${errBody}` };
      }
      return { sent: true, provider: 'resend' };
    } catch (err: any) {
      return { sent: false, provider: 'resend', error: err.message || 'Failed to reach Resend API' };
    }
  }

  if (status.provider === 'smtp') {
    try {
      const transporter = getSmtpTransporter();
      const from = process.env.MAIL_FROM || `"EC Registration Tracker" <${process.env.SMTP_USER}>`;
      await transporter.sendMail({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: any) {
      return { sent: false, provider: 'smtp', error: err.message || 'SMTP delivery failed' };
    }
  }

  if (status.provider === 'webhook' && process.env.APPROVAL_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.APPROVAL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        return { sent: false, provider: 'webhook', error: `Webhook returned ${res.status}` };
      }
      return { sent: true, provider: 'webhook' };
    } catch (err: any) {
      return { sent: false, provider: 'webhook', error: err.message || 'Webhook dispatch failed' };
    }
  }

  return { sent: false, provider: 'none', error: 'No email transport available' };
}

export async function sendAccountRequestEmail(
  reqData: AccountRequest,
  approverEmail: string,
  baseUrl: string,
  portalName = 'EC Registration Performance Tracker'
): Promise<EmailSendResult> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const approveToken = createApprovalToken(reqData.id, 'approve');
  const rejectToken = createApprovalToken(reqData.id, 'reject');
  const approveUrl = `${cleanBase}/api/account-requests/email-action?token=${encodeURIComponent(approveToken)}`;
  const rejectUrl = `${cleanBase}/api/account-requests/email-action?token=${encodeURIComponent(rejectToken)}`;

  const roleLabel = reqData.requestedRole === 'leadership' ? 'Leadership' : 'Enrollment Counselor';
  const safeName = escapeHtml(reqData.name);
  const safeEmail = escapeHtml(reqData.email);
  const safeTitle = escapeHtml(reqData.title);
  const safeTeam = escapeHtml(reqData.requestedTeamName || 'General');
  const safeReason = escapeHtml(reqData.reason);
  const safePortal = escapeHtml(portalName);

  const subject = `[Action Required] Portal Access Request: ${reqData.name} (${roleLabel})`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: #0f172a; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #93c5fd; font-weight: 700;">${safePortal}</div>
        <h2 style="margin: 6px 0 0; font-size: 18px;">New Account Access Request</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
        <p style="margin: 0 0 16px; font-size: 14px; color: #334155;">
          <strong>${safeName}</strong> has requested access to the portal and is awaiting your approval.
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
          <tr><td style="padding: 8px 0; color: #64748b; width: 140px;">Applicant Name</td><td style="padding: 8px 0; font-weight: 600; color: #0f172a;">${safeName}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Applicant Email</td><td style="padding: 8px 0; font-family: monospace; color: #0f172a;">${safeEmail}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Requested Role</td><td style="padding: 8px 0; font-weight: 600; color: #1d4ed8;">${escapeHtml(roleLabel)}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Job Title</td><td style="padding: 8px 0; color: #0f172a;">${safeTitle}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Assigned Team</td><td style="padding: 8px 0; color: #0f172a;">${safeTeam}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b; vertical-align: top;">Justification</td><td style="padding: 8px 0; color: #334155;">${safeReason}</td></tr>
        </table>

        <div style="margin: 24px 0 16px;">
          <a href="${approveUrl}" style="display: inline-block; background: #059669; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 20px; border-radius: 8px; margin-right: 10px;">
            Approve Access Immediately
          </a>
          <a href="${rejectUrl}" style="display: inline-block; background: #fee2e2; color: #b91c1c; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 18px; border-radius: 8px; border: 1px solid #fecaca;">
            Decline Request
          </a>
        </div>

        <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">
          Or review all pending requests inside the <a href="${escapeHtml(cleanBase)}" style="color: #2563eb; text-decoration: underline;">Leadership &amp; Executive Suite</a>.
        </p>
      </div>
    </div>
  `;

  const text = [
    `${portalName} - New Account Access Request`,
    `Applicant: ${reqData.name} (${reqData.email})`,
    `Requested Role: ${roleLabel}`,
    `Job Title: ${reqData.title}`,
    `Assigned Team: ${reqData.requestedTeamName || 'General'}`,
    `Justification: ${reqData.reason}`,
    '',
    `Approve Access Immediately: ${approveUrl}`,
    `Decline Request: ${rejectUrl}`,
    `Open Portal: ${cleanBase}`,
  ].join('\n');

  return sendEmail({
    to: approverEmail,
    subject,
    html,
    text,
    replyTo: reqData.email,
  });
}

export async function sendApprovalResultEmail(
  applicantEmail: string,
  applicantName: string,
  approved: boolean,
  baseUrl: string,
  portalName = 'EC Registration Performance Tracker',
  reason?: string
): Promise<EmailSendResult> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const safeName = escapeHtml(applicantName);
  const safePortal = escapeHtml(portalName);

  const subject = approved
    ? `Access Approved: ${portalName}`
    : `Access Request Update: ${portalName}`;

  const html = approved
    ? `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin: 0 0 12px; color: #059669; font-size: 18px;">Your Account Access Has Been Approved</h2>
        <p style="font-size: 14px; color: #334155;">Hello ${safeName},</p>
        <p style="font-size: 14px; color: #334155;">Your access to <strong>${safePortal}</strong> is now active. You can sign in immediately using your registered email and password.</p>
        <p style="margin: 20px 0;"><a href="${escapeHtml(cleanBase)}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 11px 18px; border-radius: 8px;">Sign In to Portal</a></p>
      </div>
    `
    : `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin: 0 0 12px; color: #b91c1c; font-size: 18px;">Access Request Declined</h2>
        <p style="font-size: 14px; color: #334155;">Hello ${safeName},</p>
        <p style="font-size: 14px; color: #334155;">Your request for ${safePortal} was declined.${reason ? ` Reason: ${escapeHtml(reason)}` : ''}</p>
      </div>
    `;

  const text = approved
    ? `Hello ${applicantName}, your access to ${portalName} has been approved. Sign in at: ${cleanBase}`
    : `Hello ${applicantName}, your access request to ${portalName} was declined.${reason ? ` Reason: ${reason}` : ''}`;

  return sendEmail({ to: applicantEmail, subject, html, text });
}
