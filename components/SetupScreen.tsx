import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import {
	ActivityIndicator,
	Image,
	KeyboardAvoidingView,
	Platform,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from 'react-native'
import { useDebouncedLoading } from '@/hooks/useDebouncedLoading'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import { useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'

export function SetupScreen() {
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const { status, error } = useAppSelector((state) => state.vault)
	const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose')
	const [userName, setUserName] = useState('')
	const [vaultName, setVaultName] = useState('')
	const [inviteCode, setInviteCode] = useState('')

	const isConnecting = status === 'connecting'
	const isCreating = useDebouncedLoading('createVault')
	const isJoining = useDebouncedLoading('joinVault')
	const isBusy = isConnecting || isCreating || isJoining

	const handleCreate = () => {
		const name = vaultName.trim() || strings.setup.vaultNamePlaceholderNew
		vaultService.createVault(name, userName.trim() || undefined)
	}

	const handleJoin = () => {
		if (!inviteCode.trim()) return
		const name = vaultName.trim() || strings.setup.vaultNamePlaceholderJoin
		vaultService.joinVault(name, inviteCode.trim(), userName.trim() || undefined)
	}

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={'padding'}
		>
			<View style={styles.hero}>
				<Image source={require('@/assets/images/icon.png')} style={styles.heroIcon} />
				<Text style={styles.title}>{strings.appName}</Text>
				<Text style={styles.subtitle}>{strings.tagline}</Text>
			</View>

			{isBusy ? (
				<View style={styles.connectingContainer}>
					<ActivityIndicator size="large" color={colors.primary} />
					<Text style={styles.connectingText}>
						{mode === 'join' ? strings.setup.connectingJoin : strings.setup.connectingCreate}
					</Text>
				</View>
			) : (
				<View style={styles.actions}>
					{mode === 'choose' && (
						<>
							<TouchableOpacity
								style={styles.primaryButton}
								onPress={() => setMode('create')}
								activeOpacity={0.8}
							>
								<Ionicons name="add-circle-outline" size={22} color={colors.onPrimary} />
								<Text style={styles.primaryButtonText}>{strings.setup.createVault}</Text>
							</TouchableOpacity>

							<TouchableOpacity
								style={styles.secondaryButton}
								onPress={() => setMode('join')}
								activeOpacity={0.8}
							>
								<Ionicons name="link-outline" size={22} color={colors.onPrimary} />
								<Text style={styles.secondaryButtonText}>{strings.setup.joinVault}</Text>
							</TouchableOpacity>
						</>
					)}

					{mode === 'create' && (
						<>
							<View style={styles.field}>
								<Text style={styles.inputLabel}>{strings.setup.yourName}</Text>
								<TextInput
									style={styles.input}
									value={userName}
									onChangeText={setUserName}
									placeholder={strings.setup.yourNamePlaceholder}
									placeholderTextColor={colors.textTertiary}
									autoFocus
								/>
							</View>

							<View style={styles.field}>
								<Text style={styles.inputLabel}>{strings.setup.vaultName}</Text>
								<TextInput
									style={styles.input}
									value={vaultName}
									onChangeText={setVaultName}
									placeholder={strings.setup.vaultNamePlaceholderNew}
									placeholderTextColor={colors.textTertiary}
								/>
							</View>

							<TouchableOpacity
								style={styles.primaryButton}
								onPress={handleCreate}
								activeOpacity={0.8}
							>
								<Ionicons name="add-circle-outline" size={22} color={colors.onPrimary} />
								<Text style={styles.primaryButtonText}>{strings.setup.createAction}</Text>
							</TouchableOpacity>

							<TouchableOpacity style={styles.textButton} onPress={() => setMode('choose')}>
								<Text style={styles.textButtonLabel}>{strings.setup.back}</Text>
							</TouchableOpacity>
						</>
					)}

					{mode === 'join' && (
						<>
							<View style={styles.field}>
								<Text style={styles.inputLabel}>{strings.setup.yourName}</Text>
								<TextInput
									style={styles.input}
									value={userName}
									onChangeText={setUserName}
									placeholder={strings.setup.yourNamePlaceholder}
									placeholderTextColor={colors.textTertiary}
									autoFocus
								/>
							</View>

							<View style={styles.field}>
								<Text style={styles.inputLabel}>{strings.setup.vaultName}</Text>
								<TextInput
									style={styles.input}
									value={vaultName}
									onChangeText={setVaultName}
									placeholder={strings.setup.vaultNamePlaceholderJoin}
									placeholderTextColor={colors.textTertiary}
								/>
							</View>

							<View style={styles.field}>
								<Text style={styles.inputLabel}>{strings.setup.inviteCode}</Text>
								<TextInput
									style={[styles.input, styles.textArea]}
									value={inviteCode}
									onChangeText={setInviteCode}
									placeholder={strings.setup.inviteCodePlaceholder}
									placeholderTextColor={colors.textTertiary}
									autoCapitalize="none"
									autoCorrect={false}
									multiline
								/>
							</View>

							{error && (
								<View style={styles.errorBadge}>
									<Ionicons name="alert-circle" size={16} color={colors.error} />
									<Text style={styles.errorText}>{error}</Text>
								</View>
							)}

							<TouchableOpacity
								style={[styles.primaryButton, !inviteCode.trim() && styles.buttonDisabled]}
								onPress={handleJoin}
								activeOpacity={0.8}
								disabled={!inviteCode.trim()}
							>
								<Ionicons name="link" size={22} color={colors.onPrimary} />
								<Text style={styles.primaryButtonText}>{strings.setup.connectAction}</Text>
							</TouchableOpacity>

							<TouchableOpacity style={styles.textButton} onPress={() => setMode('choose')}>
								<Text style={styles.textButtonLabel}>{strings.setup.back}</Text>
							</TouchableOpacity>
						</>
					)}
				</View>
			)}

			<Text style={styles.footnote}>{strings.footerNote}</Text>
		</KeyboardAvoidingView>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			justifyContent: 'center',
			paddingHorizontal: spacing.xl,
		},
		hero: {
			alignItems: 'center',
			marginBottom: spacing.xxl,
		},
		heroIcon: {
			width: 96,
			height: 96,
			borderRadius: radius.xl,
			marginBottom: spacing.lg,
		},
		title: {
			...typography.largeTitle,
			color: colors.text,
			marginBottom: spacing.xs,
		},
		subtitle: {
			...typography.callout,
			color: colors.textSecondary,
		},
		actions: {
			gap: spacing.md,
		},
		field: {
			gap: spacing.xs + 2,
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
		primaryButtonText: {
			...typography.headline,
			color: colors.onPrimary,
		},
		buttonDisabled: {
			opacity: 0.4,
		},
		secondaryButton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			backgroundColor: colors.primary,
			paddingVertical: spacing.md,
			borderRadius: radius.md,
			borderWidth: 1,
			borderColor: colors.border,
		},
		secondaryButtonText: {
			...typography.headline,
			color: colors.onPrimary,
		},
		inputLabel: {
			...typography.footnote,
			color: colors.textSecondary,
			textTransform: 'uppercase',
			letterSpacing: 1,
		},
		input: {
			backgroundColor: colors.surface,
			borderWidth: 1,
			borderColor: colors.border,
			borderRadius: radius.md,
			paddingHorizontal: spacing.md,
			paddingVertical: spacing.md - 2,
			color: colors.text,
			...typography.body,
		},
		textArea: {
			minHeight: 80,
			textAlignVertical: 'top',
		},
		errorBadge: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			backgroundColor: colors.errorSoft,
			paddingHorizontal: spacing.md,
			paddingVertical: spacing.sm,
			borderRadius: radius.sm,
		},
		errorText: {
			...typography.footnote,
			color: colors.error,
			flex: 1,
		},
		textButton: {
			alignItems: 'center',
			paddingVertical: spacing.sm,
		},
		textButtonLabel: {
			...typography.callout,
			color: colors.textSecondary,
		},
		connectingContainer: {
			alignItems: 'center',
			gap: spacing.md,
		},
		connectingText: {
			...typography.callout,
			color: colors.textSecondary,
		},
		footnote: {
			...typography.footnote,
			color: colors.textTertiary,
			textAlign: 'center',
			marginTop: spacing.xxl,
		},
	})
