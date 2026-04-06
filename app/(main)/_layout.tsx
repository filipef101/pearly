import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { Drawer } from 'expo-router/drawer'
import { useColorScheme } from 'react-native'
import { DrawerContent } from '@/components/DrawerContent'
import { useTheme } from '@/lib/theme'

export default function MainLayout() {
	const colorScheme = useColorScheme()
	const { colors } = useTheme()

	return (
		<ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
			<Drawer
				drawerContent={(props) => <DrawerContent {...props} />}
				screenOptions={{
					headerShown: false,
					drawerStyle: { backgroundColor: colors.surface },
					drawerType: 'front',
				}}
			>
				<Drawer.Screen name="(tabs)" />
			</Drawer>
		</ThemeProvider>
	)
}
