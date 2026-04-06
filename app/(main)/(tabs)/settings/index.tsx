import { Ionicons } from '@expo/vector-icons'
import Clipboard from '@react-native-clipboard/clipboard'
import Constants from 'expo-constants'
import * as Haptics from 'expo-haptics'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import { useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'

export default function SettingsScreen() {
	const { bottom } = useSafeAreaInsets()
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const router = useRouter()
	const { vaults, activeVaultId, entries, networkStatus } = useAppSelector((s) => s.vault)
	const activeVault = vaults.find((v) => v.id === activeVaultId)

	const handleLeave = () => {
		if (!activeVaultId || !activeVault) return
		Alert.alert(strings.settings.leaveTitle, strings.settings.leaveMessage(activeVault.name), [
			{ text: strings.common.cancel, style: 'cancel' },
			{
				text: strings.settings.leaveAction,
				style: 'destructive',
				onPress: async () => {
					await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
					vaultService.leaveVault(activeVaultId)
					if (vaults.length <= 1) {
						router.replace('/')
					}
				},
			},
		])
	}

	useFocusEffect(
		useCallback(() => {
			vaultService.requestStatus()
		}, []),
	)

	const copyKey = async (_label: string, value: string) => {
		Clipboard.setString(value)
		await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
	}

	const handleRemoveWriter = (writerKey: string) => {
		Alert.alert(strings.settings.removeWriter, strings.settings.removeWriterMessage(writerKey), [
			{ text: strings.common.cancel, style: 'cancel' },
			{
				text: strings.settings.removeAction,
				style: 'destructive',
				onPress: () => vaultService.removeWriter(writerKey),
			},
		])
	}

	const appVersion = Constants.expoConfig?.version ?? '—'
	const [rpcDelay, setRpcDelay] = useState(() => vaultService.getDebugDelay() > 0)
	const [rpcFail, setRpcFail] = useState(() => vaultService.getDebugFailRate() > 0)

	return (
		<ScrollView
			style={styles.container}
			keyboardDismissMode="on-drag"
			keyboardShouldPersistTaps="handled"
			contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.xl }]}
		>
			<Text style={styles.sectionLabel}>{strings.settings.sectionVault}</Text>
			<View style={styles.card}>
				<Row label={strings.settings.name} value={activeVault?.name ?? strings.common.emDash} />
				<Row label={strings.settings.entriesCount} value={String(entries.length)} />
				{networkStatus && (
					<TouchableOpacity
						style={styles.copyRow}
						onPress={() => copyKey(strings.settings.writerKey, networkStatus.writerKey)}
						activeOpacity={0.7}
					>
						<View style={styles.copyRowInner}>
							<Text style={styles.rowLabel}>{strings.settings.writerKey}</Text>
							<Text style={styles.rowValueMono} numberOfLines={1}>
								{networkStatus.writerKey || strings.common.emDash}
							</Text>
						</View>
						<Ionicons name="copy-outline" size={18} color={colors.primary} />
					</TouchableOpacity>
				)}
			</View>

			<Text style={styles.sectionLabel}>{strings.settings.sectionNetwork}</Text>
			<View style={styles.card}>
				<Row
					label={strings.settings.peers}
					value={networkStatus ? String(networkStatus.peerCount) : strings.common.emDash}
				/>
				<Row
					label={strings.settings.writable}
					value={
						networkStatus
							? networkStatus.writable
								? strings.settings.writableYes
								: strings.settings.writableReadOnly
							: strings.common.emDash
					}
				/>
			</View>

			<Text style={styles.sectionLabel}>{strings.settings.sectionWriters}</Text>
			<View style={styles.card}>
				{networkStatus?.writers?.length ? (
					networkStatus.writers.map((w, i) => {
						const isLocal = w.key === networkStatus.writerKey
						return (
							<View
								key={w.key}
								style={[
									styles.writerRow,
									i !== networkStatus.writers.length - 1 && styles.writerRowSeparator,
								]}
							>
								<Ionicons
									name={w.readOnly ? 'eye-outline' : 'create-outline'}
									size={18}
									color={colors.textSecondary}
								/>
								<View style={styles.writerInfo}>
									<Text style={styles.writerKey} numberOfLines={1}>
										{w.key}
										{isLocal ? ' (you)' : ''}
									</Text>
								</View>
								{!isLocal && (
									<TouchableOpacity
										onPress={() => handleRemoveWriter(w.key)}
										hitSlop={8}
										style={{ padding: spacing.xs }}
									>
										<Ionicons name="person-remove-outline" size={18} color={colors.error} />
									</TouchableOpacity>
								)}
							</View>
						)
					})
				) : (
					<Text style={styles.muted}>{strings.settings.noWriters}</Text>
				)}
			</View>

			{activeVault && (
				<>
					<Text style={styles.sectionLabel}>{strings.settings.sectionDanger}</Text>
					<TouchableOpacity style={styles.dangerButton} onPress={handleLeave} activeOpacity={0.7}>
						<Ionicons name="log-out-outline" size={20} color={colors.error} />
						<Text style={styles.dangerButtonText}>{strings.settings.leaveVault}</Text>
					</TouchableOpacity>
				</>
			)}

			<Text style={styles.sectionLabel}>{strings.settings.sectionAbout}</Text>
			<View style={styles.card}>
				<Row label={strings.settings.appVersion} value={appVersion} />
			</View>

			{__DEV__ && (
				<>
					<Text style={styles.sectionLabel}>Debug</Text>
					<View style={styles.card}>
						<View style={styles.debugRow}>
							<View style={styles.debugInfo}>
								<Text style={styles.debugLabel}>RPC delay (2 s)</Text>
								<Text style={styles.debugHint}>Adds a 2-second delay before every RPC call</Text>
							</View>
							<Switch
								value={rpcDelay}
								onValueChange={(v) => {
									setRpcDelay(v)
									vaultService.setDebugDelay(v ? 2000 : 0)
								}}
								trackColor={{ false: colors.border, true: colors.primary }}
								thumbColor={colors.text}
							/>
						</View>
						<View style={[styles.debugRow, styles.writerRowSeparator]}>
							<View style={styles.debugInfo}>
								<Text style={styles.debugLabel}>50% RPC failure</Text>
								<Text style={styles.debugHint}>
									Half of RPC calls will fail with a simulated error
								</Text>
							</View>
							<Switch
								value={rpcFail}
								onValueChange={(v) => {
									setRpcFail(v)
									vaultService.setDebugFailRate(v ? 0.5 : 0)
								}}
								trackColor={{ false: colors.border, true: colors.error }}
								thumbColor={colors.text}
							/>
						</View>
					</View>
				</>
			)}
		</ScrollView>
	)
}

function Row({ label, value }: { label: string; value: string }) {
	const { colors } = useTheme()
	const styles = useMemo(() => rowStyles(colors), [colors])
	return (
		<View style={styles.row}>
			<Text style={styles.rowLabel}>{label}</Text>
			<Text style={styles.rowValue}>{value}</Text>
		</View>
	)
}

const rowStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		row: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			gap: spacing.md,
			paddingVertical: spacing.sm,
		},
		rowLabel: {
			...typography.subhead,
			color: colors.textSecondary,
		},
		rowValue: {
			...typography.subhead,
			color: colors.text,
			flex: 1,
			textAlign: 'right',
		},
	})

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.background,
		},
		content: {
			paddingHorizontal: spacing.lg,
			gap: spacing.md,
		},
		sectionLabel: {
			...typography.footnote,
			color: colors.textTertiary,
			textTransform: 'uppercase',
			letterSpacing: 0.8,
			marginTop: spacing.md,
		},
		card: {
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			paddingHorizontal: spacing.md,
			paddingVertical: spacing.xs,
		},
		copyRow: {
			flexDirection: 'row',
			alignItems: 'center',
			paddingVertical: spacing.sm,
			gap: spacing.sm,
		},
		copyRowInner: {
			flex: 1,
			gap: 2,
		},
		rowLabel: {
			...typography.caption,
			color: colors.textSecondary,
			textTransform: 'uppercase',
		},
		rowValueMono: {
			...typography.subhead,
			color: colors.text,
			fontFamily: 'monospace',
		},
		writerRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm,
		},
		writerRowSeparator: {
			borderBottomWidth: StyleSheet.hairlineWidth,
			borderBottomColor: colors.border,
		},
		writerInfo: {
			flex: 1,
			gap: 2,
		},
		writerName: {
			...typography.subhead,
			color: colors.text,
		},
		writerKey: {
			...typography.caption,
			color: colors.textTertiary,
			fontFamily: 'monospace',
		},
		muted: {
			...typography.subhead,
			color: colors.textTertiary,
			paddingVertical: spacing.md,
		},
		dangerButton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			backgroundColor: colors.errorSoft,
			paddingVertical: spacing.md,
			borderRadius: radius.md,
			borderWidth: 1,
			borderColor: `${colors.error}30`,
		},
		dangerButtonText: {
			...typography.headline,
			color: colors.error,
		},
		linkRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			paddingVertical: spacing.md,
		},
		linkText: {
			...typography.subhead,
			color: colors.primary,
			fontWeight: '600',
		},
		debugRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.md,
			paddingVertical: spacing.sm,
		},
		debugInfo: {
			flex: 1,
			gap: 2,
		},
		debugLabel: {
			...typography.subhead,
			color: colors.text,
		},
		debugHint: {
			...typography.caption,
			color: colors.textTertiary,
		},
	})
