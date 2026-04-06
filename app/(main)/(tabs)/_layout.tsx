import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { NativeTabs } from 'expo-router/unstable-native-tabs'
import { useColorScheme } from 'react-native'
import { useTheme } from '@/lib/theme'

export default function TabLayout() {
	const colorScheme = useColorScheme()
	const { colors, isDark } = useTheme()

	return (
		<ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
			<NativeTabs
				minimizeBehavior="onScrollDown"
				disableTransparentOnScrollEdge
				backgroundColor={colors.surface}
				tintColor={colors.primary}
				blurEffect={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
				iconColor={{
					default: colors.textTertiary,
					selected: colors.primary,
				}}
				labelStyle={{
					default: { color: colors.textTertiary, fontSize: 11 },
					selected: { color: colors.primary, fontSize: 11, fontWeight: '600' },
				}}
			>
				<NativeTabs.Trigger name="vault" disableTransparentOnScrollEdge>
					<NativeTabs.Trigger.Icon sf={{ default: 'lock', selected: 'lock.fill' }} md="lock" />
					<NativeTabs.Trigger.Label>Vault</NativeTabs.Trigger.Label>
				</NativeTabs.Trigger>
				<NativeTabs.Trigger name="canvas">
					<NativeTabs.Trigger.Icon
						sf={{ default: 'pencil.tip', selected: 'pencil.tip' }}
						md="brush"
					/>
					<NativeTabs.Trigger.Label>Canvas</NativeTabs.Trigger.Label>
				</NativeTabs.Trigger>
				<NativeTabs.Trigger name="share">
					<NativeTabs.Trigger.Icon
						sf={{ default: 'person.2', selected: 'person.2.fill' }}
						md="group"
					/>
					<NativeTabs.Trigger.Label>Share</NativeTabs.Trigger.Label>
				</NativeTabs.Trigger>
				<NativeTabs.Trigger name="settings">
					<NativeTabs.Trigger.Icon sf={{ default: 'gear', selected: 'gear' }} md="settings" />
					<NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
				</NativeTabs.Trigger>
			</NativeTabs>
		</ThemeProvider>
	)
}
