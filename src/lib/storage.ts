import type { DesignSystemState } from '../types/tokens';
import { sanitizeState } from './sanitize';

const STORAGE_KEY = 'tokenspec:v1';
const HASH_PREFIX = '#s=';
const MAX_HASH_LENGTH = 16_384;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) return null;
  const padded = input.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (input.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function encodeStateToHash(state: DesignSystemState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  return `${HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function decodeStateFromHash(hash: string): DesignSystemState | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  if (hash.length > MAX_HASH_LENGTH) return null;
  const payload = hash.slice(HASH_PREFIX.length);
  if (!payload) return null;
  const bytes = base64UrlToBytes(payload);
  if (!bytes) return null;
  try {
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return sanitizeState(parsed);
  } catch {
    return null;
  }
}

export function loadStoredState(): DesignSystemState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_HASH_LENGTH) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return sanitizeState(parsed);
  } catch {
    return null;
  }
}

export function saveStoredState(state: DesignSystemState): boolean {
  try {
    const serialized = JSON.stringify(state);
    if (serialized.length > MAX_HASH_LENGTH) return false;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}
