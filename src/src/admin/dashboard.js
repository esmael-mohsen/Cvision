import '../style.css';
import { supabaseAdminPortal as supabase } from '../lib/supabaseClient.js';
import { bindLogoutAction } from '../auth/admin-auth-service.js';
import { guardAdminRoute } from '../auth/admin-authGuard.js';

const REFRESH_INTERVAL_MS = 30000;
const APPLICATION_STATUS_ORDER = ['APPLIED', 'PENDING', 'ACCEPTED', 'REJECTED'];
const JOB_STATE_ORDER = ['ACTIVE', 'PAUSED', 'EXPIRED', 'ARCHIVED'];

const STATUS_COLOR_MAP = {
    APPLIED: '#60a5fa',
    PENDING: '#f59e0b',
    ACCEPTED: '#34d399',
    REJECTED: '#f43f5e'
};

const JOB_STATE_COLOR_MAP = {
    ACTIVE: '#34d399',
    PAUSED: '#f59e0b',
    EXPIRED: '#f43f5e',
    ARCHIVED: '#94a3b8'
};

let metricsRefreshTimer = null;

function formatCompactNumber(value) {
    const safeValue = Number.isFinite(Number(value)) ? Number(value) : 0;
    return safeValue.toLocaleString();
}

function normalizeApplicationStatus(status) {
    const normalizedStatus = String(status || '').trim().toUpperCase();

    if (normalizedStatus === 'REVIEWING') {
        return 'PENDING';
    }

    if (APPLICATION_STATUS_ORDER.includes(normalizedStatus)) {
        return normalizedStatus;
    }

    return 'PENDING';
}

function normalizeLifecycleState(value) {
    const normalizedValue = String(value || '').trim().toUpperCase();
    if (JOB_STATE_ORDER.includes(normalizedValue)) {
        return normalizedValue;
    }

    return 'ACTIVE';
}

function isPastDeadline(deadline) {
    if (!deadline) return false;

    const parsed = new Date(deadline);
    if (Number.isNaN(parsed.getTime())) return false;

    return parsed.getTime() < Date.now();
}

function deriveJobState(job) {
    if (!job?.is_active) {
        return 'ARCHIVED';
    }

    if (isPastDeadline(job.deadline)) {
        return 'EXPIRED';
    }

    return normalizeLifecycleState(job.lifecycle_state);
}

function getDateKey(value) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    return parsed.toISOString().slice(0, 10);
}

function getRecentDateBuckets(days = 7) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buckets = [];
    for (let i = days - 1; i >= 0; i -= 1) {
        const bucketDate = new Date(today);
        bucketDate.setDate(today.getDate() - i);
        buckets.push(bucketDate);
    }

    return buckets;
}

function buildApplicationStatusCounts(applications) {
    const initialCounts = Object.fromEntries(APPLICATION_STATUS_ORDER.map((status) => [status, 0]));

    applications.forEach((application) => {
        const normalizedStatus = normalizeApplicationStatus(application?.status);
        initialCounts[normalizedStatus] += 1;
    });

    return initialCounts;
}

function buildJobStateCounts(jobs) {
    const initialCounts = Object.fromEntries(JOB_STATE_ORDER.map((state) => [state, 0]));

    jobs.forEach((job) => {
        const state = deriveJobState(job);
        initialCounts[state] += 1;
    });

    return initialCounts;
}

function buildApplicationsTrendSeries(applications, days = 7) {
    const buckets = getRecentDateBuckets(days);
    const dateMap = new Map(buckets.map((date) => [date.toISOString().slice(0, 10), 0]));

    applications.forEach((application) => {
        const sourceDate = application?.applied_at || application?.created_at;
        const dateKey = getDateKey(sourceDate);
        if (dateKey && dateMap.has(dateKey)) {
            dateMap.set(dateKey, dateMap.get(dateKey) + 1);
        }
    });

    return buckets.map((date) => {
        const dateKey = date.toISOString().slice(0, 10);
        return {
            label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            value: dateMap.get(dateKey) || 0
        };
    });
}

function setMetricValue(elementId, value) {
    const element = document.getElementById(elementId);
    if (!element) return;
    element.textContent = formatCompactNumber(value);
}

function setLastUpdatedNow() {
    const element = document.getElementById('dashboard-last-updated');
    if (!element) return;

    element.textContent = new Date().toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function setChartsError(message = '') {
    const errorElement = document.getElementById('dashboard-charts-error');
    if (!errorElement) return;

    if (!message) {
        errorElement.classList.add('hidden');
        errorElement.textContent = '';
        return;
    }

    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
}

function renderApplicationsStatusChart(statusCounts) {
    const barsContainer = document.getElementById('applications-status-bars');
    const totalElement = document.getElementById('applications-status-total');
    if (!barsContainer) return;

    const total = APPLICATION_STATUS_ORDER.reduce((sum, status) => sum + (statusCounts[status] || 0), 0);
    if (totalElement) {
        totalElement.textContent = `${formatCompactNumber(total)} total`;
    }

    barsContainer.innerHTML = '';

    APPLICATION_STATUS_ORDER.forEach((status) => {
        const count = statusCounts[status] || 0;
        const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
        const row = document.createElement('div');
        row.className = 'space-y-2';

        row.innerHTML = `
            <div class="flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-300">
                <span class="inline-flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full" style="background:${STATUS_COLOR_MAP[status]}"></span>
                    ${status}
                </span>
                <span class="text-slate-400">${formatCompactNumber(count)} (${percentage}%)</span>
            </div>
            <div class="h-2.5 overflow-hidden rounded-full bg-slate-800/80">
                <div class="h-full rounded-full transition-all duration-700" style="width:${percentage}%; background:linear-gradient(90deg, ${STATUS_COLOR_MAP[status]}, rgba(255,255,255,0.25));"></div>
            </div>
        `;

        barsContainer.appendChild(row);
    });
}

function renderJobStateChart(stateCounts) {
    const donut = document.getElementById('jobs-state-donut');
    const legend = document.getElementById('jobs-state-legend');
    const totalLabel = document.getElementById('jobs-state-total');

    if (!donut || !legend || !totalLabel) return;

    const total = JOB_STATE_ORDER.reduce((sum, state) => sum + (stateCounts[state] || 0), 0);
    totalLabel.textContent = formatCompactNumber(total);

    const segments = JOB_STATE_ORDER.map((state) => ({
        state,
        value: stateCounts[state] || 0,
        color: JOB_STATE_COLOR_MAP[state]
    }));

    let currentAngle = 0;
    const gradientParts = [];
    segments.forEach((segment) => {
        if (!segment.value || total === 0) return;

        const angle = (segment.value / total) * 360;
        const start = currentAngle;
        const end = currentAngle + angle;
        gradientParts.push(`${segment.color} ${start}deg ${end}deg`);
        currentAngle = end;
    });

    donut.style.background = gradientParts.length
        ? `conic-gradient(${gradientParts.join(', ')})`
        : 'conic-gradient(#334155 0deg 360deg)';

    legend.innerHTML = segments
        .map((segment) => {
            const percentage = total > 0 ? Math.round((segment.value / total) * 100) : 0;
            return `
                <li class="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-black uppercase tracking-widest">
                    <span class="inline-flex items-center gap-2 text-slate-300">
                        <span class="h-2.5 w-2.5 rounded-full" style="background:${segment.color}"></span>
                        ${segment.state}
                    </span>
                    <span class="text-slate-400">${formatCompactNumber(segment.value)} (${percentage}%)</span>
                </li>
            `;
        })
        .join('');
}

function renderTrendChart(series) {
    const svg = document.getElementById('applications-trend-svg');
    const labelsContainer = document.getElementById('applications-trend-labels');
    const summary = document.getElementById('applications-trend-summary');

    if (!svg || !labelsContainer || !summary) return;

    if (!Array.isArray(series) || series.length === 0) {
        svg.innerHTML = '';
        labelsContainer.innerHTML = '';
        summary.textContent = 'No activity yet';
        return;
    }

    const width = 720;
    const height = 250;
    const paddingTop = 20;
    const paddingBottom = 34;
    const paddingLeft = 28;
    const paddingRight = 20;
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    const values = series.map((item) => Number(item.value) || 0);
    const total = values.reduce((sum, value) => sum + value, 0);
    const maxValue = Math.max(...values, 1);

    const points = series.map((item, index) => {
        const x = paddingLeft + (index * (chartWidth / Math.max(1, series.length - 1)));
        const y = paddingTop + chartHeight - ((item.value / maxValue) * chartHeight);
        return { ...item, x, y };
    });

    const linePath = points
        .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
        .join(' ');

    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    const areaPath = `${linePath} L ${lastPoint.x.toFixed(2)} ${(paddingTop + chartHeight).toFixed(2)} L ${firstPoint.x.toFixed(2)} ${(paddingTop + chartHeight).toFixed(2)} Z`;

    const gridLines = Array.from({ length: 5 }, (_, index) => {
        const y = paddingTop + (index * (chartHeight / 4));
        return `<line x1="${paddingLeft}" y1="${y.toFixed(2)}" x2="${(paddingLeft + chartWidth).toFixed(2)}" y2="${y.toFixed(2)}" stroke="rgba(148,163,184,0.18)" stroke-dasharray="4 5" />`;
    }).join('');

    const pointMarkers = points.map((point) => `
        <circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="4.5" fill="#0f172a" stroke="#f59e0b" stroke-width="2" />
    `).join('');

    svg.innerHTML = `
        <defs>
            <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="rgba(245,158,11,0.40)" />
                <stop offset="100%" stop-color="rgba(245,158,11,0.00)" />
            </linearGradient>
            <linearGradient id="trendLineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#f59e0b" />
                <stop offset="50%" stop-color="#f97316" />
                <stop offset="100%" stop-color="#fb7185" />
            </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#trendAreaGradient)" />
        <path d="${linePath}" fill="none" stroke="url(#trendLineGradient)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
        ${pointMarkers}
    `;

    labelsContainer.innerHTML = series
        .map((item) => `<span>${item.label}</span>`)
        .join('');

    const peakPoint = series.reduce((peak, item) => {
        if (!peak || item.value > peak.value) {
            return item;
        }
        return peak;
    }, null);

    summary.textContent = `Week total ${formatCompactNumber(total)} | Peak ${peakPoint?.label || '--'} (${formatCompactNumber(peakPoint?.value || 0)})`;
}

// T007 & T011 Route Isolation and Base Logic
document.addEventListener('DOMContentLoaded', async () => {
    const guardResult = await guardAdminRoute({ pathname: '/admin-dashboard.html' });
    if (!guardResult.allowed) {
        return;
    }

    bindLogoutAction({ button: document.getElementById('logout-btn'), redirectTo: '/admin-login.html' });

    // T011 & T012: Fetch metrics and bind to UI
    await loadMetrics();

    if (metricsRefreshTimer) {
        clearInterval(metricsRefreshTimer);
    }

    metricsRefreshTimer = setInterval(() => {
        void loadMetrics();
    }, REFRESH_INTERVAL_MS);
});

window.addEventListener('beforeunload', () => {
    if (metricsRefreshTimer) {
        clearInterval(metricsRefreshTimer);
        metricsRefreshTimer = null;
    }
});

async function loadMetrics() {
    try {
        setChartsError('');

        const [usersRes, jobsRes, applicationsRes] = await Promise.all([
            // Users count
            supabase.from('profiles').select('*', { count: 'exact', head: true }),
            // Jobs lifecycle source
            supabase.from('jobs').select('id, is_active, lifecycle_state, deadline'),
            // Unified source of truth.
            supabase.from('job_applications').select('status, applied_at, created_at, cv_file_url')
        ]);

        if (usersRes.error) throw usersRes.error;
        if (jobsRes.error) throw jobsRes.error;
        if (applicationsRes.error) throw applicationsRes.error;

        const jobs = Array.isArray(jobsRes.data) ? jobsRes.data : [];
        const applications = Array.isArray(applicationsRes.data) ? applicationsRes.data : [];

        const usersCount = usersRes.count || 0;
        const jobsCount = jobs.filter((job) => job?.is_active).length;
        const appsCount = applications.length;
        const cvsCount = applications.filter((application) => String(application?.cv_file_url || '').trim().length > 0).length;

        setMetricValue('total-users-count', usersCount);
        setMetricValue('total-jobs-count', jobsCount);
        setMetricValue('total-applications-count', appsCount);
        setMetricValue('total-cvs-count', cvsCount);

        const applicationStatusCounts = buildApplicationStatusCounts(applications);
        const jobsStateCounts = buildJobStateCounts(jobs);
        const trendSeries = buildApplicationsTrendSeries(applications, 7);

        renderApplicationsStatusChart(applicationStatusCounts);
        renderJobStateChart(jobsStateCounts);
        renderTrendChart(trendSeries);
        setLastUpdatedNow();
    } catch (error) {
        console.error('Error fetching metrics', error);
        setChartsError('Unable to refresh analytics right now. Showing the most recent available snapshot.');
    }
}