const ROUTE_LIMIT = 300;
const routeStats = new Map();
const totals = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  totalErrors: 0
};

function normalizePath(path) {
  return String(path || '/')
    .replace(/\?.*$/, '')
    .replace(/\/[0-9]+(?=\/|$)/g, '/:id')
    .replace(/\/[0-9a-fA-F]{8}-[0-9a-fA-F-]{27,}(?=\/|$)/g, '/:id');
}

function routeKey(req) {
  const base = req.baseUrl || '';
  const routePath = req.route?.path ? String(req.route.path) : normalizePath(req.path || req.originalUrl || '/');
  const fullPath = normalizePath(`${base}${routePath}`);
  return `${req.method} ${fullPath}`;
}

function ensureRouteStat(key) {
  if (!routeStats.has(key)) {
    if (routeStats.size >= ROUTE_LIMIT) {
      // Trim oldest inserted entry to keep memory bounded.
      const first = routeStats.keys().next();
      if (!first.done) routeStats.delete(first.value);
    }
    routeStats.set(key, {
      count: 0,
      errorCount: 0,
      totalMs: 0,
      maxMs: 0,
      lastStatus: 0,
      lastSeenAt: null
    });
  }
  return routeStats.get(key);
}

function middleware(req, res, next) {
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const key = routeKey(req);
    const stat = ensureRouteStat(key);

    stat.count += 1;
    stat.totalMs += durationMs;
    stat.maxMs = Math.max(stat.maxMs, durationMs);
    stat.lastStatus = res.statusCode;
    stat.lastSeenAt = new Date().toISOString();

    totals.totalRequests += 1;
    if (res.statusCode >= 500) {
      stat.errorCount += 1;
      totals.totalErrors += 1;
    }
  });

  next();
}

function endpointRows() {
  return Array.from(routeStats.entries()).map(([path, stat]) => {
    const avgMs = stat.count > 0 ? stat.totalMs / stat.count : 0;
    const errorRate = stat.count > 0 ? stat.errorCount / stat.count : 0;
    return {
      path,
      count: stat.count,
      errorCount: stat.errorCount,
      errorRate,
      avgMs,
      maxMs: stat.maxMs,
      lastStatus: stat.lastStatus,
      lastSeenAt: stat.lastSeenAt
    };
  });
}

function getSnapshot() {
  const rows = endpointRows();
  const topSlowEndpoints = [...rows]
    .filter((row) => row.count >= 2)
    .sort((a, b) => b.avgMs - a.avgMs)
    .slice(0, 5);
  const topErrorEndpoints = [...rows]
    .filter((row) => row.errorCount > 0)
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, 5);

  return {
    startedAt: totals.startedAt,
    totalRequests: totals.totalRequests,
    totalErrors: totals.totalErrors,
    errorRate: totals.totalRequests > 0 ? totals.totalErrors / totals.totalRequests : 0,
    topSlowEndpoints,
    topErrorEndpoints
  };
}

module.exports = {
  middleware,
  getSnapshot
};
