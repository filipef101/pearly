import { DrawerToggleButton } from '@react-navigation/drawer'
import { Stack } from 'expo-router'
import { useTheme } from '@/lib/theme'

export default function SettingsStackLayout() {
	const { colors } = useTheme()

	return (
		<Stack
			screenOptions={{
				headerShown: true,
				headerStyle: { backgroundColor: colors.surface },
				headerTintColor: colors.text,
				headerTitleStyle: { color: colors.text },
				headerShadowVisible: false,
				contentStyle: { backgroundColor: colors.background },
				headerLeft: (props) => <DrawerToggleButton tintColor={props.tintColor ?? colors.text} />,
			}}
		>
			<Stack.Screen name="index" options={{ title: 'Settings' }} />
		</Stack>
	)
}
