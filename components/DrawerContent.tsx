import { Ionicons } from '@expo/vector-icons'
import type { DrawerContentComponentProps } from '@react-navigation/drawer'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import { useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'

export function DrawerContent(props: DrawerContentComponentProps) {
	const { navigation } = props
	const { top, bottom } = useSafeAreaInsets()
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const { vaults, activeVaultId } = useAppSelector((s) => s.vault)
	const [panel, setPanel] = useState<'none' | 'create' | 'join'>('none')
	const [newName, setNewName] = useState('')
	const [joinName, setJoinName] = useState('')
	const [joinInvite, setJoinInvite] = useState('')

	const close = useCallback(() => {
		setPanel('none')
		setNewName('')
		setJoinName('')
		setJoinInvite('')
		navigation.closeDrawer()
	}, [navigation])

	const onSelectVault = useCallback(
		(id: string) => {
			vaultService.switchVault(id)
			navigation.closeDrawer()
		},
		[navigation],
	)

	const onCreate = useCallback(() => {
		const name = newName.trim() || `Vault ${vaults.length + 1}`
		vaultService.createVault(name)
		close()
	}, [newName, vaults.length, close])

	const onJoin = useCallback(() => {
		if (!joinInvite.trim()) return
		const name = joinName.trim() || strings.setup.vaultNamePlaceholderJoin
		vaultService.joinVault(name, joinInvite.trim())
		close()
	}, [joinName, joinInvite, close])

	return (
		<KeyboardAwareScrollView
			style={[styles.container, { backgroundColor: colors.surface }]}
			contentContainerStyle={{ paddingTop: top + spacing.md, paddingBottom: bottom + spacing.lg }}
			keyboardDismissMode="on-drag"
			keyboardShouldPersistTaps="handled"
			extraScrollHeight={20}
		>
			<Text style={styles.heading}>{strings.drawer.heading}</Text>
			<View style={styles.list}>
				{vaults.map((v) => {
					const active = v.id === activeVaultId
					return (
						<TouchableOpacity
							key={v.id}
							style={[styles.vaultRow, active && styles.vaultRowActive]}
							onPress={() => onSelectVault(v.id)}
							activeOpacity={0.7}
						>
							<Ionicons
								name={active ? 'folder' : 'folder-outline'}
								size={22}
								color={active ? colors.primary : colors.textSecondary}
							/>
							<Text style={[styles.vaultName, active && styles.vaultNameActive]} numberOfLines={1}>
								{v.name}
							</Text>
							{active && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
						</TouchableOpacity>
					)
				})}
			</View>

			<View style={styles.actions}>
				<TouchableOpacity
					style={styles.actionBtn}
					onPress={() => setPanel(panel === 'create' ? 'none' : 'create')}
					activeOpacity={0.8}
				>
					<Ionicons name="add-circle-outline" size={22} color={colors.primary} />
					<Text style={styles.actionLabel}>{strings.drawer.createVault}</Text>
				</TouchableOpacity>
				<TouchableOpacity
					style={styles.actionBtn}
					onPress={() => setPanel(panel === 'join' ? 'none' : 'join')}
					activeOpacity={0.8}
				>
					<Ionicons name="link-outline" size={22} color={colors.primary} />
					<Text style={styles.actionLabel}>{strings.drawer.joinVault}</Text>
				</TouchableOpacity>
			</View>

			{panel === 'create' && (
				<View style={styles.formCard}>
					<Text style={styles.formTitle}>{strings.drawer.newVault}</Text>
					<TextInput
						style={styles.input}
						value={newName}
						onChangeText={setNewName}
						placeholder={strings.drawer.namePlaceholder}
						placeholderTextColor={colors.textTertiary}
					/>
					<View style={styles.formRow}>
						<TouchableOpacity style={styles.primarySm} onPress={onCreate} activeOpacity={0.8}>
							<Text style={styles.primarySmText}>{strings.drawer.create}</Text>
						</TouchableOpacity>
						<TouchableOpacity onPress={() => setPanel('none')} hitSlop={8}>
							<Text style={styles.cancelText}>{strings.drawer.cancel}</Text>
						</TouchableOpacity>
					</View>
				</View>
			)}

			{panel === 'join' && (
				<View style={styles.formCard}>
					<Text style={styles.formTitle}>{strings.drawer.joinVaultForm}</Text>
					<TextInput
						style={styles.input}
						value={joinName}
						onChangeText={setJoinName}
						placeholder={strings.drawer.namePlaceholder}
						placeholderTextColor={colors.textTertiary}
					/>
					<TextInput
						style={[styles.input, styles.textArea]}
						value={joinInvite}
						onChangeText={setJoinInvite}
						placeholder={strings.drawer.invitePlaceholder}
						placeholderTextColor={colors.textTertiary}
						autoCapitalize="none"
						autoCorrect={false}
						multiline
					/>
					<View style={styles.formRow}>
						<TouchableOpacity
							style={[styles.primarySm, !joinInvite.trim() && { opacity: 0.4 }]}
							onPress={onJoin}
							disabled={!joinInvite.trim()}
							activeOpacity={0.8}
						>
							<Text style={styles.primarySmText}>{strings.drawer.connect}</Text>
						</TouchableOpacity>
						<TouchableOpacity onPress={() => setPanel('none')} hitSlop={8}>
							<Text style={styles.cancelText}>{strings.drawer.cancel}</Text>
						</TouchableOpacity>
					</View>
				</View>
			)}
		</KeyboardAwareScrollView>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			paddingHorizontal: spacing.md,
		},
		heading: {
			...typography.title,
			color: colors.text,
			marginBottom: spacing.md,
		},
		list: {
			gap: spacing.xs,
		},
		vaultRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm + 2,
			paddingHorizontal: spacing.sm,
			borderRadius: radius.md,
			borderWidth: 1,
			borderColor: colors.border,
			backgroundColor: colors.background,
		},
		vaultRowActive: {
			borderColor: colors.primary,
			backgroundColor: colors.primarySoft,
		},
		vaultName: {
			...typography.body,
			color: colors.text,
			flex: 1,
		},
		vaultNameActive: {
			fontWeight: '600',
		},
		actions: {
			marginTop: spacing.lg,
			gap: spacing.sm,
		},
		actionBtn: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm,
		},
		actionLabel: {
			...typography.headline,
			color: colors.primary,
		},
		formCard: {
			marginTop: spacing.md,
			padding: spacing.md,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			backgroundColor: colors.background,
			gap: spacing.sm,
		},
		formTitle: {
			...typography.headline,
			color: colors.text,
		},
		input: {
			backgroundColor: colors.surfacePressed,
			borderWidth: 1,
			borderColor: colors.border,
			borderRadius: radius.md,
			paddingHorizontal: spacing.md,
			paddingVertical: spacing.sm + 2,
			color: colors.text,
			...typography.body,
		},
		textArea: {
			minHeight: 72,
			textAlignVertical: 'top',
		},
		formRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.md,
			marginTop: spacing.xs,
		},
		primarySm: {
			backgroundColor: colors.primary,
			paddingHorizontal: spacing.lg,
			paddingVertical: spacing.sm,
			borderRadius: radius.sm,
		},
		primarySmText: {
			...typography.subhead,
			color: colors.onPrimary,
			fontWeight: '600',
		},
		cancelText: {
			...typography.subhead,
			color: colors.textSecondary,
		},
	})
