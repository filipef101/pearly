import { Ionicons } from '@expo/vector-icons'
import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'

export function EmptyState() {
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])

	return (
		<View style={styles.container}>
			<View style={styles.iconCircle}>
				<Ionicons name="lock-open-outline" size={40} color={colors.textTertiary} />
			</View>
			<Text style={styles.title}>{strings.empty.title}</Text>
			<Text style={styles.subtitle}>{strings.empty.subtitle}</Text>
		</View>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			paddingHorizontal: spacing.xl,
			paddingBottom: spacing.xxl,
		},
		iconCircle: {
			width: 80,
			height: 80,
			borderRadius: radius.full,
			backgroundColor: colors.surface,
			alignItems: 'center',
			justifyContent: 'center',
			marginBottom: spacing.lg,
		},
		title: {
			...typography.title,
			color: colors.textSecondary,
			marginBottom: spacing.sm,
		},
		subtitle: {
			...typography.callout,
			color: colors.textTertiary,
			textAlign: 'center',
			lineHeight: 22,
		},
	})
