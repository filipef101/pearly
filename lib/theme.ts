import { useMemo } from 'react'
import { StyleSheet, useColorScheme } from 'react-native'

const darkColors = {
	background: '#0F1219',
	surface: '#171C28',
	surfacePressed: '#1E2433',
	primary: '#D4A853',
	primarySoft: 'rgba(212, 168, 83, 0.12)',
	onPrimary: '#0F1219',
	text: '#F0F2F5',
	textSecondary: '#8B919E',
	textTertiary: '#4B5161',
	border: '#252B3B',
	success: '#34D399',
	successSoft: 'rgba(52, 211, 153, 0.12)',
	error: '#F87171',
	errorSoft: 'rgba(248, 113, 113, 0.12)',
} as const

const lightColors = {
	background: '#F2F2F7',
	surface: '#FFFFFF',
	surfacePressed: '#E5E5EA',
	primary: '#B08A28',
	primarySoft: 'rgba(176, 138, 40, 0.10)',
	onPrimary: '#FFFFFF',
	text: '#1C1C1E',
	textSecondary: '#8E8E93',
	textTertiary: '#C7C7CC',
	border: '#D1D1D6',
	success: '#30D158',
	successSoft: 'rgba(48, 209, 88, 0.10)',
	error: '#FF3B30',
	errorSoft: 'rgba(255, 59, 48, 0.10)',
} as const

export type ThemeColors = {
	[K in keyof typeof darkColors]: string
}

export function useTheme() {
	const scheme = useColorScheme()
	const isDark = scheme === 'dark'
	const colors = isDark ? darkColors : lightColors
	return { colors, isDark, spacing, radius, typography }
}

export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
	factory: (colors: ThemeColors) => T,
) {
	const { colors } = useTheme()
	return useMemo(() => StyleSheet.create(factory(colors)), [colors, factory])
}

export const spacing = {
	xs: 4,
	sm: 8,
	md: 16,
	lg: 24,
	xl: 32,
	xxl: 48,
} as const

export const radius = {
	sm: 8,
	md: 12,
	lg: 16,
	xl: 24,
	full: 9999,
} as const

export const typography = {
	largeTitle: { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
	title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
	headline: { fontSize: 17, fontWeight: '600' },
	body: { fontSize: 16, fontWeight: '400' },
	callout: { fontSize: 15, fontWeight: '400' },
	subhead: { fontSize: 14, fontWeight: '400' },
	footnote: { fontSize: 13, fontWeight: '400' },
	caption: { fontSize: 11, fontWeight: '500', letterSpacing: 0.5 },
} as const
