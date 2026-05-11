import { bindLogoutAction } from '../auth/admin-auth-service.js';
import { guardAdminRoute } from '../auth/admin-authGuard.js';
import { getProfiles } from '../services/admin-service.js';
import '../style.css'; // Shared CSS

let allUsers = [];

const ui = {
        loader: document.getElementById('loader'),
        emptyState: document.getElementById('empty-state'),
        errorState: document.getElementById('error-state'),
        tableView: document.getElementById('table-view'),
        tbody: document.getElementById('users-grid'),
        searchBar: document.getElementById('user-search')
    };

document.addEventListener('DOMContentLoaded', async () => {
    bindLogoutAction({ button: document.getElementById('logout-btn') });

    try {
        const guardResult = await guardAdminRoute({ pathname: '/admin-users.html' });
        if (!guardResult.allowed) {
            return;
        }

        await initUsersPage();
    } catch (error) {
        console.error('Auth verification failed:', error);
        window.location.href = '/admin-login.html';
    }
});

async function initUsersPage() {
    try {
        allUsers = await getProfiles();
        
        // Setup Search Listener
        if (ui.searchBar) {
            ui.searchBar.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase().trim();
                filterUsers(term);
            });
        }

        renderUsers(allUsers);
    } catch (error) {
        console.error('Failed to init users:', error);
        showError();
    }
}

function filterUsers(term) {
    if (!term) {
        renderUsers(allUsers);
        return;
    }

    const filtered = allUsers.filter(user => {
        const idMatch = user.id?.toLowerCase().includes(term);
        const emailMatch = user.email?.toLowerCase().includes(term);
        
        const rawName = user.raw_user_meta_data?.full_name || '';
        const nameMatch = rawName.toLowerCase().includes(term);

        return idMatch || emailMatch || nameMatch;
    });

    renderUsers(filtered);
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function renderUsers(users) {
    ui.loader?.classList.add('hidden');
    ui.errorState?.classList.add('hidden');

    if (!users || users.length === 0) {
        ui.tableView?.classList.add('hidden');
        ui.emptyState?.classList.remove('hidden');
        return;
    }

    if (!ui.tbody || !ui.tableView || !ui.emptyState) {
        return;
    }

    ui.emptyState.classList.add('hidden');
    ui.tableView.classList.remove('hidden');
    ui.tbody.innerHTML = '';

    users.forEach(user => {
        const rawName = user?.raw_user_meta_data?.full_name || user?.full_name || 'Unknown User';
        const displayEmail = user?.email || user?.raw_user_meta_data?.email || 'No email';
        const displayDate = user?.created_at
            ? new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
            : 'Unknown date';
        const userInitial = String(rawName).trim().charAt(0).toUpperCase() || '?';
        const safeName = escapeHtml(rawName);
        const safeEmail = escapeHtml(displayEmail);
        const safeDate = escapeHtml(displayDate);
        const safeId = escapeHtml(user?.id || 'N/A');
        
        const div = document.createElement('div');
        div.className = "group relative flex flex-col rounded-[2.5rem] border border-white/5 bg-gradient-to-b from-slate-800/40 to-slate-900/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(56,189,248,0.15)] transition-all duration-500 hover:border-sky-500/30 ring-1 ring-white/5 overflow-hidden w-full";
        
        div.innerHTML = `
            <div class="flex items-center gap-4 mb-5 relative z-10 w-full overflow-hidden">
                <div class="h-14 w-14 shrink-0 rounded-[1.25rem] bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white font-black text-2xl shadow-[0_0_20px_rgba(56,189,248,0.4)] ring-2 ring-white/10 group-hover:scale-110 transition-transform duration-500">${userInitial}</div>
                <div class="flex-1 overflow-hidden min-w-0 w-full">
                    <h3 class="text-lg font-black text-white tracking-tight mb-1 truncate">${safeName}</h3>
                    <span class="px-2.5 py-0.5 inline-block bg-white/10 border border-white/10 rounded-md text-[10px] uppercase tracking-widest text-slate-300 font-bold whitespace-nowrap overflow-hidden text-ellipsis max-w-full align-middle">ID: ${safeId}</span>
                </div>
            </div>
            <div class="space-y-3 relative z-10 flex-1 bg-white/5 p-4 rounded-2xl border border-white/5 w-full">
                <p class="text-sm font-medium text-slate-300 flex items-center gap-3 w-full overflow-hidden"><span class="text-indigo-400 p-1.5 bg-indigo-500/10 rounded-md border border-indigo-500/20 shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg></span> <span class="truncate">${safeEmail}</span></p>
                <p class="text-sm font-medium text-slate-300 flex items-center gap-3"><span class="text-sky-400 p-1.5 bg-sky-500/10 rounded-md border border-sky-500/20 shrink-0"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></span> ${safeDate}</p>
            </div>
        `;
        ui.tbody.appendChild(div);
    
    });
}

function showError() {
    ui.loader?.classList.add('hidden');
    ui.tableView?.classList.add('hidden');
    ui.emptyState?.classList.add('hidden');
    ui.errorState?.classList.remove('hidden');
}