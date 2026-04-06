/* global Bare, BareKit, Buffer */

import Autopass from 'autopass'
import b4a from 'b4a'
import fs from 'bare-fs'
import RPC from 'bare-rpc'
import Corestore from 'corestore'
import goodbye from 'graceful-goodbye'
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

const { IPC } = BareKit

function fileURLToPath(url) {
	if (url.startsWith('file://')) return url.slice(7)
	return url
}

function generateId() {
	return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

const basePath = `${fileURLToPath(Bare.argv[0])}pearly`
const metadataPath = `${basePath}/vaults.json`
const vaults = new Map()

function send(command, data) {
	const req = rpc.request(command)
	req.send(JSON.stringify(data))
}

function loadMetadata() {
	try {
		if (fs.existsSync(metadataPath)) {
			return JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
		}
	} catch (_) {}
	return []
}

let displayName = ''

function loadDisplayName() { // TODO: maybe use rocksdb or something
	try {
		const path = `${basePath}/profile.json`
		if (fs.existsSync(path)) {
			const data = JSON.parse(fs.readFileSync(path, 'utf8'))
			displayName = data.displayName || ''
		}
	} catch (_) {}
}

function saveDisplayName(name) {
	displayName = name
	fs.writeFileSync(`${basePath}/profile.json`, JSON.stringify({ displayName: name }))
}

function saveMetadata() {
	const metadata = []
	for (const [id, vault] of vaults) {
		metadata.push({ id, name: vault.name })
	}
	fs.writeFileSync(metadataPath, JSON.stringify(metadata))
}

async function openVault(id, name, invite) {
	const vaultPath = `${basePath}/${id}`
	if (!fs.existsSync(vaultPath)) {
		fs.mkdirSync(vaultPath)
	}

	const store = new Corestore(vaultPath)
	let pass

	if (invite) {
		const pair = Autopass.pair(store, invite)
		pass = await pair.finished()
	} else {
		pass = new Autopass(store)
	}

	goodbye(() => pass.close())
	await pass.ready()

	pass.on('update', () => broadcastEntries(id))
	vaults.set(id, { pass, name })
	saveMetadata()
}

function swarmPeerCount(pass) {
	try {
		const { swarm } = pass
		if (!swarm) return 0
		if (typeof swarm.connections?.size === 'number') return swarm.connections.size
		if (Array.isArray(swarm.connections)) return swarm.connections.length
		if (typeof swarm.peers === 'number') return swarm.peers
	} catch (_) {}
	return 0
}

async function collectWriters(pass) {
	try {
		const rows = await pass.listWriters().toArray()
		return rows.map((w) => ({
			key: b4a.isBuffer(w.key) ? b4a.toString(w.key, 'hex') : String(w.key),
			name: w.name ?? null,
			readOnly: !!w.readOnly,
		}))
	} catch (_) {
		return []
	}
}

async function sendStatus(vaultId) {
	const vault = vaults.get(vaultId)
	if (!vault) return
	const { pass } = vault
	const writerKey = pass.writerKey
	const keyHex = b4a.isBuffer(writerKey) ? b4a.toString(writerKey, 'hex') : String(writerKey)
	const writers = await collectWriters(pass)
	send(CMD_STATUS, {
		vaultId,
		writerKey: keyHex,
		writable: !!pass.writable,
		peerCount: swarmPeerCount(pass),
		writers,
	})
}

async function broadcastEntries(vaultId) {
	const vault = vaults.get(vaultId)
	if (!vault) return
	const rows = await vault.pass.list().toArray()
	const entries = rows.map((entry) => {
		const row = {
			key: entry.key,
			value: entry.value,
		}
		if (entry.file?.byteLength) {
			row.fileBase64 = Buffer.from(entry.file).toString('base64')
			row.fileSize = entry.file.byteLength
		}
		return row
	})
	send(CMD_ENTRIES, { vaultId, entries })
}

const rpc = new RPC(IPC, async (req) => {
	try {
		const data = req.data?.byteLength ? JSON.parse(req.data.toString()) : {}

		switch (req.command) {
			case CMD_ADD: {
				const vault = vaults.get(data.vaultId)
				if (!vault) break
				let fileBuf
				if (Object.hasOwn(data, 'fileBase64')) {
					fileBuf = data.fileBase64 ? Buffer.from(data.fileBase64, 'base64') : null
				} else {
					const existing = await vault.pass.get(data.key)
					fileBuf = existing?.file ?? null
				}
				await vault.pass.add(data.key, data.value, fileBuf)
				await broadcastEntries(data.vaultId)
				break
			}
			case CMD_REMOVE: {
				const vault = vaults.get(data.vaultId)
				if (!vault) break
				await vault.pass.remove(data.key)
				await broadcastEntries(data.vaultId)
				break
			}
			case CMD_LIST: {
				await broadcastEntries(data.vaultId)
				break
			}
			case CMD_GET_STATUS: {
				await sendStatus(data.vaultId)
				break
			}
			case CMD_CREATE_INVITE: {
				const vault = vaults.get(data.vaultId)
				if (!vault) break
				const inv = await vault.pass.createInvite({ readOnly: !!data.readOnly })
				send(CMD_INVITE, { vaultId: data.vaultId, invite: inv, readOnly: !!data.readOnly })
				break
			}
			case CMD_DELETE_INVITE: {
				const vault = vaults.get(data.vaultId)
				if (!vault) break
				await vault.pass.deleteInvite()
				break
			}
			case CMD_REMOVE_WRITER: {
				const vault = vaults.get(data.vaultId)
				if (!vault) break
				await vault.pass.removeWriter(data.writerKey)
				await sendStatus(data.vaultId)
				break
			}
			case CMD_SUSPEND: {
				for (const [, vault] of vaults) {
					await vault.pass.suspend()
				}
				break
			}
			case CMD_RESUME: {
				for (const [, vault] of vaults) {
					await vault.pass.resume()
				}
				break
			}
			case CMD_CREATE_VAULT: {
				if (data.displayName) saveDisplayName(data.displayName)
				const id = generateId()
				await openVault(id, data.name)
				send(CMD_VAULT_CREATED, { vault: { id, name: data.name } })
				await broadcastEntries(id)
				break
			}
			case CMD_JOIN_VAULT: {
				if (data.displayName) saveDisplayName(data.displayName)
				const id = generateId()
				await openVault(id, data.name, data.invite)
				send(CMD_VAULT_CREATED, { vault: { id, name: data.name } })
				await broadcastEntries(id)
				break
			}
			case CMD_LEAVE_VAULT: {
				const vault = vaults.get(data.vaultId)
				if (vault) {
					await vault.pass.close()
					vaults.delete(data.vaultId)
					saveMetadata()
					const vaultPath = `${basePath}/${data.vaultId}`
					if (fs.existsSync(vaultPath)) {
						fs.rmSync(vaultPath, { recursive: true, force: true })
					}
				}
				send(CMD_READY, {
					vaults: loadMetadata(),
					displayName,
				})
				break
			}
			case CMD_SET_DISPLAY_NAME: {
				saveDisplayName(data.displayName || '')
				break
			}
		}
	} catch (err) {
		send(CMD_ERROR, { message: err.message })
	}
})

async function init() {
	try {
		if (!fs.existsSync(basePath)) {
			fs.mkdirSync(basePath)
		}

		loadDisplayName()
		const metadata = loadMetadata()
		for (const meta of metadata) {
			await openVault(meta.id, meta.name)
		}

		send(CMD_READY, { vaults: metadata, displayName })

		if (metadata.length > 0) {
			await broadcastEntries(metadata[0].id)
		}
	} catch (err) {
		send(CMD_ERROR, { message: err.message })
	}
}

init()
