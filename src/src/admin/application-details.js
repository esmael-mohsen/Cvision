import { bindLogoutAction } from '../auth/admin-auth-service.js';
import { guardAdminRoute } from '../auth/admin-authGuard.js';
import { getApplicationDetails, updateApplicationStatus, APPLICATION_STATUSES } from '../services/admin-service.js';
import { logAiAnalysisViewed } from '../services/auditService.js';
import { supabaseAdminPortal as supabase } from '../lib/supabaseClient.js';
import '../style.css'; // Add shared Tailwind CSS

document.addEventListener('DOMContentLoaded', async () => {
    bindLogoutAction({ button: document.getElementById('logout-btn') });

    try {
        const guardResult = await guardAdminRoute({ pathname: '/admin-application-details.html' });
        if (!guardResult.allowed) {
            return;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const appId = urlParams.get('id');

        if (!appId) {
            showError();
            return;
        }

        await initApplicationDetails(appId);
    } catch (error) {
        console.error('Auth verification failed:', error);
        window.location.href = '/admin-login.html';
    }
});

const ui = {
    loader: document.getElementById('loader'),
    detailView: document.getElementById('detail-view'),
    errorState: document.getElementById('error-state'),
    
    // Elements
    candidateNameHeader: document.getElementById('app-candidate-name'),
    jobTitleHeader: document.getElementById('app-job-title'),
    statusBadge: document.getElementById('app-status'),
    emailValue: document.getElementById('app-candidate-email'),
    companyValue: document.getElementById('app-job-company'),
    coverLetterValue: document.getElementById('app-cover-letter'),
    statusSelect: document.getElementById('app-status-select'),
    saveStatusBtn: document.getElementById('save-status-btn'),
    statusUpdateMsg: document.getElementById('status-update-msg'),
    viewCvBtn: document.getElementById('view-cv-btn'),
    cvErrorMsg: document.getElementById('cv-error-msg'),
    aiProcessingState: document.getElementById('ai-processing-state'),
    aiFailedState: document.getElementById('ai-failed-state'),
    aiCompletedState: document.getElementById('ai-completed-state'),
    aiProcessingNote: document.getElementById('ai-processing-note'),
    aiFailedNote: document.getElementById('ai-failed-note'),
    aiMatchScore: document.getElementById('ai-match-score'),
    aiPredictedLevel: document.getElementById('ai-predicted-level'),
    aiSummary: document.getElementById('ai-summary'),
    aiStrengthsList: document.getElementById('ai-strengths-list'),
    aiXaiSection: document.getElementById('ai-xai-section'),
    aiXaiDecision: document.getElementById('ai-xai-decision'),
    aiXaiRecommendation: document.getElementById('ai-xai-recommendation'),
    aiScoreBreakdown: document.getElementById('ai-score-breakdown'),
    aiXaiWhyList: document.getElementById('ai-xai-why-list'),
    aiMatchingKeywords: document.getElementById('ai-matching-keywords')
};

const STATUS_CLASS_BY_VALUE = {
    APPLIED: 'bg-blue-100 text-blue-800 border-blue-200',
    PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
    ACCEPTED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    REJECTED: 'bg-rose-100 text-rose-800 border-rose-200'
};
const AI_STATUSES = ['pending', 'processing', 'completed', 'failed'];
const AI_POLL_INTERVAL_MS = 4000;
const MAX_XAI_KEYWORDS = 6;

let activeApplication = null;
let currentStatus = 'PENDING';
const loggedAiViews = new Set();
const requestedAiReprocess = new Set();
let aiPollingTimer = null;

async function trackAiAnalysisView(app) {
    const appId = app?.id;
    if (!appId || loggedAiViews.has(appId)) {
        return;
    }

    loggedAiViews.add(appId);

    const { error } = await logAiAnalysisViewed({
        applicationId: appId,
        jobId: app?.job_id,
        candidateId: app?.user_id,
    });

    if (error) {
        loggedAiViews.delete(appId);
    }
}

function normalizeStatus(status) {
    const normalized = String(status || '').trim().toUpperCase();
    if (normalized === 'REVIEWING') return 'PENDING';
    if (APPLICATION_STATUSES.includes(normalized)) return normalized;
    return 'PENDING';
}

function normalizeAiStatus(status) {
    const normalized = String(status || '').trim().toLowerCase();
    if (AI_STATUSES.includes(normalized)) return normalized;
    return 'pending';
}

function normalizeAiAnalysis(value) {
    if (!value) {
        return null;
    }

    if (typeof value === 'object' && !Array.isArray(value)) {
        return value;
    }

    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return parsed;
            }
        } catch {
            return null;
        }
    }

    return null;
}

function getAiAnalysis(app) {
    return normalizeAiAnalysis(app?.ai_analysis) || null;
}

function toFiniteNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function toStringArray(value) {
    return Array.isArray(value)
        ? value.map((item) => String(item || '').trim()).filter(Boolean)
        : [];
}

function getXaiAnalysis(aiAnalysis) {
    const xai = normalizeAiAnalysis(aiAnalysis?.xai) || normalizeAiAnalysis(aiAnalysis?.explainability);
    if (!xai) {
        return null;
    }

    const scoreBreakdown = normalizeAiAnalysis(xai.score_breakdown) || {};
    return {
        decision: String(xai.decision || aiAnalysis?.decision || 'Unknown').trim() || 'Unknown',
        recommendation: String(xai.recommendation || aiAnalysis?.recommendation || aiAnalysis?.analysis_summary || 'No recommendation').trim(),
        score_breakdown: scoreBreakdown,
        why: toStringArray(xai.why),
        top_matching_keywords: toStringArray(xai.top_matching_keywords).slice(0, MAX_XAI_KEYWORDS),
        top_missing_keywords: toStringArray(xai.top_missing_keywords).slice(0, MAX_XAI_KEYWORDS)
    };
}

function renderAiList(target, values, emptyMessage) {
    if (!target) return;

    target.innerHTML = '';

    const normalizedValues = toStringArray(values);

    if (normalizedValues.length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'text-sm text-slate-400 italic';
        emptyItem.textContent = emptyMessage;
        target.appendChild(emptyItem);
        return;
    }

    normalizedValues.forEach((value) => {
        const item = document.createElement('li');
        item.className = 'flex items-start gap-2';

        const bullet = document.createElement('span');
        bullet.className = 'mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400';

        const label = document.createElement('span');
        label.className = 'text-sm text-slate-200';
        label.textContent = value;

        item.appendChild(bullet);
        item.appendChild(label);
        target.appendChild(item);
    });
}

function formatScoreValue(value) {
    const score = toFiniteNumber(value);
    return score === null ? '--' : `${Math.max(0, Math.min(100, Math.round(score)))}%`;
}

function renderScoreBreakdown(target, scoreBreakdown) {
    if (!target) return;

    target.innerHTML = '';

    const metrics = [
        ['Final', scoreBreakdown.final_score],
        ['Skills', scoreBreakdown.skills_score],
        ['Semantic', scoreBreakdown.semantic_score],
        ['Lexical', scoreBreakdown.lexical_score],
        ['Experience', scoreBreakdown.experience_score],
    ].filter(([, value]) => toFiniteNumber(value) !== null);

    if (metrics.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'text-sm italic text-slate-500';
        empty.textContent = 'No score breakdown returned.';
        target.appendChild(empty);
        return;
    }

    metrics.forEach(([label, value]) => {
        const item = document.createElement('div');
        item.className = 'rounded-md border border-white/10 bg-white/5 px-3 py-2';

        const title = document.createElement('p');
        title.className = 'text-[11px] font-semibold uppercase tracking-wider text-slate-500';
        title.textContent = label;

        const score = document.createElement('p');
        score.className = 'mt-1 text-sm font-bold text-slate-100';
        score.textContent = formatScoreValue(value);

        item.appendChild(title);
        item.appendChild(score);
        target.appendChild(item);
    });
}

function renderKeywordChips(target, values, tone = 'cyan') {
    if (!target) return;

    target.innerHTML = '';
    const normalizedValues = toStringArray(values);

    if (normalizedValues.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'text-sm italic text-slate-500';
        empty.textContent = 'None';
        target.appendChild(empty);
        return;
    }

    const toneClass = tone === 'rose'
        ? 'border-rose-400/30 bg-rose-400/10 text-rose-200'
        : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200';

    normalizedValues.forEach((value) => {
        const chip = document.createElement('span');
        chip.className = `rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass}`;
        chip.textContent = value;
        target.appendChild(chip);
    });
}

function renderXaiInsights(aiAnalysis) {
    const xai = getXaiAnalysis(aiAnalysis);

    if (!xai) {
        ui.aiXaiSection?.classList.add('hidden');
        return;
    }

    if (ui.aiXaiDecision) {
        ui.aiXaiDecision.textContent = xai.decision;
        ui.aiXaiDecision.className = 'rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider';
        const decisionTone = xai.decision.toLowerCase() === 'match'
            ? ['border-emerald-400/30', 'bg-emerald-400/10', 'text-emerald-200']
            : ['border-amber-400/30', 'bg-amber-400/10', 'text-amber-200'];
        ui.aiXaiDecision.classList.add(...decisionTone);
    }

    if (ui.aiXaiRecommendation) {
        ui.aiXaiRecommendation.textContent = xai.recommendation;
    }

    renderScoreBreakdown(ui.aiScoreBreakdown, xai.score_breakdown);
    renderAiList(ui.aiXaiWhyList, xai.why, 'No explanation was returned by the AI.');
    renderKeywordChips(ui.aiMatchingKeywords, xai.top_matching_keywords, 'emerald');

    ui.aiXaiSection?.classList.remove('hidden');
}

function renderAiInsights(app) {
    const aiStatus = normalizeAiStatus(app?.ai_status);
    const aiAnalysis = getAiAnalysis(app);

    ui.aiProcessingState?.classList.add('hidden');
    ui.aiFailedState?.classList.add('hidden');
    ui.aiCompletedState?.classList.add('hidden');

    if (aiStatus === 'failed' || aiAnalysis?.error) {
        if (ui.aiFailedNote) {
            ui.aiFailedNote.textContent = aiAnalysis?.analysis_summary || 'The AI analysis failed for this application. Please retry processing from backend tooling if needed.';
        }
        ui.aiFailedState?.classList.remove('hidden');
        return;
    }

    if (aiStatus !== 'completed' || !aiAnalysis) {
        if (ui.aiProcessingNote) {
            ui.aiProcessingNote.textContent = aiStatus === 'processing'
                ? 'The AI analysis is currently running. Results will appear automatically once processing is done.'
                : 'The application is queued for analysis. Results will appear here automatically once processing is done.';
        }
        ui.aiProcessingState?.classList.remove('hidden');
        return;
    }

    const matchScore = Number(aiAnalysis.match_score);
    if (ui.aiMatchScore) {
        ui.aiMatchScore.textContent = Number.isFinite(matchScore) ? `${Math.max(0, Math.min(100, Math.round(matchScore)))}%` : '--%';
    }
    if (ui.aiPredictedLevel) {
        ui.aiPredictedLevel.textContent = String(aiAnalysis.predicted_level || 'Unknown');
    }
    if (ui.aiSummary) {
        ui.aiSummary.textContent = String(aiAnalysis.analysis_summary || 'No summary available.');
    }

    renderAiList(ui.aiStrengthsList, aiAnalysis.strengths, 'No strengths highlighted by AI.');
    renderXaiInsights(aiAnalysis);
    ui.aiCompletedState?.classList.remove('hidden');

    void trackAiAnalysisView(app);
}

function getStatusBadge(status) {
    const normalized = normalizeStatus(status);
    const tone = STATUS_CLASS_BY_VALUE[normalized] || STATUS_CLASS_BY_VALUE.PENDING;
    return `<span class="px-3 py-1 inline-flex text-sm leading-5 font-bold rounded-full uppercase shadow-sm border ${tone}">${normalized}</span>`;
}

function populateStatusSelector(status) {
    if (!ui.statusSelect) return;

    const normalized = normalizeStatus(status);
    ui.statusSelect.innerHTML = APPLICATION_STATUSES
        .map(option => `<option value="${option}" ${option === normalized ? 'selected' : ''}>${option.charAt(0)}${option.slice(1).toLowerCase()}</option>`)
        .join('');
}

function setStatusEditorLoading(isLoading) {
    if (ui.statusSelect) {
        ui.statusSelect.disabled = isLoading;
    }

    if (ui.saveStatusBtn) {
        ui.saveStatusBtn.disabled = isLoading;
        ui.saveStatusBtn.textContent = isLoading ? 'Saving...' : 'Save';
    }
}

function showStatusMessage(message, tone = 'success') {
    if (!ui.statusUpdateMsg) return;

    ui.statusUpdateMsg.className = 'mt-3 text-sm px-3 py-2 rounded-md border';
    if (tone === 'error') {
        ui.statusUpdateMsg.classList.add('bg-rose-50', 'text-rose-700', 'border-rose-200');
    } else {
        ui.statusUpdateMsg.classList.add('bg-emerald-50', 'text-emerald-700', 'border-emerald-200');
    }

    ui.statusUpdateMsg.textContent = message;
    ui.statusUpdateMsg.classList.remove('hidden');
}

function hideStatusMessage() {
    if (!ui.statusUpdateMsg) return;
    ui.statusUpdateMsg.textContent = '';
    ui.statusUpdateMsg.classList.add('hidden');
}

function stopAiPolling() {
    if (aiPollingTimer) {
        clearTimeout(aiPollingTimer);
        aiPollingTimer = null;
    }
}

function shouldPollAiStatus(app) {
    const aiStatus = normalizeAiStatus(app?.ai_status);
    return aiStatus === 'pending' || aiStatus === 'processing';
}

function getApplicationTimestamp(app) {
    const rawValue = app?.applied_at || app?.submitted_at || app?.created_at || null;
    const parsed = rawValue ? new Date(rawValue).getTime() : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
}

function shouldRequestAiReprocess(app) {
    const appId = app?.id;
    if (!appId || requestedAiReprocess.has(appId)) {
        return false;
    }

    const aiStatus = normalizeAiStatus(app?.ai_status);
    if (aiStatus !== 'pending') {
        return false;
    }

    const ageMs = Date.now() - getApplicationTimestamp(app);
    return ageMs >= 45000;
}

async function requestAiReprocess(app) {
    if (!shouldRequestAiReprocess(app)) {
        return;
    }

    requestedAiReprocess.add(app.id);

    const { error } = await supabase.functions.invoke('process_application', {
        body: {
            application_id: app.id,
            job_id: app.job_id,
            user_id: app.user_id,
            cv_file_url: app.cv_file_url,
        },
    });

    if (error) {
        requestedAiReprocess.delete(app.id);
        console.error('Failed to request AI reprocessing:', error);
    }
}

async function pollApplicationAiStatus(appId) {
    stopAiPolling();

    if (!appId || !shouldPollAiStatus(activeApplication)) {
        return;
    }

    aiPollingTimer = window.setTimeout(async () => {
        try {
            const refreshedApplication = await getApplicationDetails(appId);
            if (!refreshedApplication) {
                stopAiPolling();
                return;
            }

            activeApplication = refreshedApplication;
            renderDetails(refreshedApplication);
            void requestAiReprocess(refreshedApplication);

            if (shouldPollAiStatus(refreshedApplication)) {
                void pollApplicationAiStatus(appId);
            } else {
                stopAiPolling();
            }
        } catch (error) {
            console.error('Failed to refresh AI application status:', error);
            void pollApplicationAiStatus(appId);
        }
    }, AI_POLL_INTERVAL_MS);
}

async function handleStatusUpdate() {
    if (!activeApplication?.id || !ui.statusSelect) {
        return;
    }

    const requestedStatus = normalizeStatus(ui.statusSelect.value);
    if (requestedStatus === currentStatus) {
        hideStatusMessage();
        return;
    }

    hideStatusMessage();
    setStatusEditorLoading(true);

    try {
        const updated = await updateApplicationStatus(activeApplication.id, requestedStatus);
        currentStatus = normalizeStatus(updated.status);
        activeApplication = { ...activeApplication, status: currentStatus };
        ui.statusBadge.innerHTML = getStatusBadge(currentStatus);
        ui.statusSelect.value = currentStatus;
        showStatusMessage('Application status updated successfully.');
    } catch (error) {
        console.error('Failed to update application status:', error);
        ui.statusSelect.value = currentStatus;
        showStatusMessage('Failed to update status. Please try again.', 'error');
    } finally {
        setStatusEditorLoading(false);
    }
}

function bindStatusEditor() {
    if (ui.saveStatusBtn) {
        ui.saveStatusBtn.addEventListener('click', handleStatusUpdate);
    }

    if (ui.statusSelect) {
        ui.statusSelect.addEventListener('change', hideStatusMessage);
    }
}

function showError() {
    ui.loader.classList.add('hidden');
    ui.detailView.classList.add('hidden');
    ui.errorState.classList.remove('hidden');
}

async function initApplicationDetails(appId) {
    try {
        const app = await getApplicationDetails(appId);
        if (!app) {
            showError();
            return;
        }

        activeApplication = app;

        renderDetails(app);
        bindStatusEditor();
        void requestAiReprocess(app);
        void pollApplicationAiStatus(appId);
        
        // Setup CV link click action
        ui.viewCvBtn.addEventListener('click', async () => {
            if (!activeApplication?.cv_file_url) {
                showCvError('No CV URL provided.');
                return;
            }
            
            try {
                // T010: Create signed URL valid for 60 seconds
                const { data, error } = await supabase.storage
                    .from('resumes')
                    .createSignedUrl(activeApplication.cv_file_url, 60);

                if (error) {
                    throw error;
                }

                if (data && data.signedUrl) {
                    window.open(data.signedUrl, '_blank');
                } else {
                    throw new Error('No signed URL generated.');
                }
            } catch (err) {
                console.error('Failed to sign CV URL:', err);
                showCvError('Failed to prepare document securely.');
            }
        });

    } catch (error) {
        console.error('Error fetching details:', error);
        showError();
    }
}

function showCvError(message) {
    ui.cvErrorMsg.textContent = message;
    ui.cvErrorMsg.classList.remove('hidden');
}

function processCandidateData(app) {
    if (!app.profiles) {
        return { name: 'Unknown Candidate (Deleted)', email: 'N/A' };
    }
    const meta = app.profiles.raw_user_meta_data || {};
    return {
        name: meta.full_name || app.profiles.full_name || app.profiles.id || 'Unknown',
        email: app.profiles.email || 'N/A'
    };
}

function processJobData(app) {
    if (!app.jobs) {
        return { title: 'Unknown Job (Deleted)', company: 'Unknown' };
    }
    return {
        title: app.jobs.title || 'Unknown',
        company: app.jobs.company || 'Unknown'
    };
}

function renderDetails(app) {
    const candidate = processCandidateData(app);
    const job = processJobData(app);
    currentStatus = normalizeStatus(app.status);

    const appliedDate = new Date(app.applied_at || app.created_at).toLocaleDateString();

    ui.candidateNameHeader.textContent = candidate.name;
    ui.jobTitleHeader.innerHTML = `${job.title} &bull; ${appliedDate}`;
    ui.emailValue.textContent = candidate.email;
    ui.companyValue.textContent = job.company;
    
    if (app.cover_letter && app.cover_letter.trim().length > 0) {
        ui.coverLetterValue.textContent = app.cover_letter;
    }

    ui.statusBadge.innerHTML = getStatusBadge(currentStatus);
    populateStatusSelector(currentStatus);
    hideStatusMessage();
    renderAiInsights(app);

    if (!app.cv_file_url) {
        ui.viewCvBtn.disabled = true;
        ui.viewCvBtn.classList.add('opacity-50', 'cursor-not-allowed');
        ui.viewCvBtn.innerHTML = 'No CV Uploaded';
    } else {
        ui.viewCvBtn.disabled = false;
        ui.viewCvBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        ui.viewCvBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 mr-2 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828L18 9.828a4 4 0 10-5.656-5.656L5.757 10.757a6 6 0 108.486 8.486L20.485 13" />
            </svg>
            View CV Document
        `;
    }

    // Toggle views
    ui.loader.classList.add('hidden');
    ui.detailView.classList.remove('hidden');
}

window.addEventListener('beforeunload', stopAiPolling);
