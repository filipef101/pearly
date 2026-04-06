import 'react-native-gesture-handler'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Provider } from 'react-redux'
import { Toast } from '@/components/Toast'
import { useTheme } from '@/lib/theme'
import { store } from '@/store'

export default function RootLayout() {
	const { colors, isDark } = useTheme()

	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<Provider store={store}>
				<StatusBar style={isDark ? 'light' : 'dark'} animated />
				<Stack
					screenOptions={{
						headerShown: false,
						contentStyle: { backgroundColor: colors.background },
						animation: 'fade',
					}}
				>
					<Stack.Screen name="index" />
					<Stack.Screen name="(main)" />
				</Stack>
				<Toast />
			</Provider>
		</GestureHandlerRootView>
	)
}
