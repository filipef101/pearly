import { Redirect } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { SetupScreen } from '@/components/SetupScreen'
import { useTheme } from '@/lib/theme'
import { useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'

export default function Index() {
	const { colors } = useTheme()
	const { status, vaults } = useAppSelector((state) => state.vault)

	useEffect(() => {
		vaultService.startBackend()
	}, [])

	if (status === 'ready' && vaults.length > 0) {
		return <Redirect href="/vault" />
	}

	return (
		<View style={[styles.container, { backgroundColor: colors.background }]}>
			<SetupScreen />
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
})
