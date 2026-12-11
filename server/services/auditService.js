const AuditLog = require('../models/AuditLog');

async function logAudit({ actor = null, action, targetType = '', targetId = '', details = {}, ip = '' }) {
  try {
    await AuditLog.create({
      actor,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
      ip,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit:', err.message);
  }
}

module.exports = { logAudit };
