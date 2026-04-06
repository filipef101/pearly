import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { VaultEntry, VaultMeta, VaultNetworkStatus, VaultStatus } from '@/lib/types'

type VaultState = {
	status: VaultStatus
	displayName: string
	vaults: VaultMeta[]
	activeVaultId: string | null
	entries: VaultEntry[]
	invite: string | null
	error: string | null
	networkStatus: VaultNetworkStatus | null
	loading: string[]
}

const initialState: VaultState = {
	status: 'idle',
	displayName: '',
	vaults: [],
	activeVaultId: null,
	entries: [],
	invite: null,
	error: null,
	networkStatus: null,
	loading: [],
}

export const vaultSlice = createSlice({
	name: 'vault',
	initialState,
	reducers: {
		setStatus(state, action: PayloadAction<VaultStatus>) {
			state.status = action.payload
		},
		setDisplayName(state, action: PayloadAction<string>) {
			state.displayName = action.payload
		},
		setVaults(state, action: PayloadAction<VaultMeta[]>) {
			state.vaults = action.payload
			if (action.payload.length > 0 && !state.activeVaultId) {
				state.activeVaultId = action.payload[0].id
			}
		},
		addVault(state, action: PayloadAction<VaultMeta>) {
			state.vaults.push(action.payload)
			state.activeVaultId = action.payload.id
			state.entries = []
			state.invite = null
			state.networkStatus = null
		},
		setActiveVault(state, action: PayloadAction<string>) {
			state.activeVaultId = action.payload
			state.entries = []
			state.invite = null
			state.networkStatus = null
		},
		setEntries(state, action: PayloadAction<{ vaultId: string; entries: VaultEntry[] }>) {
			if (action.payload.vaultId === state.activeVaultId) {
				state.entries = action.payload.entries
			}
		},
		setInvite(state, action: PayloadAction<{ vaultId: string; invite: string }>) {
			if (action.payload.vaultId === state.activeVaultId) {
				state.invite = action.payload.invite
			}
		},
		setNetworkStatus(state, action: PayloadAction<VaultNetworkStatus | null>) {
			if (action.payload === null) {
				state.networkStatus = null
				return
			}
			if (action.payload.vaultId === state.activeVaultId) {
				state.networkStatus = action.payload
			}
		},
		setError(state, action: PayloadAction<string>) {
			state.error = action.payload
		},
		clearError(state) {
			state.error = null
		},
		clearInvite(state) {
			state.invite = null
		},
		startLoading(state, action: PayloadAction<string>) {
			if (!state.loading.includes(action.payload)) {
				state.loading.push(action.payload)
			}
		},
		stopLoading(state, action: PayloadAction<string>) {
			state.loading = state.loading.filter((k) => k !== action.payload)
		},
		removeVault(state, action: PayloadAction<string>) {
			state.vaults = state.vaults.filter((v) => v.id !== action.payload)
			if (state.activeVaultId === action.payload) {
				state.activeVaultId = state.vaults[0]?.id ?? null
				state.entries = []
				state.invite = null
				state.networkStatus = null
			}
		},
	},
})

export const {
	setStatus,
	setDisplayName,
	setVaults,
	addVault,
	setActiveVault,
	setEntries,
	setInvite,
	setNetworkStatus,
	setError,
	clearError,
	clearInvite,
	startLoading,
	stopLoading,
	removeVault,
} = vaultSlice.actions

export default vaultSlice.reducer
