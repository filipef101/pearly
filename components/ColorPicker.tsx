import { useMemo } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { radius, spacing, type ThemeColors, useTheme } from '@/lib/theme'

export const PRESET_COLORS = [
	'#4A90D9',
	'#50C878',
	'#E94B7A',
	'#9B59B6',
	'#F39C12',
	'#1ABC9C',
	'#E74C3C',
	'#34495E',
	'#95A5A6',
	'#D4A853',
] as const

type Props = {
	value?: string
	onChange: (hex: string) => void
}

export function ColorPicker({ value, onChange }: Props) {
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])

	return (
		<View style={styles.row}>
			{PRESET_COLORS.map((hex) => {
				const selected = value === hex
				return (
					<TouchableOpacity
						key={hex}
						style={[
							styles.swatch,
							{ backgroundColor: hex, borderColor: colors.border },
							selected && styles.swatchSelected,
						]}
						onPress={() => onChange(hex)}
						activeOpacity={0.8}
					/>
				)
			})}
		</View>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		row: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sm,
			padding: 2,
		},
		swatch: {
			width: 36,
			height: 36,
			borderRadius: radius.full,
			borderWidth: 2,
		},
		swatchSelected: {
			borderColor: colors.text,
			borderWidth: 3,
		},
	})
