import { Ionicons } from '@expo/vector-icons'
import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia'
import { useNavigation } from 'expo-router'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { runOnJS, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import strings from '@/lib/strings'
import { radius, spacing, type ThemeColors, useTheme } from '@/lib/theme'
import type { CanvasStroke } from '@/lib/types'
import { useAppSelector } from '@/store'
import * as vaultService from '@/store/vaultService'

const BRUSH_SIZES = [2, 5, 10] as const
const ADAPTIVE_TOKEN = 'foreground'

function strokeToSkiaPath(stroke: CanvasStroke) {
	const path = Skia.Path.Make()
	const { points } = stroke
	if (points.length === 0) return path
	path.moveTo(points[0][0], points[0][1])
	for (let i = 1; i < points.length; i++) {
		path.lineTo(points[i][0], points[i][1])
	}
	return path
}

function generateId() {
	return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

export default function CanvasScreen() {
	const navigation = useNavigation()
	const { bottom } = useSafeAreaInsets()
	const { colors, isDark } = useTheme()
	const styles = useMemo(() => createStyles(colors), [colors])

	const entries = useAppSelector((s) => s.vault.entries)
	const displayName = useAppSelector((s) => s.vault.displayName)

	const strokes = useMemo(
		() =>
			entries
				.filter((e) => e.data.type === 'canvas')
				.map((e) => (e.data as { type: 'canvas'; stroke: CanvasStroke }).stroke)
				.sort((a, b) => a.timestamp - b.timestamp),
		[entries],
	)

	const strokeKeys = useMemo(
		() =>
			entries
				.filter((e) => e.data.type === 'canvas')
				.sort(
					(a, b) =>
						(a.data as { type: 'canvas'; stroke: CanvasStroke }).stroke.timestamp -
						(b.data as { type: 'canvas'; stroke: CanvasStroke }).stroke.timestamp,
				)
				.map((e) => e.key),
		[entries],
	)

	const palette = ['#FF3B30', '#34C759', '#007AFF', ADAPTIVE_TOKEN]

	const resolveColor = useCallback(
		(c: string) => (c === ADAPTIVE_TOKEN ? (isDark ? '#FFFFFF' : '#000000') : c),
		[isDark],
	)

	const [activeColor, setActiveColor] = useState(ADAPTIVE_TOKEN)
	const [brushIdx, setBrushIdx] = useState(1)
	const brushWidth = BRUSH_SIZES[brushIdx]

	const [currentPoints, setCurrentPoints] = useState<[number, number][]>([])
	const [pendingStrokes, setPendingStrokes] = useState<CanvasStroke[]>([])

	const error = useAppSelector((s) => s.vault.error)
	const prevStrokeCount = useRef(strokes.length)
	useEffect(() => {
		if (strokes.length !== prevStrokeCount.current && pendingStrokes.length > 0) {
			setPendingStrokes([])
		}
		prevStrokeCount.current = strokes.length
	}, [strokes.length, pendingStrokes.length])

	useEffect(() => {
		if (error && pendingStrokes.length > 0) {
			setPendingStrokes([])
		}
	}, [error, pendingStrokes.length])

	const offsetX = useSharedValue(0)
	const offsetY = useSharedValue(0)
	const scaleVal = useSharedValue(1)
	const savedOffsetX = useSharedValue(0)
	const savedOffsetY = useSharedValue(0)
	const savedScaleVal = useSharedValue(1)

	const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 })
	const [viewScale, setViewScale] = useState(1)

	const colorRef = useRef(activeColor)
	colorRef.current = activeColor
	const widthRef = useRef(brushWidth)
	widthRef.current = brushWidth
	const nameRef = useRef(displayName)
	nameRef.current = displayName

	const startDraw = useCallback(
		(x: number, y: number) => {
			const ox = offsetX.value
			const oy = offsetY.value
			const s = scaleVal.value
			const wx = (x - ox) / s
			const wy = (y - oy) / s
			setCurrentPoints([[wx, wy]])
		},
		[offsetY.value, scaleVal.value, offsetX.value],
	)

	const continueDraw = useCallback(
		(x: number, y: number) => {
			const ox = offsetX.value
			const oy = offsetY.value
			const s = scaleVal.value
			const wx = (x - ox) / s
			const wy = (y - oy) / s
			setCurrentPoints((prev) => [...prev, [wx, wy]])
		},
		[offsetY.value, offsetX.value, scaleVal.value],
	)

	const endDraw = useCallback(() => {
		setCurrentPoints((pts) => {
			if (pts.length < 2) return []
			const stroke: CanvasStroke = {
				points: pts,
				color: colorRef.current,
				width: widthRef.current,
				author: nameRef.current || undefined,
				timestamp: Date.now(),
			}
			setPendingStrokes((prev) => [...prev, stroke])
			vaultService.upsertEntry(`__s_${generateId()}`, { type: 'canvas', stroke })
			return []
		})
	}, [])

	const syncView = useCallback(() => {
		setViewOffset({ x: offsetX.value, y: offsetY.value })
		setViewScale(scaleVal.value)
	}, [scaleVal.value, offsetY.value, offsetX.value])

	const drawGesture = Gesture.Pan()
		.maxPointers(1)
		.minDistance(0)
		.onStart((e) => {
			runOnJS(startDraw)(e.x, e.y)
		})
		.onChange((e) => {
			runOnJS(continueDraw)(e.x, e.y)
		})
		.onEnd(() => {
			runOnJS(endDraw)()
		})

	const navPan = Gesture.Pan()
		.minPointers(2)
		.onStart(() => {
			savedOffsetX.value = offsetX.value
			savedOffsetY.value = offsetY.value
		})
		.onChange((e) => {
			offsetX.value = savedOffsetX.value + e.translationX
			offsetY.value = savedOffsetY.value + e.translationY
			runOnJS(syncView)()
		})

	const pinch = Gesture.Pinch()
		.onStart(() => {
			savedScaleVal.value = scaleVal.value
		})
		.onChange((e) => {
			scaleVal.value = Math.max(0.1, Math.min(10, savedScaleVal.value * e.scale))
			runOnJS(syncView)()
		})

	const gesture = Gesture.Simultaneous(drawGesture, Gesture.Simultaneous(navPan, pinch))

	const handleUndo = useCallback(() => {
		if (strokeKeys.length === 0) return
		vaultService.removeEntry(strokeKeys[strokeKeys.length - 1])
	}, [strokeKeys])

	const handleClear = useCallback(() => {
		for (const key of strokeKeys) {
			vaultService.removeEntry(key)
		}
	}, [strokeKeys])

	const handleResetView = useCallback(() => {
		offsetX.value = 0
		offsetY.value = 0
		scaleVal.value = 1
		setViewOffset({ x: 0, y: 0 })
		setViewScale(1)
	}, [offsetY, scaleVal, offsetX])

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<View style={{ flexDirection: 'row', gap: spacing.sm, marginRight: spacing.xs }}>
					<TouchableOpacity onPress={handleUndo} hitSlop={8} style={{ padding: spacing.xs }}>
						<Ionicons name="arrow-undo" size={22} color={colors.primary} />
					</TouchableOpacity>
					<TouchableOpacity onPress={handleResetView} hitSlop={8} style={{ padding: spacing.xs }}>
						<Ionicons name="locate-outline" size={22} color={colors.primary} />
					</TouchableOpacity>
					<TouchableOpacity onPress={handleClear} hitSlop={8} style={{ padding: spacing.xs }}>
						<Ionicons name="trash-outline" size={22} color={colors.error} />
					</TouchableOpacity>
				</View>
			),
		})
	}, [navigation, handleUndo, handleClear, handleResetView, colors])

	const matrix = useMemo(() => {
		const m = Skia.Matrix()
		m.translate(viewOffset.x, viewOffset.y)
		m.scale(viewScale, viewScale)
		return m
	}, [viewOffset, viewScale])

	const currentPath = useMemo(() => {
		if (currentPoints.length < 2) return null
		return strokeToSkiaPath({
			points: currentPoints,
			color: activeColor,
			width: brushWidth,
			timestamp: 0,
		})
	}, [currentPoints, activeColor, brushWidth])

	return (
		<View style={styles.container}>
			<GestureDetector gesture={gesture}>
				<Canvas style={styles.canvas}>
					<Group matrix={matrix}>
						{strokes.map((s, i) => (
							<Path
								key={strokeKeys[i] ?? i}
								path={strokeToSkiaPath(s)}
								color={resolveColor(s.color)}
								style="stroke"
								strokeWidth={s.width}
								strokeCap="round"
								strokeJoin="round"
							/>
						))}
						{pendingStrokes.map((s) => (
							<Path
								key={`pending_${s.timestamp}`}
								path={strokeToSkiaPath(s)}
								color={resolveColor(s.color)}
								style="stroke"
								strokeWidth={s.width}
								strokeCap="round"
								strokeJoin="round"
								opacity={0.6}
							/>
						))}
						{currentPath && (
							<Path
								path={currentPath}
								color={resolveColor(activeColor)}
								style="stroke"
								strokeWidth={brushWidth}
								strokeCap="round"
								strokeJoin="round"
							/>
						)}
					</Group>
				</Canvas>
			</GestureDetector>

			<View style={[styles.toolbar, { paddingBottom: spacing.md + bottom }]}>
				<View style={styles.paletteRow}>
					{palette.map((c) => (
						<TouchableOpacity
							key={c}
							onPress={() => setActiveColor(c)}
							style={[
								styles.colorSwatch,
								{ backgroundColor: resolveColor(c) },
								activeColor === c && styles.colorSwatchActive,
							]}
						/>
					))}
				</View>

				<View style={styles.brushRow}>
					{BRUSH_SIZES.map((size, i) => (
						<TouchableOpacity
							key={size}
							onPress={() => setBrushIdx(i)}
							style={[styles.brushOption, brushIdx === i && styles.brushOptionActive]}
						>
							<View
								style={{
									width: size + 4,
									height: size + 4,
									borderRadius: (size + 4) / 2,
									backgroundColor: brushIdx === i ? colors.primary : colors.textSecondary,
								}}
							/>
						</TouchableOpacity>
					))}
				</View>

				<Text style={styles.hint}>{strings.canvas.hint}</Text>
			</View>
		</View>
	)
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.background,
		},
		canvas: {
			flex: 1,
		},
		toolbar: {
			paddingHorizontal: spacing.lg,
			paddingVertical: spacing.md,
			borderTopWidth: 1,
			borderTopColor: colors.border,
			backgroundColor: colors.surface,
			gap: spacing.md,
		},
		paletteRow: {
			flexDirection: 'row',
			justifyContent: 'center',
			gap: spacing.md,
		},
		colorSwatch: {
			width: 32,
			height: 32,
			borderRadius: radius.full,
			borderWidth: 2,
			borderColor: 'transparent',
		},
		colorSwatchActive: {
			borderColor: colors.primary,
			shadowColor: colors.primary,
			shadowOffset: { width: 0, height: 0 },
			shadowOpacity: 0.5,
			shadowRadius: 6,
			elevation: 4,
		},
		brushRow: {
			flexDirection: 'row',
			justifyContent: 'center',
			gap: spacing.md,
		},
		brushOption: {
			width: 36,
			height: 36,
			borderRadius: radius.full,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: colors.surfacePressed,
		},
		brushOptionActive: {
			backgroundColor: colors.primarySoft,
		},
		hint: {
			fontSize: 11,
			color: colors.textTertiary,
			textAlign: 'center',
		},
	})
