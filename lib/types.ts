export type EntryComment = {
	id: string
	author: string
	text: string
	timestamp: number
}

export type EntryMeta = {
	icon?: string
	color?: string
	createdBy?: string
	hasAttachment?: boolean
	attachmentName?: string
	attachmentMime?: string
	comments?: EntryComment[]
}

export type PasswordEntry = {
	type: 'password'
	username: string
	password: string
	url: string
	meta?: EntryMeta
}

export type NoteEntry = {
	type: 'note'
	content: string
	meta?: EntryMeta
}

export type CanvasStroke = {
	points: [number, number][]
	color: string
	width: number
	author?: string
	timestamp: number
}

export type CanvasEntry = {
	type: 'canvas'
	stroke: CanvasStroke
	meta?: EntryMeta
}

export type EntryData = PasswordEntry | NoteEntry | CanvasEntry

export type EntryAttachment = {
	base64: string
	name?: string
	mimeType?: string
	size?: number
}

export type VaultEntry = {
	key: string
	data: EntryData
	file?: EntryAttachment
}

export type VaultWriter = {
	key: string
	name: string | null
	readOnly: boolean
}

export type VaultNetworkStatus = {
	vaultId: string
	writerKey: string
	writable: boolean
	peerCount: number
	writers: VaultWriter[]
}

export type VaultMeta = {
	id: string
	name: string
	displayName?: string
}

export type VaultStatus = 'idle' | 'connecting' | 'ready' | 'error'
