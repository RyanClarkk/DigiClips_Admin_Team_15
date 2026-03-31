const fs = require('fs');
const path = require('path');

const auditLogPath = path.join(__dirname, '../configs/adminAuditLog.json');
const MAX_LOGS = 2000;

function ensureLogFile() {
  if (!fs.existsSync(auditLogPath)) {
    fs.writeFileSync(auditLogPath, JSON.stringify({ logs: [] }, null, 2), 'utf8');
  }
}

function readAuditLogs() {
  try {
    ensureLogFile();
    const raw = fs.readFileSync(auditLogPath, 'utf8');
    const parsed = JSON.parse(raw || '{}');
    return Array.isArray(parsed.logs) ? parsed.logs : [];
  } catch (error) {
    console.error('Failed to read audit logs:', error.message);
    return [];
  }
}

function writeAuditLogs(logs) {
  try {
    const cappedLogs = logs.slice(-MAX_LOGS);
    fs.writeFileSync(auditLogPath, JSON.stringify({ logs: cappedLogs }, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write audit logs:', error.message);
  }
}

function logAdminAction(entry) {
  const logs = readAuditLogs();
  logs.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    actor: entry.actor || 'unknown',
    action: entry.action || 'unknown_action',
    targetType: entry.targetType || 'unknown',
    target: entry.target || '',
    status: entry.status || 'success',
    details: entry.details || '',
  });
  writeAuditLogs(logs);
}

function queryAuditLogs(filters) {
  const matchesQuickFilter = (action, status, quickFilter) => {
    if (!quickFilter || quickFilter === 'all') return true;
    if (quickFilter === 'logins') return action === 'admin_login';
    if (quickFilter === 'admin_changes') return ['admin_create', 'admin_update_roles', 'admin_delete'].includes(action);
    if (quickFilter === 'role_changes') return ['role_add', 'role_update_names', 'role_update_permissions', 'role_delete'].includes(action);
    if (quickFilter === 'user_verification') return ['user_verify_batch', 'user_verify_existing_batch', 'customer_create'].includes(action);
    if (quickFilter === 'failures') return status !== 'success';
    return true;
  };

  const logs = readAuditLogs();
  return logs
    .filter((log) => {
      if (filters.actor && !String(log.actor || '').toLowerCase().includes(filters.actor.toLowerCase())) return false;
      if (filters.action && String(log.action || '') !== filters.action) return false;
      if (filters.status && String(log.status || '') !== filters.status) return false;
      if (!matchesQuickFilter(String(log.action || ''), String(log.status || ''), filters.quickFilter || 'all')) return false;
      if (filters.search) {
        const haystack = `${log.actor} ${log.action} ${log.targetType} ${log.target} ${log.details}`.toLowerCase();
        if (!haystack.includes(filters.search.toLowerCase())) return false;
      }
      if (filters.from) {
        const fromTs = new Date(filters.from).getTime();
        if (!Number.isNaN(fromTs) && new Date(log.timestamp).getTime() < fromTs) return false;
      }
      if (filters.to) {
        const toTs = new Date(filters.to).getTime();
        if (!Number.isNaN(toTs) && new Date(log.timestamp).getTime() > toTs) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

module.exports = {
  logAdminAction,
  queryAuditLogs,
};
