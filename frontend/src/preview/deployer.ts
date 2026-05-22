import { Buffer } from 'node:buffer';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';

interface VercelDeployment {
  id: string;
  url: string;
  readyState: string;
}

function getVercelConfig(credentials?: Credentials) {
  const token = getVariable('VERCEL_TOKEN', credentials);
  const projectId = getVariable('VERCEL_PROJECT_ID', credentials);
  const teamId = getVariable('VERCEL_TEAM_ID', credentials);

  if (!token) throw new Error('Missing VERCEL_TOKEN. Please configure it in Settings.');
  if (!projectId) throw new Error('Missing VERCEL_PROJECT_ID. Please configure it in Settings.');

  return { token, projectId, teamId };
}

async function createDeployment(html: string, leadId: string, credentials?: Credentials): Promise<VercelDeployment> {
  const { token, projectId, teamId } = getVercelConfig(credentials);
  const shortId = leadId.slice(0, 8);
  const base64Html = Buffer.from(html, 'utf-8').toString('base64');

  const payload = {
    name: `clienthunter-preview-${shortId}`,
    files: [
      {
        file: 'index.html',
        data: base64Html,
      },
    ],
    project: projectId,
    ...(teamId ? { teamId } : {}),
  };

  const url = 'https://api.vercel.com/v13/deployments';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Vercel deployment failed (${response.status}): ${error}`);
  }

  return response.json() as Promise<VercelDeployment>;
}

async function pollDeploymentReady(deploymentId: string, credentials?: Credentials): Promise<string> {
  const { token, teamId } = getVercelConfig(credentials);
  const baseUrl = `https://api.vercel.com/v13/deployments/${deploymentId}`;
  const url = teamId ? `${baseUrl}?teamId=${teamId}` : baseUrl;

  const maxAttempts = 30;
  const delayMs = 2000;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to check deployment status: ${error}`);
    }

    const data = await response.json() as VercelDeployment;
    const state = data.readyState;

    if (state === 'READY') return data.url;
    if (state === 'ERROR') {
      throw new Error(`Deployment ${deploymentId} failed with state: ERROR`);
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error(`Deployment ${deploymentId} timed out after ${maxAttempts} attempts`);
}

export async function deployToVercel(html: string, leadId: string, credentials?: Credentials): Promise<string> {
  const deployment = await createDeployment(html, leadId, credentials);
  const url = await pollDeploymentReady(deployment.id, credentials);
  return `https://${url}`;
}
