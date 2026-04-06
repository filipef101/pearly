import { Ionicons } from '@expo/vector-icons'
import { useMemo } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { radius, spacing, type ThemeColors, useTheme } from '@/lib/theme'

export const DEFAULT_ENTRY_ICONS = [
	'key-outline',
	'globe-outline',
	'card-outline',
	'home-outline',
	'briefcase-outline',
	'school-outline',
	'heart-outline',
	'cart-outline',
	'cloud-outline',
	'wifi-outline',
	'mail-outline',
	'call-outline',
	'camera-outline',
	'image-outline',
	'musical-notes-outline',
	'game-controller-outline',
	'airplane-outline',
	'car-outline',
	'fitness-outline',
	'document-text-outline',
] as const

type Props = {
	value?: string
	onChange: (name: string) => void
}

export function IconPicker({ value, onChange }: Props) {
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])

	return (
		<View style={styles.grid}>
			{DEFAULT_ENTRY_ICONS.map((name) => {
				const selected = value === name
				return (
					<TouchableOpacity
						key={name}
						style={[styles.cell, selected && styles.cellSelected]}
						onPress={() => onChange(name)}
						activeOpacity={0.7}
					>
						<Ionicons
							name={name as keyof typeof Ionicons.glyphMap}
							size={22}
							color={selected ? colors.primary : colors.textSecondary}
						/>
					</TouchableOpacity>
				)
			})}
		</View>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		grid: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sm,
			padding: 1,
		},
		cell: {
			width: 48,
			height: 48,
			borderRadius: radius.md,
			borderWidth: 1,
			borderColor: colors.border,
			backgroundColor: colors.surface,
			alignItems: 'center',
			justifyContent: 'center',
		},
		cellSelected: {
			borderColor: colors.primary,
			backgroundColor: colors.primarySoft,
		},
	})
