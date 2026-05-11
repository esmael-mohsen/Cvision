import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  // Frontend lives in /src, but runtime env is maintained at repo root.
  envDir: '..',
  envPrefix: ['VITE_', 'SUPABASE_', 'MOCK_AI_'],
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        signup: resolve(__dirname, 'signup.html'),
        verify: resolve(__dirname, 'verify.html'),
        jobs: resolve(__dirname, 'jobs.html'),
        jobDetails: resolve(__dirname, 'job-details.html'),
        onboarding: resolve(__dirname, 'onboarding.html'),
        adminLogin: resolve(__dirname, 'admin-login.html'),
        adminDashboard: resolve(__dirname, 'admin-dashboard.html'),
        adminJobs: resolve(__dirname, 'admin-jobs.html'),
        adminUsers: resolve(__dirname, 'admin-users.html'),
        adminApplications: resolve(__dirname, 'admin-applications.html'),
        adminApplicationDetails: resolve(__dirname, 'admin-application-details.html'),
        profile: resolve(__dirname, 'profile.html'),
        applications: resolve(__dirname, 'applications.html'),
      },
    },
  },
})
