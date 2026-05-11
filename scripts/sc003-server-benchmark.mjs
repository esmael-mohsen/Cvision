#!/usr/bin/env node

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return {};
  }

  const raw = readFileSync(filePath, 'utf8');
  const env = {};

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^"|"$/g, '');
    env[key] = value;
  }

  return env;
}

function readArgNumber(name, fallback) {
  const prefixed = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefixed));

  if (!match) {
    return fallback;
  }

  const parsed = Number(match.slice(prefixed.length));
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric value for --${name}`);
  }

  return parsed;
}

async function main() {
  const repoRoot = resolve(process.cwd());
  const envFromFile = parseEnvFile(resolve(repoRoot, '.env'));

  const supabaseUrl = process.env.SUPABASE_URL || envFromFile.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || envFromFile.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment/.env');
  }

  const iterations = Math.trunc(readArgNumber('iterations', 50));
  const warmup = Math.trunc(readArgNumber('warmup', 5));
  const target = readArgNumber('target', 50);

  const rpcUrl = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/benchmark_append_audit_log`;

  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      p_iterations: iterations,
      p_warmup: warmup,
      p_target_ms: target,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Benchmark RPC failed (${response.status}): ${body}`);
  }

  const payload = await response.json();
  const row = Array.isArray(payload) ? payload[0] : payload;

  if (!row) {
    throw new Error('Benchmark RPC returned no result row');
  }

  console.log('SC-003 server-side benchmark result');
  console.log(JSON.stringify(row, null, 2));

  if (row.within_target) {
    console.log('\nPASS: avg_ms and p95_ms are within target_ms.');
  } else {
    console.log('\nFAIL: avg_ms or p95_ms exceeded target_ms.');
    process.exitCode = 2;
  }
}

main().catch((error) => {
  console.error(`SC-003 benchmark failed: ${error.message || error}`);
  process.exitCode = 1;
});
