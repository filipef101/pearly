import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useRef } from 'react'
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, spacing, typography, useTheme } from '@/lib/theme'
import { useAppDispatch, useAppSelector } from '@/store'
import { clearError } from '@/store/vaultSlice'

const DURATION = 4000
const SLIDE_MS = 250

export function Toast() {
	const { top } = useSafeAreaInsets()
	const { colors } = useTheme()
	const error = useAppSelector((s) => s.vault.error)
	const dispatch = useAppDispatch()
	const translateY = useRef(new Animated.Value(-120)).current
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

	const dismiss = useCallback(() => {
		Animated.timing(translateY, {
			toValue: -120,
			duration: SLIDE_MS,
			useNativeDriver: true,
		}).start(() => dispatch(clearError()))
	}, [translateY, dispatch])

	useEffect(() => {
		if (error) {
			Animated.spring(translateY, {
				toValue: 0,
				useNativeDriver: true,
				damping: 20,
				stiffness: 200,
			}).start()

			timer.current = setTimeout(dismiss, DURATION)
		}

		return () => {
			if (timer.current) clearTimeout(timer.current)
		}
	}, [error, translateY, dismiss])

	if (!error) return null

	return (
		<Animated.View
			style={[
				styles.container,
				{
					marginTop: top + spacing.sm,
					borderColor: `${colors.error}40`,
					backgroundColor: `${colors.error}40`,
					transform: [{ translateY }],
				},
			]}
		>
			<Ionicons name="alert-circle" size={20} color={colors.error} />
			<Text style={[styles.text, { color: colors.text }]} numberOfLines={3}>
				{error}
			</Text>
			<TouchableOpacity onPress={dismiss} hitSlop={12}>
				<Ionicons name="close" size={18} color={colors.error} />
			</TouchableOpacity>
		</Animated.View>
	)
}

const styles = StyleSheet.create({
	container: {
		position: 'absolute',
		left: spacing.md,
		right: spacing.md,
		zIndex: 9999,
		flexDirection: 'row',
		alignItems: 'center',
		gap: spacing.sm,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.md,
		borderRadius: radius.lg,
		borderWidth: 1,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 8,
		elevation: 6,
	},
	text: {
		...typography.subhead,
		flex: 1,
		lineHeight: 20,
	},
})
