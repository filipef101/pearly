import b4a from 'b4a'
import RPC from 'bare-rpc'
import { documentDirectory } from 'expo-file-system/legacy'
import { AppState, type AppStateStatus } from 'react-native'
import { Worklet } from 'react-native-bare-kit'
import bundle from '@/app/app.bundle.mjs'
import type { EntryAttachment, EntryData, VaultEntry } from '@/lib/types'
import {
	CMD_ADD,
	CMD_CREATE_INVITE,
	CMD_CREATE_VAULT,
	CMD_DELETE_INVITE,
	CMD_ENTRIES,
	CMD_ERROR,
	CMD_GET_STATUS,
	CMD_INVITE,
	CMD_JOIN_VAULT,
	CMD_LEAVE_VAULT,
	CMD_LIST,
	CMD_READY,
	CMD_REMOVE,
	CMD_REMOVE_WRITER,
	CMD_RESUME,
	CMD_SET_DISPLAY_NAME,
	CMD_STATUS,
	CMD_SUSPEND,
	CMD_VAULT_CREATED,
} from '../rpc-commands.mjs'
import { store } from './index'
import {
	addVault,
	removeVault,
	setActiveVault,
	setDisplayName,
	setEntries,
	setError,
	setInvite,
	setNetworkStatus,
	setStatus,
	setVaults,
	startLoading,
	stopLoading,
} from './vaultSlice'

let worklet: Worklet | null = null
let rpc: RPC | null = null

type RawEntry = {
	key: string
	value: string | null
	fileBase64?: string
	fileSize?: number
}

function parseEntry(raw: RawEntry): VaultEntry {
	let data: EntryData
	if (!raw.value) {
		data = { type: 'note', content: '' }
	} else {
		try {
			const parsed = JSON.parse(raw.value)
			if (Array.isArray(parsed)) {
				if (parsed[0] === 'password') {
					data = {
						type: 'password',
						username: parsed[1] || '',
						password: parsed[2] || '',
						url: parsed[3] || '',
					}
				} else {
					data = { type: 'note', content: parsed.join(', ') }
				}
			} else if (parsed.type === 'password' || parsed.type === 'note' || parsed.type === 'canvas') {
				data = parsed
			} else {
				data = { type: 'note', content: raw.value }
			}
		} catch {
			data = { type: 'note', content: raw.value }
		}
	}

	if (raw.fileBase64) {
		const { meta } = data
		const next: EntryData = { ...data, meta: { ...meta, hasAttachment: true } }
		const file: EntryAttachment = {
			base64: raw.fileBase64,
			size: raw.fileSize,
		}
		return { key: raw.key, data: next, file }
	}

	return { key: raw.key, data }
}

let debugDelay = 0
let debugFailRate = 0

export function setDebugDelay(ms: number) {
	debugDelay = ms
}

export function setDebugFailRate(rate: number) {
	debugFailRate = Math.max(0, Math.min(1, rate))
}

export function getDebugDelay() {
	return debugDelay
}

export function getDebugFailRate() {
	return debugFailRate
}

async function send(command: number, data?: Record<string, unknown>) {
	if (!rpc) return
	if (debugDelay > 0) {
		await new Promise((r) => setTimeout(r, debugDelay))
	}
	if (debugFailRate > 0 && Math.random() < debugFailRate) {
		store.dispatch(stopLoading('invite'))
		store.dispatch(stopLoading('createVault'))
		store.dispatch(stopLoading('joinVault'))
		store.dispatch(setError(`[Debug] Simulated RPC failure (cmd ${command})`))
		return
	}
	const req = rpc.request(command)
	req.send(JSON.stringify(data ?? {}))
}

export function startBackend() {
	if (worklet) return

	store.dispatch(setStatus('connecting'))

	worklet = new Worklet()
	worklet.start('/app.bundle', bundle, [String(documentDirectory)])

	rpc = new RPC(worklet.IPC, (req: any) => {
		const payload = req.data?.byteLength ? JSON.parse(b4a.toString(req.data)) : {}

		switch (req.command) {
			case CMD_READY:
				if (payload.displayName) store.dispatch(setDisplayName(payload.displayName))
				store.dispatch(setVaults(payload.vaults || []))
				store.dispatch(setStatus('ready'))
				requestStatus()
				startAppStateListener()
				break
			case CMD_ENTRIES:
				store.dispatch(
					setEntries({
						vaultId: payload.vaultId,
						entries: (payload.entries || []).map(parseEntry),
					}),
				)
				break
			case CMD_INVITE:
				store.dispatch(stopLoading('invite'))
				store.dispatch(
					setInvite({
						vaultId: payload.vaultId,
						invite: payload.invite,
					}),
				)
				break
			case CMD_VAULT_CREATED:
				store.dispatch(stopLoading('createVault'))
				store.dispatch(stopLoading('joinVault'))
				store.dispatch(addVault(payload.vault))
				break
			case CMD_STATUS:
				store.dispatch(
					setNetworkStatus({
						vaultId: payload.vaultId,
						writerKey: payload.writerKey || '',
						writable: !!payload.writable,
						peerCount: typeof payload.peerCount === 'number' ? payload.peerCount : 0,
						writers: Array.isArray(payload.writers) ? payload.writers : [],
					}),
				)
				break
			case CMD_ERROR:
				store.dispatch(stopLoading('invite'))
				store.dispatch(stopLoading('createVault'))
				store.dispatch(stopLoading('joinVault'))
				store.dispatch(setError(payload.message || 'Unknown error'))
				break
		}
	})
}

export function createVault(name: string, userName?: string) {
	if (userName) store.dispatch(setDisplayName(userName))
	store.dispatch(startLoading('createVault'))
	send(CMD_CREATE_VAULT, { name, displayName: userName || store.getState().vault.displayName })
}

export function joinVault(name: string, invite: string, userName?: string) {
	if (userName) store.dispatch(setDisplayName(userName))
	store.dispatch(startLoading('joinVault'))
	send(CMD_JOIN_VAULT, {
		name,
		invite,
		displayName: userName || store.getState().vault.displayName,
	})
}

export function updateDisplayName(name: string) {
	store.dispatch(setDisplayName(name))
	send(CMD_SET_DISPLAY_NAME, { displayName: name })
}

export function getDisplayName(): string {
	return store.getState().vault.displayName
}

export function switchVault(vaultId: string) {
	const { vault } = store.getState()
	store.dispatch(setEntries({ vaultId, entries: [] }))
	if (vault.activeVaultId !== vaultId) {
		store.dispatch(setActiveVault(vaultId))
	}
	send(CMD_LIST, { vaultId })
	requestStatus()
}

export type UpsertFileOption =
	| { mode: 'keep' }
	| { mode: 'clear' }
	| { mode: 'replace'; base64: string; name?: string; mimeType?: string }

export function upsertEntry(
	key: string,
	data: EntryData,
	file: UpsertFileOption = { mode: 'keep' },
) {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	const payload: Record<string, unknown> = {
		vaultId: activeVaultId,
		key,
		value: JSON.stringify(data),
	}
	if (file.mode === 'clear') {
		payload.fileBase64 = ''
	} else if (file.mode === 'replace') {
		payload.fileBase64 = file.base64
	}
	send(CMD_ADD, payload)
}

export function addComment(entry: VaultEntry, text: string) {
	const { displayName } = store.getState().vault
	const comment = {
		id: `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
		author: displayName || 'Anonymous',
		text,
		timestamp: Date.now(),
	}
	const existing = entry.data.meta?.comments ?? []
	const updatedData: EntryData = {
		...entry.data,
		meta: { ...entry.data.meta, comments: [...existing, comment] },
	}
	upsertEntry(entry.key, updatedData)
}

export function removeComment(entry: VaultEntry, commentId: string) {
	const existing = entry.data.meta?.comments ?? []
	const updatedData: EntryData = {
		...entry.data,
		meta: { ...entry.data.meta, comments: existing.filter((c) => c.id !== commentId) },
	}
	upsertEntry(entry.key, updatedData)
}

export function removeEntry(key: string) {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	send(CMD_REMOVE, { vaultId: activeVaultId, key })
}

export function requestList() {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	send(CMD_LIST, { vaultId: activeVaultId })
}

export function requestStatus() {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	send(CMD_GET_STATUS, { vaultId: activeVaultId })
}

export function createInvite(readOnly = false) {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	store.dispatch(startLoading('invite'))
	send(CMD_CREATE_INVITE, { vaultId: activeVaultId, readOnly })
}

export function deleteInvite() {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	send(CMD_DELETE_INVITE, { vaultId: activeVaultId })
}

export function removeWriter(writerKey: string) {
	const { activeVaultId } = store.getState().vault
	if (!activeVaultId) return
	send(CMD_REMOVE_WRITER, { vaultId: activeVaultId, writerKey })
}

export function suspendVaults() {
	send(CMD_SUSPEND, {})
}

export function resumeVaults() {
	send(CMD_RESUME, {})
}

let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null

export function startAppStateListener() {
	if (appStateSubscription) return
	appStateSubscription = AppState.addEventListener('change', (state: AppStateStatus) => {
		if (!worklet) return
		if (state === 'active') {
			resumeVaults()
		} else if (state === 'background' || state === 'inactive') {
			suspendVaults()
		}
	})
}

export function leaveVault(vaultId: string) {
	store.dispatch(removeVault(vaultId))
	send(CMD_LEAVE_VAULT, { vaultId })
}

export function terminate() {
	appStateSubscription?.remove()
	appStateSubscription = null
	worklet?.terminate()
	worklet = null
	rpc = null
}
