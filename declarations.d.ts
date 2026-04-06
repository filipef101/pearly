declare module 'bare-rpc' {
	import type { Duplex } from 'streamx'

	type OnRequest = (req: { command: number; data: Uint8Array; reply: (data: any) => void }) => void

	class RPC {
		constructor(stream: Duplex, onrequest?: OnRequest)
		request(command: number): { send: (data: any) => void }
		destroy(): void
	}

	export = RPC
}

declare module '../rpc-commands.mjs' {
	export const CMD_ADD: number
	export const CMD_REMOVE: number
	export const CMD_LIST: number
	export const CMD_CREATE_INVITE: number
	export const CMD_CREATE_VAULT: number
	export const CMD_JOIN_VAULT: number
	export const CMD_GET_STATUS: number
	export const CMD_SET_DISPLAY_NAME: number
	export const CMD_LEAVE_VAULT: number
	export const CMD_DELETE_INVITE: number
	export const CMD_REMOVE_WRITER: number
	export const CMD_SUSPEND: number
	export const CMD_RESUME: number
	export const CMD_READY: number
	export const CMD_ENTRIES: number
	export const CMD_INVITE: number
	export const CMD_ERROR: number
	export const CMD_VAULT_CREATED: number
	export const CMD_STATUS: number
}
