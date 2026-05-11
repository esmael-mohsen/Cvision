import { bindLogoutAction } from '../auth/admin-auth-service.js';
import { guardAdminRoute } from '../auth/admin-authGuard.js';
import { getApplications, getAllJobs, updateApplicationStatus, APPLICATION_STATUSES } from '../services/admin-service.js';
import '../style.css'; // Add shared Tailwind CSS

document.addEventListener('DOMContentLoaded', async () => {
    bindLogoutAction({ button: document.getElementById('logout-btn') });

    try {
        const guardResult = await guardAdminRoute({ pathname: '/admin-applications.html' });
        if (!guardResult.allowed) {
            return;
        }

        await initApplicationsPage();
    } catch (error) {
        console.error('Auth verification failed:', error);
        window.location.href = '/admin-login.html';
    }
});

let allApplications = [];
let allJobs = [];
let activeFilterJobId = 'all';

const STATUS_CLASS_BY_VALUE = {
    APPLIED: 'bg-blue-100 text-blue-800 border-blue-200',
    PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
    ACCEPTED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    REJECTED: 'bg-rose-100 text-rose-800 border-rose-200'
};

const uiElements = {
    loader: document.getElementById('loader'),
    errorState: document.getElementById('error-state'),
    emptyState: document.getElementById('empty-state'),
    tableView: document.getElementById('applications-table-view'),
    tbody: document.getElementById('applications-grid'),
    jobFilter: document.getElementById('job-filter'),
    statusNotice: document.getElementById('status-notice')
};

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function normalizeStatus(status) {
    const normalized = String(status || '').trim().toUpperCase();
    if (normalized === 'REVIEWING') return 'PENDING';
    if (APPLICATION_STATUSES.includes(normalized)) return normalized;
    return 'PENDING';
}

function getStatusLabel(status) {
    const normalized = normalizeStatus(status);
    return normalized.charAt(0) + normalized.slice(1).toLowerCase();
}

function getStatusBadge(status) {
    const normalized = normalizeStatus(status);
    const tone = STATUS_CLASS_BY_VALUE[normalized] || STATUS_CLASS_BY_VALUE.PENDING;
    return `<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full border uppercase ${tone}">${normalized}</span>`;
}

function getStatusSelectMarkup(appId, status) {
    const normalized = normalizeStatus(status);
    const options = APPLICATION_STATUSES
        .map((option) => `<option value="${option}" ${option === normalized ? 'selected' : ''}>${getStatusLabel(option)}</option>`)
        .join('');

    return `
        <select
            data-app-status-select
            data-app-id="${appId}"
            data-current-status="${normalized}"
            class="block w-full mt-2 px-2 py-1 text-xs border border-gray-300 rounded bg-slate-900/40 backdrop-blur-md border border-white/5 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            aria-label="Update application status"
        >
            ${options}
        </select>
    `;
}

function showStatusNotice(message, tone = 'success') {
    if (!uiElements.statusNotice) return;

    uiElements.statusNotice.className = 'mb-4 px-4 py-3 rounded-md text-sm border';

    if (tone === 'error') {
        uiElements.statusNotice.classList.add('bg-rose-50', 'text-rose-700', 'border-rose-200');
    } else {
        uiElements.statusNotice.classList.add('bg-emerald-50', 'text-emerald-700', 'border-emerald-200');
    }

    uiElements.statusNotice.textContent = message;
    uiElements.statusNotice.classList.remove('hidden');
}

function hideStatusNotice() {
    if (!uiElements.statusNotice) return;
    uiElements.statusNotice.classList.add('hidden');
    uiElements.statusNotice.textContent = '';
}

function getFilteredApplications(jobId) {
    if (jobId === 'all') return allApplications;
    return allApplications.filter(app => app.job_id === jobId);
}

async function handleStatusChange(event) {
    const statusSelect = event.target.closest('[data-app-status-select]');
    if (!statusSelect) return;

    const appId = statusSelect.getAttribute('data-app-id');
    const previousStatus = normalizeStatus(statusSelect.getAttribute('data-current-status'));
    const nextStatus = normalizeStatus(statusSelect.value);

    if (!appId || nextStatus === previousStatus) {
        statusSelect.value = previousStatus;
        return;
    }

    statusSelect.disabled = true;
    hideStatusNotice();

    try {
        const updated = await updateApplicationStatus(appId, nextStatus);

        allApplications = allApplications.map((app) => {
            if (app.id !== appId) return app;
            return { ...app, status: normalizeStatus(updated.status) };
        });

        renderApplications(getFilteredApplications(activeFilterJobId));
        showStatusNotice('Application status updated successfully.');
    } catch (error) {
        statusSelect.value = previousStatus;
        showStatusNotice('Failed to update application status. Please try again.', 'error');
        console.error('Failed to update status:', error);
    } finally {
        statusSelect.disabled = false;
    }
}

async function initApplicationsPage() {
    try {
        // Fetch jobs for filter and applications for the table in parallel
        const [jobsResponse, appsResponse] = await Promise.all([
            getAllJobs(),
            getApplications()
        ]);
        
        allJobs = jobsResponse || [];
        allApplications = appsResponse || [];

        populateJobFilter(allJobs);
        
        // Listen to filter changes
        if (uiElements.jobFilter) {
            uiElements.jobFilter.addEventListener('change', (e) => {
                activeFilterJobId = e.target.value;
                renderApplications(getFilteredApplications(activeFilterJobId));
            });
        }

        // Inline status updates from admin table
        uiElements.tbody?.addEventListener('change', handleStatusChange);

        // Initial render
        renderApplications(getFilteredApplications(activeFilterJobId));

    } catch (error) {
        console.error('Failed to initialize applications page:', error);
        showErrorState();
    }
}

function processDeletedJobFallback(app) {
    if (!app.jobs) {
        return {
            title: 'Unknown Job (Deleted)',
            company: 'Unknown'
        };
    }
    return {
        title: app.jobs.title || 'Unknown Job',
        company: app.jobs.company || 'Unknown'
    };
}

function processCandidateNameFallback(app) {
    if (!app.profiles) {
        return 'Unknown Candidate (Deleted)';
    }
    const nameData = app.profiles.raw_user_meta_data || {};
    return nameData.full_name || app.profiles.full_name || app.profiles.id || 'Unknown Candidate';
}

function populateJobFilter(jobs) {
    const filter = uiElements.jobFilter;
    if (!filter) return;

    filter.querySelectorAll('option:not([value="all"])').forEach((option) => option.remove());

    // Keep the "all" option
    // Dedup jobs and populate
    jobs.forEach(job => {
        const title = job.title || 'Unknown Job';
        const activeMarker = job.is_active === false ? ' (Inactive)' : '';
        const option = document.createElement('option');
        option.value = job.id;
        option.textContent = `${title}${activeMarker}`;
        filter.appendChild(option);
    });
}

function filterApplications(jobId) {
    activeFilterJobId = jobId;
    renderApplications(getFilteredApplications(activeFilterJobId));
}

function renderApplications(apps) {
    uiElements.loader?.classList.add('hidden');
    uiElements.errorState?.classList.add('hidden');

    if (!apps || apps.length === 0) {
        uiElements.tableView?.classList.add('hidden');
        uiElements.emptyState?.classList.remove('hidden');
        return;
    }

    if (!uiElements.tbody || !uiElements.tableView || !uiElements.emptyState) {
        return;
    }

    uiElements.emptyState.classList.add('hidden');
    uiElements.tableView.classList.remove('hidden');
    
    uiElements.tbody.innerHTML = '';

    apps.forEach(app => {
        const jobData = processDeletedJobFallback(app);
        const candidateNameRaw = processCandidateNameFallback(app);
        const normalizedStatus = normalizeStatus(app.status);
        const statusLabel = getStatusLabel(normalizedStatus);
        const candidateName = escapeHtml(candidateNameRaw);
        const candidateInitial = String(candidateNameRaw).trim().charAt(0).toUpperCase() || '?';
        const jobTitle = escapeHtml(jobData.title || 'Unknown Job');
        const companyName = escapeHtml(jobData.company || 'Unknown');
        const appliedDateText = app.applied_at || app.created_at
            ? new Date(app.applied_at || app.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
            : 'Unknown date';

        const statusSelectHtml = getStatusSelectMarkup(app.id, normalizedStatus);
        const aiMatchScore = Number(app?.ai_analysis?.match_score);
        const analysisResults = Array.isArray(app.analysis_results) ? app.analysis_results : [];
        const matchScore = Number.isFinite(aiMatchScore)
            ? aiMatchScore
            : analysisResults[0]?.match_score;

        const div = document.createElement('div');
        div.className = "group relative flex flex-col rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-7 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(16,185,129,0.15)] transition-all duration-500 hover:border-emerald-500/30 ring-1 ring-white/5 overflow-hidden cursor-pointer w-full";
        
        div.onclick = () => { window.location.href = `/admin-application-details.html?id=${app.id}`; };
        
        let statusBadge = `<span class="px-3 py-1 flex items-center justify-center gap-1.5 text-[10px] md:text-xs font-black tracking-widest rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)] uppercase shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span> ${escapeHtml(statusLabel)}</span>`;
        if (normalizedStatus === 'PENDING') {
            statusBadge = `<span class="px-3 py-1 flex items-center justify-center gap-1.5 text-[10px] md:text-xs font-black tracking-widest rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)] uppercase shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse-slow"></span> ${escapeHtml(statusLabel)}</span>`;
        } else if (normalizedStatus === 'ACCEPTED') {
            statusBadge = `<span class="px-3 py-1 flex items-center justify-center gap-1.5 text-[10px] md:text-xs font-black tracking-widest rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] uppercase shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> ${escapeHtml(statusLabel)}</span>`;
        } else if (normalizedStatus === 'REJECTED') {
            statusBadge = `<span class="px-3 py-1 flex items-center justify-center gap-1.5 text-[10px] md:text-xs font-black tracking-widest rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)] uppercase shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> ${escapeHtml(statusLabel)}</span>`;
        }

        const matchScoreHtml = Number.isFinite(Number(matchScore))
            ? `<div class="flex items-center justify-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 shrink-0"><svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg><span class="text-emerald-400 font-black text-xs">${Number(matchScore)}% SCORE</span></div>`
            : `<div class="flex items-center justify-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 shrink-0"><span class="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Wait</span></div>`;

        div.innerHTML = `
            <div class="absolute -right-10 -top-10 opacity-10 h-40 w-40 bg-gradient-to-br from-emerald-500 to-cyan-500 blur-[60px] rounded-full transition-opacity group-hover:opacity-40"></div>
            
            <div class="flex justify-between items-start mb-6 relative z-10 w-full overflow-hidden">
                <div class="flex items-center gap-4 w-full">
                    <div class="h-14 w-14 shrink-0 rounded-[1.25rem] bg-gradient-to-tr from-slate-700 to-slate-800 flex items-center justify-center text-white font-black text-2xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-white/10 group-hover:scale-110 transition-transform duration-500">${candidateInitial}</div>
                    <div class="flex-1 min-w-0 w-full pr-2 overflow-hidden">
                        <h3 class="text-xl font-black text-white tracking-tight mb-1 truncate block w-full">${candidateName}</h3>
                        <p class="text-[10px] text-slate-400 font-bold tracking-widest uppercase truncate block w-full">ID: ${escapeHtml(app.id)}</p>
                    </div>
                </div>
            </div>
            
            <div class="space-y-4 mb-6 relative z-10 flex-1 bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col justify-center w-full overflow-hidden">
                <div class="w-full">
                    <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">Applied For</p>
                    <div class="text-sm font-black text-amber-400 truncate bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/20 max-w-full inline-block overflow-hidden text-ellipsis whitespace-nowrap">${jobTitle}</div>
                </div>
                <p class="text-sm text-slate-300 flex items-center gap-2">
                    <span class="text-slate-500 text-[10px] uppercase tracking-widest">Company</span>
                    <span class="truncate">${companyName}</span>
                </p>
                <p class="text-sm text-slate-300 flex items-center gap-2">
                    <span class="text-slate-500 text-[10px] uppercase tracking-widest">Applied</span>
                    <span>${escapeHtml(appliedDateText)}</span>
                </p>
            </div>
            <div class="flex justify-between items-center w-full relative z-10 pt-4 border-t border-white/5 gap-2">
                <div class="flex items-center justify-between w-full h-9 overflow-hidden gap-x-2">
                    ${statusBadge}
                    ${matchScoreHtml}
                </div>
            </div>
            <div class="mt-4 relative z-10" onclick="event.stopPropagation()">
                ${statusSelectHtml}
            </div>
            
            <div class="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-cyan-500 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500"></div>
        `;
        uiElements.tbody.appendChild(div);

    });
}

function showErrorState() {
    uiElements.loader?.classList.add('hidden');
    uiElements.tableView?.classList.add('hidden');
    uiElements.emptyState?.classList.add('hidden');
    uiElements.errorState?.classList.remove('hidden');
}