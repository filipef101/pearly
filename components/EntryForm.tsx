import { Ionicons } from '@expo/vector-icons'
import Constants from 'expo-constants'
import * as DocumentPicker from 'expo-document-picker'
import * as FileSystem from 'expo-file-system/legacy'
import * as Haptics from 'expo-haptics'
import { useEffect, useMemo, useState } from 'react'
import {
	Modal,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { ColorPicker, PRESET_COLORS } from '@/components/ColorPicker'
import { DEFAULT_ENTRY_ICONS, IconPicker } from '@/components/IconPicker'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import type { EntryData, EntryMeta } from '@/lib/types'
import type { UpsertFileOption } from '@/store/vaultService'

export type EntryFormMode = 'add' | 'edit'

type Props = {
	visible: boolean
	mode: EntryFormMode
	initialKey?: string
	initialData?: EntryData
	hasExistingFile?: boolean
	onClose: () => void
	onSubmit: (key: string, data: EntryData, file: UpsertFileOption) => void
}

type EntryType = 'password' | 'note'

const defaultIcon = DEFAULT_ENTRY_ICONS[0]
const defaultColor = PRESET_COLORS[0]

export function EntryForm({
	visible,
	mode,
	initialKey = '',
	initialData,
	hasExistingFile = false,
	onClose,
	onSubmit,
}: Props) {
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const [entryType, setEntryType] = useState<EntryType>('password')
	const [label, setLabel] = useState('')
	const [username, setUsername] = useState('')
	const [password, setPassword] = useState('')
	const [url, setUrl] = useState('')
	const [content, setContent] = useState('')
	const [icon, setIcon] = useState<string>(defaultIcon)
	const [color, setColor] = useState<string>(defaultColor)
	const [pickedName, setPickedName] = useState<string | null>(null)
	const [pickedMime, setPickedMime] = useState<string | null>(null)
	const [pickedBase64, setPickedBase64] = useState<string | null>(null)
	const [removeFile, setRemoveFile] = useState(false)

	useEffect(() => {
		if (!visible) return
		const d = initialData
		if (mode === 'edit' && d) {
			const type = d.type === 'canvas' ? 'note' : d.type
			setEntryType(type)
			setLabel(initialKey)
			setIcon(d.meta?.icon ?? defaultIcon)
			setColor(d.meta?.color ?? defaultColor)
			setRemoveFile(false)
			setPickedBase64(null)
			setPickedName(null)
			setPickedMime(null)
			if (d.type === 'password') {
				setUsername(d.username)
				setPassword(d.password)
				setUrl(d.url)
				setContent('')
			} else if (d.type === 'note') {
				setContent(d.content)
				setUsername('')
				setPassword('')
				setUrl('')
			}
		} else if (mode === 'add') {
			setEntryType('password')
			setLabel('')
			setUsername('')
			setPassword('')
			setUrl('')
			setContent('')
			setIcon(defaultIcon)
			setColor(defaultColor)
			setPickedBase64(null)
			setPickedName(null)
			setPickedMime(null)
			setRemoveFile(false)
		}
	}, [visible, mode, initialKey, initialData])

	const canSave = label.trim() && (entryType === 'password' ? password.trim() : content.trim())

	const resetLocal = () => {
		setPickedBase64(null)
		setPickedName(null)
		setPickedMime(null)
		setRemoveFile(false)
	}

	const handlePickFile = async () => {
		const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true })
		if (res.canceled || !res.assets?.[0]) return
		const asset = res.assets[0]
		const b64 = await FileSystem.readAsStringAsync(asset.uri, {
			encoding: FileSystem.EncodingType.Base64,
		})
		setPickedBase64(b64)
		setPickedName(asset.name ?? 'file')
		setPickedMime(asset.mimeType ?? null)
		setRemoveFile(false)
		await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
	}

	const clearPicked = () => {
		setPickedBase64(null)
		setPickedName(null)
		setPickedMime(null)
	}

	const buildMeta = (base: EntryData['meta']): EntryMeta | undefined => {
		const device = Constants.deviceName ?? 'This device'
		const hasFile = !!pickedBase64 || (hasExistingFile && !removeFile && mode === 'edit')
		const next: EntryMeta = {
			...base,
			icon,
			color,
			createdBy: mode === 'add' ? device : base?.createdBy,
		}
		if (hasFile) {
			next.hasAttachment = true
			next.attachmentName = pickedName ?? base?.attachmentName ?? 'Attachment'
			const mime = pickedMime ?? base?.attachmentMime
			if (mime) next.attachmentMime = mime
		} else {
			next.hasAttachment = false
			next.attachmentName = undefined
			next.attachmentMime = undefined
		}
		return next
	}

	const handleSave = async () => {
		if (!canSave) return
		const baseMeta = initialData?.meta
		let data: EntryData
		if (entryType === 'password') {
			data = {
				type: 'password',
				username: username.trim(),
				password: password.trim(),
				url: url.trim(),
				meta: buildMeta(baseMeta),
			}
		} else {
			data = {
				type: 'note',
				content: content.trim(),
				meta: buildMeta(baseMeta),
			}
		}

		let file: UpsertFileOption = { mode: 'keep' }
		if (pickedBase64) {
			file = {
				mode: 'replace',
				base64: pickedBase64,
				name: pickedName ?? undefined,
				mimeType: pickedMime ?? undefined,
			}
		} else if (mode === 'edit' && hasExistingFile && removeFile) {
			file = { mode: 'clear' }
		}

		await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
		onSubmit(label.trim(), data, file)
		onClose()
	}

	const handleClose = () => {
		resetLocal()
		onClose()
	}

	const attachmentLine =
		pickedName ?? (hasExistingFile && !removeFile ? initialData?.meta?.attachmentName : null)

	return (
		<Modal visible={visible} animationType="slide" transparent>
			<View style={styles.overlay}>
				<View style={styles.sheet}>
					<View style={styles.handle} />

					<View style={styles.header}>
						<Text style={styles.title}>
							{mode === 'add' ? strings.entryForm.newEntry : strings.entryForm.editEntry}
						</Text>
						<TouchableOpacity onPress={handleClose} hitSlop={12}>
							<Ionicons name="close-circle-outline" size={28} color={colors.textTertiary} />
						</TouchableOpacity>
					</View>

					<View style={styles.typePicker}>
						<TouchableOpacity
							style={[styles.typeOption, entryType === 'password' && styles.typeOptionActive]}
							onPress={() => setEntryType('password')}
						>
							<Ionicons
								name="key-outline"
								size={18}
								color={entryType === 'password' ? colors.primary : colors.textTertiary}
							/>
							<Text style={[styles.typeLabel, entryType === 'password' && styles.typeLabelActive]}>
								{strings.entryForm.password}
							</Text>
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.typeOption, entryType === 'note' && styles.typeOptionActive]}
							onPress={() => setEntryType('note')}
						>
							<Ionicons
								name="document-text-outline"
								size={18}
								color={entryType === 'note' ? colors.primary : colors.textTertiary}
							/>
							<Text style={[styles.typeLabel, entryType === 'note' && styles.typeLabelActive]}>
								{strings.entryForm.note}
							</Text>
						</TouchableOpacity>
					</View>

					<KeyboardAwareScrollView
						style={styles.form}
						contentContainerStyle={styles.formContent}
						keyboardDismissMode="on-drag"
						keyboardShouldPersistTaps="handled"
						extraScrollHeight={40}
					>
						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{strings.entryForm.label}</Text>
							<TextInput
								style={[styles.input, mode === 'edit' && styles.inputDisabled]}
								value={label}
								onChangeText={setLabel}
								placeholder={
									entryType === 'password'
										? strings.entryForm.labelPlaceholderPassword
										: strings.entryForm.labelPlaceholderNote
								}
								placeholderTextColor={colors.textTertiary}
								autoCapitalize="words"
								editable={mode === 'add'}
							/>
						</View>

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{strings.entryForm.icon}</Text>
							<IconPicker value={icon} onChange={setIcon} />
						</View>

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{strings.entryForm.color}</Text>
							<ColorPicker value={color} onChange={setColor} />
						</View>

						{entryType === 'password' ? (
							<>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>{strings.entryForm.usernameEmail}</Text>
									<TextInput
										style={styles.input}
										value={username}
										onChangeText={setUsername}
										placeholder={strings.entryForm.usernamePlaceholder}
										placeholderTextColor={colors.textTertiary}
										autoCapitalize="none"
										keyboardType="email-address"
									/>
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>{strings.entryForm.passwordField}</Text>
									<TextInput
										style={styles.input}
										value={password}
										onChangeText={setPassword}
										placeholder={strings.entryForm.passwordPlaceholder}
										placeholderTextColor={colors.textTertiary}
										secureTextEntry
									/>
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>{strings.entryForm.websiteField}</Text>
									<TextInput
										style={styles.input}
										value={url}
										onChangeText={setUrl}
										placeholder={strings.entryForm.websitePlaceholder}
										placeholderTextColor={colors.textTertiary}
										autoCapitalize="none"
										keyboardType="url"
									/>
								</View>
							</>
						) : (
							<View style={styles.field}>
								<Text style={styles.fieldLabel}>{strings.entryForm.contentField}</Text>
								<TextInput
									style={[styles.input, styles.textArea]}
									value={content}
									onChangeText={setContent}
									placeholder={strings.entryForm.contentPlaceholder}
									placeholderTextColor={colors.textTertiary}
									multiline
									textAlignVertical="top"
								/>
							</View>
						)}

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{strings.entryForm.attachmentField}</Text>
							{attachmentLine && !removeFile ? (
								<View style={styles.attachRow}>
									<Ionicons name="attach-outline" size={18} color={colors.primary} />
									<Text style={styles.attachName} numberOfLines={1}>
										{attachmentLine}
									</Text>
									<TouchableOpacity
										onPress={pickedBase64 ? clearPicked : () => setRemoveFile(true)}
									>
										<Text style={styles.attachRemove}>{strings.entryForm.removeAttachment}</Text>
									</TouchableOpacity>
								</View>
							) : removeFile && hasExistingFile ? (
								<TouchableOpacity onPress={() => setRemoveFile(false)} style={styles.attachRow}>
									<Text style={styles.attachRemove}>{strings.entryForm.undoRemove}</Text>
								</TouchableOpacity>
							) : null}
							<TouchableOpacity
								style={styles.attachBtn}
								onPress={handlePickFile}
								activeOpacity={0.8}
							>
								<Ionicons name="document-attach-outline" size={20} color={colors.primary} />
								<Text style={styles.attachBtnText}>{strings.entryForm.attachFile}</Text>
							</TouchableOpacity>
						</View>
					</KeyboardAwareScrollView>

					<TouchableOpacity
						style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
						onPress={handleSave}
						activeOpacity={0.8}
						disabled={!canSave}
					>
						<Ionicons name="checkmark-circle-outline" size={22} color={colors.onPrimary} />
						<Text style={styles.saveButtonText}>
							{mode === 'add' ? strings.entryForm.saveEntry : strings.entryForm.update}
						</Text>
					</TouchableOpacity>
				</View>
			</View>
		</Modal>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		overlay: {
			flex: 1,
			justifyContent: 'flex-end',
			backgroundColor: 'rgba(0, 0, 0, 0.5)',
		},
		sheet: {
			backgroundColor: colors.background,
			borderTopLeftRadius: radius.xl,
			borderTopRightRadius: radius.xl,
			paddingBottom: spacing.xl + spacing.md,
			maxHeight: '92%',
		},
		handle: {
			width: 36,
			height: 4,
			borderRadius: 2,
			backgroundColor: colors.border,
			alignSelf: 'center',
			marginTop: spacing.sm,
			marginBottom: spacing.md,
		},
		header: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			marginBottom: spacing.lg,
			paddingHorizontal: spacing.lg,
		},
		title: {
			...typography.title,
			color: colors.text,
		},
		typePicker: {
			flexDirection: 'row',
			gap: spacing.sm,
			marginBottom: spacing.lg,
			paddingHorizontal: spacing.lg,
		},
		typeOption: {
			flex: 1,
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm + 2,
			borderRadius: radius.md,
			borderWidth: 1,
			borderColor: colors.border,
			backgroundColor: colors.surface,
		},
		typeOptionActive: {
			borderColor: colors.primary,
			backgroundColor: colors.primarySoft,
		},
		typeLabel: {
			...typography.subhead,
			color: colors.textTertiary,
		},
		typeLabelActive: {
			color: colors.primary,
			fontWeight: '600',
		},
		form: {
			flexGrow: 0,
		},
		formContent: {
			gap: spacing.md,
			paddingHorizontal: spacing.lg,
			paddingBottom: spacing.lg,
		},
		field: {
			gap: spacing.xs + 2,
		},
		fieldLabel: {
			...typography.footnote,
			color: colors.textSecondary,
			textTransform: 'uppercase',
			letterSpacing: 0.8,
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
		inputDisabled: {
			opacity: 0.65,
		},
		textArea: {
			minHeight: 120,
			textAlignVertical: 'top',
		},
		attachRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.xs,
		},
		attachName: {
			...typography.subhead,
			color: colors.text,
			flex: 1,
		},
		attachRemove: {
			...typography.subhead,
			color: colors.error,
			fontWeight: '600',
		},
		attachBtn: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm,
		},
		attachBtnText: {
			...typography.subhead,
			color: colors.primary,
			fontWeight: '600',
		},
		saveButton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			backgroundColor: colors.primary,
			paddingVertical: spacing.md,
			borderRadius: radius.md,
			marginHorizontal: spacing.lg,
		},
		saveButtonDisabled: {
			opacity: 0.4,
		},
		saveButtonText: {
			...typography.headline,
			color: colors.onPrimary,
		},
	})
