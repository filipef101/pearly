import { useEffect, useState } from 'react'
import { useAppSelector } from '@/store'

const DELAY = 400

export function useDebouncedLoading(key: string): boolean {
	const isLoading = useAppSelector((s) => s.vault.loading.includes(key))
	const [visible, setVisible] = useState(false)

	useEffect(() => {
		if (isLoading) {
			const id = setTimeout(() => setVisible(true), DELAY)
			return () => clearTimeout(id)
		}
		setVisible(false)
	}, [isLoading])

	return visible
}
