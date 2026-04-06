import { Ionicons } from '@expo/vector-icons'
import Clipboard from '@react-native-clipboard/clipboard'
import * as Haptics from 'expo-haptics'
import { useNavigation } from 'expo-router'
import { useLayoutEffect, useMemo, useState } from 'react'
import {
	ActivityIndicator,
	Alert,
	ScrollView,
	Share,
	StyleSheet,
	Switch,
	Text,
	TouchableOpacity,
	View,
} from 'react-native'
import { useDebouncedLoading } from '@/hooks/useDebouncedLoading'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import { useAppDispatch, useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'
import { clearInvite } from '@/store/vaultSlice'

export default function ShareScreen() {
	const navigation = useNavigation()
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const invite = useAppSelector((state) => state.vault.invite)
	const activeVault = useAppSelector((state) => {
		const { vaults, activeVaultId } = state.vault
		return vaults.find((vault) => vault.id === activeVaultId)
	})
	const inviteLoading = useDebouncedLoading('invite')
	const dispatch = useAppDispatch()
	const [readOnly, setReadOnly] = useState(false)

	useLayoutEffect(() => {
		navigation.setOptions({
			headerTitle: activeVault
				? strings.share.titleWithVault(activeVault.name)
				: strings.share.title,
		})
	}, [navigation, activeVault?.name, activeVault])

	const handleGenerate = () => vaultService.createInvite(readOnly)

	const handleCopy = async () => {
		if (!invite) return
		Clipboard.setString(invite)
		await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
		Alert.alert(strings.share.copiedTitle, strings.share.copiedMessage)
	}

	const handleShare = async () => {
		if (!invite) return
		await Share.share({ message: invite })
	}

	const handleRevoke = () => {
		Alert.alert(strings.share.revokeTitle, strings.share.revokeMessage, [
			{ text: strings.common.cancel, style: 'cancel' },
			{
				text: strings.share.revokeAction,
				style: 'destructive',
				onPress: () => {
					vaultService.deleteInvite()
					dispatch(clearInvite())
				},
			},
		])
	}

	return (
		<ScrollView
			style={styles.container}
			contentContainerStyle={styles.content}
			keyboardDismissMode="on-drag"
			keyboardShouldPersistTaps="handled"
		>
			<Text style={styles.description}>{strings.share.description}</Text>

			{invite ? (
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="qr-code-outline" size={20} color={colors.primary} />
						<Text style={styles.cardTitle}>{strings.share.inviteCode}</Text>
					</View>
					<Text style={styles.inviteCode} selectable numberOfLines={4}>
						{invite}
					</Text>
					<View style={styles.cardActions}>
						<TouchableOpacity style={styles.actionButton} onPress={handleCopy} activeOpacity={0.7}>
							<Ionicons name="copy-outline" size={18} color={colors.primary} />
							<Text style={styles.actionText}>{strings.share.copy}</Text>
						</TouchableOpacity>
						<TouchableOpacity style={styles.actionButton} onPress={handleShare} activeOpacity={0.7}>
							<Ionicons name="share-outline" size={18} color={colors.primary} />
							<Text style={styles.actionText}>{strings.share.shareAction}</Text>
						</TouchableOpacity>
						<TouchableOpacity
							style={styles.actionButton}
							onPress={() => dispatch(clearInvite())}
							activeOpacity={0.7}
						>
							<Ionicons name="close-circle-outline" size={18} color={colors.textSecondary} />
							<Text style={[styles.actionText, { color: colors.textSecondary }]}>
								{strings.share.dismiss}
							</Text>
						</TouchableOpacity>
					</View>
					<TouchableOpacity style={styles.revokeButton} onPress={handleRevoke} activeOpacity={0.7}>
						<Ionicons name="ban-outline" size={16} color={colors.error} />
						<Text style={styles.revokeText}>{strings.share.revokeInvite}</Text>
					</TouchableOpacity>
				</View>
			) : (
				<>
					<View style={styles.toggleRow}>
						<View style={styles.toggleInfo}>
							<Text style={styles.toggleLabel}>{strings.share.readOnlyLabel}</Text>
							<Text style={styles.toggleHint}>{strings.share.readOnlyHint}</Text>
						</View>
						<Switch
							value={readOnly}
							onValueChange={setReadOnly}
							trackColor={{ false: colors.border, true: colors.primary }}
							thumbColor={colors.text}
						/>
					</View>
					<TouchableOpacity
						style={[styles.primaryButton, inviteLoading && styles.buttonDisabled]}
						onPress={handleGenerate}
						activeOpacity={0.8}
						disabled={inviteLoading}
					>
						{inviteLoading ? (
							<ActivityIndicator size="small" color={colors.onPrimary} />
						) : (
							<Ionicons name="qr-code-outline" size={22} color={colors.onPrimary} />
						)}
						<Text style={styles.primaryButtonText}>
							{inviteLoading
								? 'Generating...'
								: readOnly
									? strings.share.generateReadOnly
									: strings.share.generateInvite}
						</Text>
					</TouchableOpacity>
				</>
			)}

			<View style={styles.infoCard}>
				<Ionicons name="shield-checkmark-outline" size={20} color={colors.success} />
				<Text style={styles.infoText}>{strings.share.infoEncryption}</Text>
			</View>
		</ScrollView>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.background,
		},
		content: {
			padding: spacing.lg,
			gap: spacing.lg,
		},
		description: {
			...typography.callout,
			color: colors.textSecondary,
			lineHeight: 22,
		},
		card: {
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			padding: spacing.md,
			gap: spacing.md,
		},
		cardHeader: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
		},
		cardTitle: {
			...typography.headline,
			color: colors.text,
		},
		inviteCode: {
			...typography.subhead,
			color: colors.textSecondary,
			fontFamily: 'monospace',
			backgroundColor: colors.surfacePressed,
			borderRadius: radius.sm,
			padding: spacing.md,
			overflow: 'hidden',
		},
		cardActions: {
			flexDirection: 'row',
			gap: spacing.sm,
		},
		actionButton: {
			flex: 1,
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.xs,
			paddingVertical: spacing.sm,
			borderRadius: radius.sm,
			backgroundColor: colors.primarySoft,
		},
		actionText: {
			...typography.footnote,
			color: colors.primary,
			fontWeight: '600',
		},
		revokeButton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.xs,
			paddingVertical: spacing.sm,
		},
		revokeText: {
			...typography.footnote,
			color: colors.error,
		},
		toggleRow: {
			flexDirection: 'row',
			alignItems: 'center',
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			padding: spacing.md,
			gap: spacing.md,
		},
		toggleInfo: {
			flex: 1,
			gap: spacing.xs,
		},
		toggleLabel: {
			...typography.headline,
			color: colors.text,
		},
		toggleHint: {
			...typography.footnote,
			color: colors.textSecondary,
			lineHeight: 18,
		},
		primaryButton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			backgroundColor: colors.primary,
			paddingVertical: spacing.md,
			borderRadius: radius.md,
		},
		buttonDisabled: {
			opacity: 0.6,
		},
		primaryButtonText: {
			...typography.headline,
			color: colors.onPrimary,
		},
		infoCard: {
			flexDirection: 'row',
			alignItems: 'flex-start',
			gap: spacing.md,
			backgroundColor: colors.successSoft,
			borderRadius: radius.md,
			padding: spacing.md,
		},
		infoText: {
			...typography.subhead,
			color: colors.success,
			flex: 1,
			lineHeight: 20,
		},
	})
