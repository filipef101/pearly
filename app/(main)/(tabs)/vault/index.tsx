import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from 'expo-router'
import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { EmptyState } from '@/components/EmptyState'
import { EntryCard } from '@/components/EntryCard'
import { EntryForm } from '@/components/EntryForm'
import strings from '@/lib/strings'
import { spacing, type ThemeColors, typography, useTheme } from '@/lib/theme'
import type { EntryData } from '@/lib/types'
import { useAppSelector } from '@/store'
import type { UpsertFileOption } from '@/store/vaultService'
import * as vaultService from '@/store/vaultService'

export default function VaultListScreen() {
	const navigation = useNavigation()
	const { colors } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])
	const entries = useAppSelector((s) => s.vault.entries)
	const vaults = useAppSelector((s) => s.vault.vaults)
	const activeVaultId = useAppSelector((s) => s.vault.activeVaultId)
	const [showAdd, setShowAdd] = useState(false)

	const activeVault = vaults.find((v) => v.id === activeVaultId)
	const userEntries = entries.filter((e) => e.data.type !== 'canvas')
	const passwords = userEntries.filter((e) => e.data.type === 'password')
	const notes = userEntries.filter((e) => e.data.type === 'note')

	useLayoutEffect(() => {
		navigation.setOptions({
			headerTitle: activeVault?.name ?? strings.vault.title,
			headerRight: () => (
				<TouchableOpacity onPress={() => setShowAdd(true)} hitSlop={12}>
					<Ionicons name="add" size={28} color={colors.primary} />
				</TouchableOpacity>
			),
		})
	}, [navigation, activeVault?.name, colors.primary])

	const onSubmitAdd = useCallback((key: string, data: EntryData, file: UpsertFileOption) => {
		vaultService.upsertEntry(key, data, file)
	}, [])

	return (
		<View style={styles.container}>
			<FlatList
				data={userEntries}
				keyExtractor={(item) => item.key}
				keyboardDismissMode="on-drag"
				keyboardShouldPersistTaps="handled"
				ListHeaderComponent={
					<View style={styles.listHeader}>
						<Text style={styles.count}>
							{userEntries.length}{' '}
							{userEntries.length === 1 ? strings.vault.entry : strings.vault.entries}
							{passwords.length > 0 && ` · ${passwords.length} ${strings.vault.passwords}`}
							{notes.length > 0 && ` · ${notes.length} ${strings.vault.notes}`}
						</Text>
					</View>
				}
				renderItem={({ item }) => <EntryCard entry={item} />}
				contentContainerStyle={[styles.list, userEntries.length === 0 && styles.listEmpty]}
				ListEmptyComponent={EmptyState}
				ItemSeparatorComponent={() => <View style={styles.separator} />}
				showsVerticalScrollIndicator={false}
			/>

			<EntryForm
				visible={showAdd}
				mode="add"
				onClose={() => setShowAdd(false)}
				onSubmit={onSubmitAdd}
			/>
		</View>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.background,
		},
		listHeader: {
			paddingBottom: spacing.md,
		},
		count: {
			...typography.footnote,
			color: colors.textSecondary,
		},
		list: {
			padding: spacing.lg,
		},
		listEmpty: {
			flex: 1,
		},
		separator: {
			height: spacing.md,
		},
	})
