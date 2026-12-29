import crypto from 'node:crypto';
import { logAudit } from '../utils/logger.js';

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

export class ConfirmationStore {
  constructor() {
    this.proposals = new Map();
  }

  createProposal({ uid, companyId, role, toolName, args, summary, ttlMs = DEFAULT_TTL_MS }) {
    const token = crypto.randomBytes(24).toString('hex');
    const proposalId = `prop_${crypto.randomBytes(8).toString('hex')}`;
    const now = Date.now();
    const record = {
      proposalId,
      token,
      uid,
      companyId,
      role,
      toolName,
      args,
      summary,
      status: 'pending',
      createdAt: now,
      expiresAt: now + ttlMs,
    };
    this.proposals.set(token, record);
    logAudit('confirmation_proposal_created', {
      proposalId,
      uid,
      companyId,
      role,
      toolName,
      args,
    });
    return {
      proposalId,
      confirmationToken: token,
      toolName,
      args,
      summary,
      expiresAt: new Date(record.expiresAt).toISOString(),
    };
  }

  /**
   * Atomically verify and claim a single-use confirmation token bound to uid + companyId.
   */
  claimProposal({ token, uid, companyId, now = Date.now() }) {
    const record = this.proposals.get(token);
    if (!record) {
      return { ok: false, status: 404, error: 'Confirmation token not found.' };
    }
    if (record.uid !== uid || record.companyId !== companyId) {
      return { ok: false, status: 403, error: 'Confirmation token does not belong to this user or company.' };
    }
    if (record.status === 'executed') {
      return { ok: false, status: 409, error: 'Confirmation token has already been used.' };
    }
    if (record.status === 'cancelled') {
      return { ok: false, status: 409, error: 'Confirmation token was cancelled.' };
    }
    if (now > record.expiresAt) {
      record.status = 'expired';
      return { ok: false, status: 410, error: 'Confirmation token has expired.' };
    }

    // Mark executed immediately to guarantee single-use / idempotency
    record.status = 'executed';
    record.executedAt = now;
    return { ok: true, record };
  }

  cancelProposal({ token, uid, companyId }) {
    const record = this.proposals.get(token);
    if (!record) {
      return { ok: false, status: 404, error: 'Confirmation token not found.' };
    }
    if (record.uid !== uid || record.companyId !== companyId) {
      return { ok: false, status: 403, error: 'Confirmation token does not belong to this user or company.' };
    }
    if (record.status !== 'pending') {
      return { ok: false, status: 409, error: `Proposal is already ${record.status}.` };
    }
    record.status = 'cancelled';
    logAudit('confirmation_proposal_cancelled', {
      proposalId: record.proposalId,
      uid,
      companyId,
      toolName: record.toolName,
    });
    return { ok: true, proposalId: record.proposalId };
  }

  clear() {
    this.proposals.clear();
  }
}

export const defaultConfirmationStore = new ConfirmationStore();
