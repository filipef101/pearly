import { Ionicons } from '@expo/vector-icons'
import Clipboard from '@react-native-clipboard/clipboard'
import * as FileSystem from 'expo-file-system/legacy'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router'
import { type ReactNode, useCallback, useLayoutEffect, useMemo, useState } from 'react'
import {
	Alert,
	Image,
	Linking,
	Platform,
	Share,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { EntryForm } from '@/components/EntryForm'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import type { EntryComment, EntryData, VaultEntry } from '@/lib/types'
import { useAppSelector } from '@/store'
import type { UpsertFileOption } from '@/store/vaultService'
import * as vaultService from '@/store/vaultService'

export default function EntryDetailScreen() {
	const { key: keyParam } = useLocalSearchParams<{ key: string }>()
	const key = typeof keyParam === 'string' ? decodeURIComponent(keyParam) : ''
	const navigation = useNavigation()
	const router = useRouter()
	const { bottom } = useSafeAreaInsets()
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const entries = useAppSelector((s) => s.vault.entries)
	const entry = useMemo(() => entries.find((e) => e.key === key), [entries, key])
	const [revealed, setRevealed] = useState(false)
	const [copiedField, setCopiedField] = useState<string | null>(null)
	const [showEdit, setShowEdit] = useState(false)
	const [commentText, setCommentText] = useState('')
	const displayName = useAppSelector((s) => s.vault.displayName)

	useLayoutEffect(() => {
		navigation.setOptions({
			headerTitle: key || strings.entryDetail.title,
			headerRight: () => (
				<TouchableOpacity
					onPress={() => setShowEdit(true)}
					style={{ marginHorizontal: spacing.sm, padding: spacing.xs }}
					hitSlop={12}
				>
					<Text style={{ color: colors.primary, fontSize: 17, fontWeight: '600' }}>
						{strings.entryDetail.edit}
					</Text>
				</TouchableOpacity>
			),
		})
	}, [navigation, key, colors.primary])

	const copyValue = useCallback(async (field: string, value: string) => {
		Clipboard.setString(value)
		await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
		setCopiedField(field)
		setTimeout(() => setCopiedField(null), 1200)
	}, [])

	const onSubmitEdit = useCallback(
		(_k: string, data: EntryData, file: UpsertFileOption) => {
			vaultService.upsertEntry(key, data, file)
		},
		[key],
	)

	const onDelete = useCallback(() => {
		Alert.alert(strings.entryDetail.deleteEntry, strings.entryDetail.deleteEntryMessage(key), [
			{ text: strings.common.cancel, style: 'cancel' },
			{
				text: strings.common.delete,
				style: 'destructive',
				onPress: async () => {
					await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
					vaultService.removeEntry(key)
					router.back()
				},
			},
		])
	}, [key, router])

	const isOpenableUrl = useCallback((raw: string) => {
		const trimmed = raw.trim()
		if (!trimmed) return false
		return (
			/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/.+/.test(trimmed) ||
			/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)
		)
	}, [])

	const openUrl = useCallback(async (raw: string) => {
		const url = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw.trim())
			? raw.trim()
			: `https://${raw.trim()}`
		try {
			await Linking.openURL(url)
		} catch {
			Alert.alert(strings.entryDetail.cannotOpenUrl, strings.entryDetail.cannotOpenUrlMessage(raw))
		}
	}, [])

	const shareAttachment = useCallback(async (e: VaultEntry) => {
		if (!e.file?.base64) return
		const rawName = e.data.meta?.attachmentName ?? 'attachment'
		const safeName = `pearly-${e.key}-${rawName}`.replace(/[^a-zA-Z0-9._-]/g, '_')
		const path = `${FileSystem.cacheDirectory}${safeName}`
		await FileSystem.writeAsStringAsync(path, e.file.base64, {
			encoding: FileSystem.EncodingType.Base64,
		})
		await Share.share({ url: path })
	}, [])

	if (!entry || entry.data.type === 'canvas') {
		return (
			<View style={[styles.container, styles.centered]}>
				<Text style={styles.muted}>
					{entry ? strings.entryDetail.canvasNotViewable : strings.entryDetail.entryNotFound}
				</Text>
			</View>
		)
	}

	const { data } = entry
	const isPassword = data.type === 'password'
	const mime = data.meta?.attachmentMime
	const imageUri =
		mime?.startsWith('image/') && entry.file?.base64
			? `data:${mime};base64,${entry.file.base64}`
			: null

	return (
		<>
			<KeyboardAwareScrollView
				style={styles.container}
				contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom + spacing.xxl }}
				keyboardDismissMode="on-drag"
				keyboardShouldPersistTaps="handled"
				extraScrollHeight={20}
			>
				{(data.meta?.icon || data.meta?.color) && (
					<View style={styles.badgeRow}>
						{data.meta?.color && (
							<View style={[styles.colorDot, { backgroundColor: data.meta.color }]} />
						)}
						{data.meta?.icon && data.meta.icon in Ionicons.glyphMap && (
							<Ionicons
								name={data.meta.icon as keyof typeof Ionicons.glyphMap}
								size={22}
								color={data.meta?.color ?? colors.primary}
							/>
						)}
					</View>
				)}
				{data.meta?.createdBy && (
					<Text style={styles.createdBy}>{strings.entryDetail.addedBy(data.meta.createdBy)}</Text>
				)}

				{isPassword ? (
					<>
						<FieldRow
							label={strings.entryDetail.username}
							value={data.username}
							onCopy={() => copyValue('user', data.username)}
							copied={copiedField === 'user'}
							colors={colors}
							fieldStyles={styles}
						/>
						<FieldRow
							label={strings.entryDetail.password}
							value={revealed ? data.password : strings.entryDetail.passwordMask}
							onCopy={() => copyValue('pass', data.password)}
							copied={copiedField === 'pass'}
							colors={colors}
							fieldStyles={styles}
							auxRight={
								<TouchableOpacity
									onPress={async () => {
										await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
										setRevealed((r) => !r)
									}}
									hitSlop={8}
								>
									<Ionicons
										name={revealed ? 'eye-off-outline' : 'eye-outline'}
										size={20}
										color={colors.textTertiary}
									/>
								</TouchableOpacity>
							}
						/>
						<FieldRow
							label={strings.entryDetail.website}
							value={data.url}
							onCopy={() => copyValue('url', data.url)}
							copied={copiedField === 'url'}
							colors={colors}
							fieldStyles={styles}
							auxRight={
								isOpenableUrl(data.url) ? (
									<TouchableOpacity onPress={() => openUrl(data.url)} hitSlop={8}>
										<Ionicons name="open-outline" size={20} color={colors.primary} />
									</TouchableOpacity>
								) : undefined
							}
						/>
					</>
				) : data.type === 'note' ? (
					<FieldRow
						label={strings.entryDetail.content}
						value={data.content}
						onCopy={() => copyValue('note', data.content)}
						copied={copiedField === 'note'}
						colors={colors}
						fieldStyles={styles}
						multiline
					/>
				) : null}

				{(entry.file || data.meta?.hasAttachment) && (
					<View style={styles.attachSection}>
						<Text style={styles.sectionTitle}>{strings.entryDetail.attachment}</Text>
						{imageUri ? (
							<Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
						) : null}
						<Text style={styles.attachMeta}>
							{data.meta?.attachmentName ?? strings.entryDetail.attachment}
							{entry.file?.size != null ? ` · ${Math.round(entry.file.size / 1024)} KB` : ''}
						</Text>
						{entry.file?.base64 && (
							<TouchableOpacity style={styles.shareBtn} onPress={() => shareAttachment(entry)}>
								<Ionicons name="share-outline" size={20} color={colors.primary} />
								<Text style={styles.shareBtnText}>{strings.entryDetail.shareExport}</Text>
							</TouchableOpacity>
						)}
					</View>
				)}

				<View style={styles.commentsSection}>
					<Text style={styles.sectionTitle}>{strings.entryDetail.comments}</Text>
					{(data.meta?.comments ?? []).map((c: EntryComment) => (
						<View key={c.id} style={styles.commentBubble}>
							<View style={styles.commentHeader}>
								<Text style={styles.commentAuthor}>{c.author}</Text>
								<Text style={styles.commentTime}>
									{new Date(c.timestamp).toLocaleDateString(undefined, {
										month: 'short',
										day: 'numeric',
										hour: '2-digit',
										minute: '2-digit',
									})}
								</Text>
							</View>
							<Text style={styles.commentBody}>{c.text}</Text>
							{c.author === displayName && (
								<TouchableOpacity
									onPress={() => {
										Alert.alert(strings.entryDetail.deleteComment, '', [
											{ text: strings.common.cancel, style: 'cancel' },
											{
												text: strings.common.delete,
												style: 'destructive',
												onPress: () => vaultService.removeComment(entry, c.id),
											},
										])
									}}
									hitSlop={8}
									style={styles.commentDelete}
								>
									<Ionicons name="close-circle" size={16} color={colors.textTertiary} />
								</TouchableOpacity>
							)}
						</View>
					))}
					<View style={styles.commentInput}>
						<TextInput
							style={styles.commentField}
							value={commentText}
							onChangeText={setCommentText}
							placeholder={strings.entryDetail.commentPlaceholder(displayName)}
							placeholderTextColor={colors.textTertiary}
							multiline
						/>
						<TouchableOpacity
							onPress={async () => {
								if (!commentText.trim()) return
								await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
								vaultService.addComment(entry, commentText.trim())
								setCommentText('')
							}}
							disabled={!commentText.trim()}
							style={{ opacity: commentText.trim() ? 1 : 0.3 }}
						>
							<Ionicons name="arrow-up-circle-outline" size={30} color={colors.primary} />
						</TouchableOpacity>
					</View>
				</View>

				<TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.8}>
					<Ionicons name="trash-outline" size={20} color={colors.error} />
					<Text style={styles.deleteText}>{strings.entryDetail.deleteAction}</Text>
				</TouchableOpacity>
			</KeyboardAwareScrollView>

			<EntryForm
				visible={showEdit}
				mode="edit"
				initialKey={key}
				initialData={data}
				hasExistingFile={!!entry.file}
				onClose={() => setShowEdit(false)}
				onSubmit={onSubmitEdit}
			/>
		</>
	)
}

function FieldRow({
	label,
	value,
	onCopy,
	copied,
	colors,
	fieldStyles,
	multiline,
	auxRight,
}: {
	label: string
	value: string
	onCopy: () => void
	copied: boolean
	colors: ThemeColors
	fieldStyles: {
		fieldBlock: object
		fieldLabel: object
		fieldRow: object
		fieldValue: object
		fieldValueMulti: object
		copyIcon: object
	}
	multiline?: boolean
	auxRight?: ReactNode
}) {
	return (
		<TouchableOpacity style={fieldStyles.fieldBlock} onPress={onCopy} activeOpacity={0.75}>
			<Text style={fieldStyles.fieldLabel}>{label}</Text>
			<View style={fieldStyles.fieldRow}>
				<Text
					style={[fieldStyles.fieldValue, multiline && fieldStyles.fieldValueMulti]}
					numberOfLines={multiline ? undefined : 1}
					selectable
				>
					{value}
				</Text>
				{auxRight}
				<TouchableOpacity onPress={onCopy} hitSlop={10} style={fieldStyles.copyIcon}>
					<Ionicons
						name={copied ? 'checkmark-circle' : 'copy-outline'}
						size={20}
						color={copied ? colors.success : colors.primary}
					/>
				</TouchableOpacity>
			</View>
		</TouchableOpacity>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.background,
		},
		centered: {
			justifyContent: 'center',
			alignItems: 'center',
		},
		muted: {
			...typography.subhead,
			color: colors.textTertiary,
		},
		badgeRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			marginBottom: spacing.sm,
		},
		colorDot: {
			width: 14,
			height: 14,
			borderRadius: 7,
			borderWidth: StyleSheet.hairlineWidth,
			borderColor: colors.border,
		},
		createdBy: {
			...typography.footnote,
			color: colors.textSecondary,
			marginBottom: spacing.lg,
		},
		fieldBlock: {
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			padding: spacing.md,
			marginBottom: spacing.md,
		},
		fieldLabel: {
			...typography.caption,
			color: colors.textTertiary,
			marginBottom: spacing.xs,
		},
		fieldRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
		},
		fieldValue: {
			...typography.body,
			color: colors.text,
			flex: 1,
			fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
		},
		fieldValueMulti: {
			fontFamily: undefined,
		},
		copyIcon: {
			padding: spacing.xs,
		},
		sectionTitle: {
			...typography.headline,
			color: colors.text,
			marginBottom: spacing.sm,
		},
		attachSection: {
			marginTop: spacing.md,
			marginBottom: spacing.xl,
			padding: spacing.md,
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			gap: spacing.sm,
		},
		preview: {
			width: '100%',
			height: 200,
			borderRadius: radius.md,
			backgroundColor: colors.surfacePressed,
		},
		attachMeta: {
			...typography.subhead,
			color: colors.textSecondary,
		},
		shareBtn: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sm,
			paddingVertical: spacing.sm,
		},
		shareBtnText: {
			...typography.headline,
			color: colors.primary,
		},
		deleteBtn: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sm,
			marginTop: spacing.xl,
			paddingVertical: spacing.md,
			borderRadius: radius.md,
			backgroundColor: colors.errorSoft,
			borderWidth: 1,
			borderColor: colors.error,
		},
		deleteText: {
			...typography.headline,
			color: colors.error,
		},
		commentsSection: {
			marginTop: spacing.lg,
			gap: spacing.sm,
		},
		commentBubble: {
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			padding: spacing.md,
		},
		commentHeader: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			marginBottom: spacing.xs,
		},
		commentAuthor: {
			...typography.footnote,
			color: colors.primary,
			fontWeight: '600',
		},
		commentTime: {
			...typography.caption,
			color: colors.textTertiary,
		},
		commentBody: {
			...typography.subhead,
			color: colors.text,
			lineHeight: 20,
		},
		commentDelete: {
			position: 'absolute',
			top: spacing.sm,
			right: spacing.sm,
		},
		commentInput: {
			flexDirection: 'row',
			alignItems: 'flex-end',
			gap: spacing.sm,
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			paddingLeft: spacing.md,
			paddingRight: spacing.sm,
			paddingVertical: spacing.sm,
		},
		commentField: {
			flex: 1,
			...typography.subhead,
			color: colors.text,
			maxHeight: 80,
			paddingVertical: spacing.xs,
		},
	})
