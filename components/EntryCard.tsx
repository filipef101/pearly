import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import type { VaultEntry } from '@/lib/types'

type Props = {
	entry: VaultEntry
}

export function EntryCard({ entry }: Props) {
	const { key, data } = entry
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const router = useRouter()

	const isPassword = data.type === 'password'
	const { meta } = data
	const fallback = isPassword ? 'key-outline' : 'document-text-outline'
	const rawIcon = meta?.icon
	const iconName = (
		rawIcon && rawIcon in Ionicons.glyphMap ? rawIcon : fallback
	) as keyof typeof Ionicons.glyphMap
	const tint = meta?.color ? meta.color : isPassword ? colors.primary : colors.textSecondary
	const subtitle = isPassword
		? data.username || data.url || strings.common.emDash
		: data.type === 'note'
			? data.content.slice(0, 56) || strings.common.emDash
			: strings.common.emDash
	const hasClip = !!meta?.hasAttachment || !!entry.file

	return (
		<TouchableOpacity
			style={styles.row}
			onPress={() => router.push(`/vault/${encodeURIComponent(key)}`)}
			activeOpacity={0.65}
		>
			<View style={[styles.iconBadge, { backgroundColor: `${tint}22` }]}>
				<Ionicons name={iconName} size={20} color={tint} />
			</View>
			<View style={styles.info}>
				<Text style={styles.label} numberOfLines={1}>
					{key}
				</Text>
				<Text style={styles.subtitle} numberOfLines={1}>
					{subtitle}
				</Text>
			</View>
			{hasClip && (
				<Ionicons name="attach-outline" size={18} color={colors.textTertiary} style={styles.clip} />
			)}
			<Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
		</TouchableOpacity>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		row: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.md,
			backgroundColor: colors.surface,
			borderRadius: radius.lg,
			borderWidth: 1,
			borderColor: colors.border,
			paddingVertical: spacing.md,
			paddingHorizontal: spacing.md,
		},
		iconBadge: {
			width: 40,
			height: 40,
			borderRadius: radius.md,
			alignItems: 'center',
			justifyContent: 'center',
		},
		info: {
			flex: 1,
			gap: 2,
		},
		label: {
			...typography.headline,
			color: colors.text,
		},
		subtitle: {
			...typography.footnote,
			color: colors.textSecondary,
		},
		clip: {
			marginRight: -spacing.xs,
		},
	})
