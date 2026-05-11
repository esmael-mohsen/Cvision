import '../style.css';
import { supabaseAdminPortal as supabase } from '../lib/supabaseClient.js';
import { bindLogoutAction } from '../auth/admin-auth-service.js';
import { guardAdminRoute } from '../auth/admin-authGuard.js';

const JOB_LIFECYCLE_STATES = ['ACTIVE', 'PAUSED', 'EXPIRED'];
let activeAdminUserId = null;

function isLifecycleColumnMissingError(error) {
    const message = String(error?.message || '').toLowerCase();
    return message.includes('lifecycle_state') && message.includes('column');
}

function normalizeLifecycleState(value) {
    const normalized = String(value || '').trim().toUpperCase();
    if (JOB_LIFECYCLE_STATES.includes(normalized)) {
        return normalized;
    }
    return 'ACTIVE';
}

function isPastDeadline(deadline) {
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    if (Number.isNaN(deadlineDate.getTime())) return false;
    return deadlineDate.getTime() < Date.now();
}

function getEffectiveState(job) {
    if (!job?.is_active) {
        return 'ARCHIVED';
    }

    if (isPastDeadline(job.deadline)) {
        return 'EXPIRED';
    }

    return normalizeLifecycleState(job.lifecycle_state);
}

function getLifecycleBadge(state) {
    if (state === 'ACTIVE') {
        return `<span class="px-3 py-1 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs font-black tracking-widest rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow"></span> Active</span>`;
    }

    if (state === 'PAUSED') {
        return `<span class="px-3 py-1 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs font-black tracking-widest rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Paused</span>`;
    }

    if (state === 'EXPIRED') {
        return `<span class="px-3 py-1 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs font-black tracking-widest rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)] uppercase"><span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Expired</span>`;
    }

    return `<span class="px-3 py-1 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs font-black tracking-widest rounded-full bg-slate-500/10 border border-slate-500/30 text-slate-300 uppercase"><span class="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Archived</span>`;
}

async function expireJobsByDeadline() {
    const nowIso = new Date().toISOString();
    const { error } = await supabase
        .from('jobs')
        .update({ lifecycle_state: 'EXPIRED', updated_at: nowIso })
        .lt('deadline', nowIso)
        .neq('lifecycle_state', 'EXPIRED')
        .eq('is_active', true);

    if (error && !isLifecycleColumnMissingError(error)) {
        console.warn('Auto-expire sync failed:', error.message || error);
    }
}

// T008 & T015 Route Isolation and Base Logic
document.addEventListener('DOMContentLoaded', async () => {
    const guardResult = await guardAdminRoute({ pathname: '/admin-jobs.html' });
    if (!guardResult.allowed) {
        return;
    }

    activeAdminUserId = guardResult.session?.user?.id || null;

    bindLogoutAction({ button: document.getElementById('logout-btn'), redirectTo: '/admin-login.html' });

    const createJobBtn = document.getElementById('create-job-btn');
    const closeBtn = document.getElementById('close-modal-btn');
    const cancelBtn = document.getElementById('cancel-modal-btn');
    const jobForm = document.getElementById('job-form');

    if (createJobBtn) createJobBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    // Initial Load
    await loadJobs();

    // Form Submit
    if (jobForm) {
        jobForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await saveJob(activeAdminUserId);
        });
    }
});

// Modal UI logic
function openModal() {
    document.getElementById('job-modal').classList.remove('hidden');
    document.getElementById('job-form').reset();
    document.getElementById('job-id').value = '';
    document.getElementById('modal-title').textContent = 'Create New Job';
    document.getElementById('form-error').classList.add('hidden');
    document.getElementById('form-success').classList.add('hidden');
}

function closeModal() {
    document.getElementById('job-modal').classList.add('hidden');
}

window.openEditModal = function(jobStr) {
    const job = JSON.parse(decodeURIComponent(jobStr));
    document.getElementById('job-modal').classList.remove('hidden');
    document.getElementById('form-error').classList.add('hidden');
    document.getElementById('form-success').classList.add('hidden');
    document.getElementById('modal-title').textContent = 'Edit Job';
    
    document.getElementById('job-id').value = job.id;
    document.getElementById('job-title').value = job.title || '';
    document.getElementById('job-company').value = job.company || '';
    document.getElementById('job-location').value = job.location || '';
    document.getElementById('job-type').value = job.job_type || 'FULL_TIME';
    document.getElementById('job-salary').value = job.salary_range || '';
    document.getElementById('job-deadline').value = job.deadline ? job.deadline.split('T')[0] : '';
    document.getElementById('job-description').value = job.description || '';
    document.getElementById('job-requirements').value = job.requirements || '';
    document.getElementById('job-skills').value = job.skills ? job.skills.join(', ') : '';
}

// T014: Fetch and render existing jobs
async function loadJobs() {
    const jobsList = document.getElementById('jobs-list');
    if (!jobsList) return;

    try {
        await expireJobsByDeadline();

        const { data: jobs, error } = await supabase
            .from('jobs')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

                jobsList.innerHTML = jobs.map(job => {
            const effectiveState = getEffectiveState(job);
            const statusPill = getLifecycleBadge(effectiveState);
            const currentState = normalizeLifecycleState(job.lifecycle_state);
            const stateControl = job.is_active
                ? `
                    <div class="mt-5 relative z-10 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                        <label class="block text-[10px] uppercase tracking-widest font-black text-slate-400 mb-2">Job State Control</label>
                        <select
                            onchange="changeJobState('${job.id}', this.value)"
                            class="w-full bg-slate-900/70 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-black tracking-widest text-slate-200 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                        >
                            <option value="ACTIVE" ${currentState === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
                            <option value="PAUSED" ${currentState === 'PAUSED' ? 'selected' : ''}>PAUSED</option>
                            <option value="EXPIRED" ${currentState === 'EXPIRED' ? 'selected' : ''}>EXPIRED</option>
                        </select>
                        <p class="mt-2 text-[10px] text-slate-400">Auto-expire still applies after deadline.</p>
                    </div>
                `
                : '';

            return `
            <div class="group relative flex flex-col rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-7 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(245,158,11,0.15)] transition-all duration-500 hover:border-amber-500/30 ring-1 ring-white/5 overflow-hidden">
                <div class="absolute -right-10 -top-10 opacity-20 h-40 w-40 bg-gradient-to-br from-amber-500 to-rose-500 blur-[60px] rounded-full transition-opacity group-hover:opacity-50"></div>
                <div class="flex justify-between items-start mb-6 relative z-10 w-full">
                    <div class="w-full pr-2 overflow-hidden flex-1">
                        <h3 class="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300 drop-shadow-sm tracking-tight mb-2 truncate max-w-full block">${escapeHtml(job.title)}</h3>
                        <p class="text-amber-400 font-bold tracking-wide text-xs sm:text-sm flex items-center gap-2 truncate block w-full">
                            <svg class="w-4 h-4 opacity-80 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                            ${escapeHtml(job.company)}
                        </p>
                    </div>
                    <div class="shrink-0 flex items-center ml-2">${statusPill}</div>
                </div>
                
                <div class="space-y-4 mb-8 relative z-10 flex-1 bg-white/5 p-4 rounded-2xl border border-white/5 w-full">
                    <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="p-1.5 rounded-lg bg-white/10 shrink-0"><svg class="w-4 h-4 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg></span> <span class="truncate">${escapeHtml(job.location || 'Remote')}</span></p>
                    <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="p-1.5 rounded-lg bg-white/10 shrink-0"><svg class="w-4 h-4 text-rose-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></span> ${job.deadline ? new Date(job.deadline).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : 'No Deadline'}</p>
                </div>

                ${stateControl}
                
                <div class="flex justify-end items-center gap-3 relative z-10 border-t border-white/5 pt-5 w-full">
                    ${job.is_active ? `
                        <button onclick="openEditModal('${encodeURIComponent(JSON.stringify(job)).replace(/'/g, "\\'")}')" class="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-amber-500 text-amber-400 hover:text-slate-900 font-black border border-white/10 hover:border-amber-500 transition-all shadow-[0_0_15px_rgba(245,158,11,0.0)] hover:shadow-[0_0_15px_rgba(245,158,11,0.3)] text-[10px] sm:text-xs uppercase tracking-widest">Edit</button>
                        <button onclick="deleteJob('${job.id}')" class="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-rose-500 text-rose-400 hover:text-slate-900 font-black border border-white/10 hover:border-rose-500 transition-all shadow-[0_0_15px_rgba(244,63,94,0.0)] hover:shadow-[0_0_15px_rgba(244,63,94,0.3)] text-[10px] sm:text-xs uppercase tracking-widest">Delete</button>
                    ` : `<span class="text-slate-500 italic text-xs tracking-widest px-4 py-2 uppercase font-black bg-white/5 rounded-xl border border-white/5">Archived Job</span>`}
                </div>
            </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Error loading jobs:", err);
    }
}

// T015 & T016: Provide Validation and INSERT logic
async function saveJob(userId) {
    const errorEl = document.getElementById('form-error');
    const successEl = document.getElementById('form-success');
    errorEl.classList.add('hidden');
    successEl.classList.add('hidden');

    const jobId = document.getElementById('job-id').value;
    const title = document.getElementById('job-title').value.trim();
    const company = document.getElementById('job-company').value.trim();
    const description = document.getElementById('job-description').value.trim();
    const deadline = document.getElementById('job-deadline').value;
    const location = document.getElementById('job-location').value.trim();
    const jobType = document.getElementById('job-type').value;
    const salary = document.getElementById('job-salary').value.trim();
    const skillsStr = document.getElementById('job-skills').value.trim();
    const requirements = document.getElementById('job-requirements').value.trim();
    
    // T015 Validation Logic
    if (!title || !company || !description || !location || !deadline) {
        showError('Title, Company, Location, Deadline and Description are required.');
        return;
    }

    if (deadline) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const selectedDate = new Date(deadline);
        // Compare with today
        if (selectedDate < today) {
            showError('Deadline cannot be in the past.');
            return;
        }
    }

    let parsedSkills = [];
    if (skillsStr) {
        parsedSkills = skillsStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
    }

    let parsedRequirements = requirements ? requirements : null;

    try {
        let error;
        // T018: UPDATE vs INSERT logic
        const payload = {
            title,
            company,
            description,
            deadline: deadline || null,
            location,
            job_type: jobType,
            salary_range: salary,
            skills: parsedSkills,
            requirements: parsedRequirements
        };

        if (jobId) {
            // Update existing job
            const { error: updateError } = await supabase
                .from('jobs')
                .update(payload)
                .eq('id', jobId);
            error = updateError;
        } else {
            // Create new job
            payload.created_by = userId;
            payload.is_active = true;
            const { data, error: insertError } = await supabase
                .from('jobs')
                .insert([payload])
                .select();
            error = insertError;

            void data;
        }

        if (error) throw error;

        successEl.textContent = jobId ? 'Job successfully updated!' : 'Job successfully created!';
        successEl.classList.remove('hidden');

        // reload & close (T019)
        await loadJobs();
        setTimeout(() => {
            document.getElementById('job-modal').classList.add('hidden');
        }, 1500);

    } catch (err) {
        console.error(err);
        showError('Failed to create job: ' + err.message);
    }
}

function showError(msg) {
    const errEl = document.getElementById('form-error');
    errEl.textContent = msg;
    errEl.classList.remove('hidden');
}

function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

// T020 & T021: Soft-Delete logic
window.deleteJob = async function(jobId) {
    if (!confirm('Are you sure you want to delete this job posting? This action will archive it.')) {
        return;
    }

    try {
        const { error } = await supabase
            .from('jobs')
            .update({ is_active: false })
            .eq('id', jobId);

        if (error) throw error;
        
        // T022 Update job table row
        await loadJobs();
    } catch (err) {
        console.error('Failed to soft-delete job:', err);
        alert('Failed to delete job: ' + err.message);
    }
}

window.changeJobState = async function(jobId, nextState) {
    const normalizedState = normalizeLifecycleState(nextState);

    try {
        const { error } = await supabase
            .from('jobs')
            .update({ lifecycle_state: normalizedState, updated_at: new Date().toISOString() })
            .eq('id', jobId)
            .eq('is_active', true);

        if (error) throw error;

        await loadJobs();
    } catch (err) {
        console.error('Failed to update job state:', err);
        if (isLifecycleColumnMissingError(err)) {
            alert('Job state control is not ready yet. Please run the latest Supabase migration first.');
        } else {
            alert('Failed to update job state: ' + (err.message || err));
        }
        await loadJobs();
    }
}