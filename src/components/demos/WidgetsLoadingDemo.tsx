import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion"
import { RenderTarget } from "./framer-shim"

interface Props {
    replay: boolean
    layout: "all" | "left"
    stagger: number
    previewAt: number
    style?: React.CSSProperties
}

const IMG = "/images/demos/gcG3wmYw8KxIR1zXwV9WnAIgkQ.png"
const W = 2880, H = 1612, R = 30
// widget boxes in reading order: top-left → right → down
const BOXES: [number, number, number, number][] = [
    [0, 0, 928, 824], [976, 0, 1904, 824], [1952, 0, 2880, 280],
    [1952, 312, 2880, 1216],
    [0, 872, 928, 1216], [976, 872, 1904, 1216],
    [0, 1264, 928, 1612], [976, 1264, 1904, 1612], [1952, 1264, 2880, 1612],
]
const START = 0.15, SKEL = 0.45, HOLD = 0.5, REVEAL = 0.55

function clamp01(x: number) { return Math.max(0, Math.min(1, x)) }
function easeOut(x: number) { return 1 - Math.pow(1 - clamp01(x), 3) }

// placeholder bars for a box (relative layout, so it fits every widget)
function bars(b: [number, number, number, number]) {
    const [x0, y0, x1, y1] = b, w = x1 - x0, h = y1 - y0
    const out: { x: number; y: number; w: number; h: number }[] = []
    out.push({ x: x0 + 48, y: y0 + 48, w: w * 0.36, h: 30 })
    const rows = Math.max(1, Math.floor((h - 150) / 96))
    for (let i = 0; i < rows; i++) {
        const y = y0 + 130 + i * 96
        out.push({ x: x0 + 48, y, w: w * (i % 2 ? 0.42 : 0.55), h: 24 })
        out.push({ x: x1 - 48 - w * 0.2, y, w: w * 0.2, h: 24 })
    }
    return out
}

/**
 * Pipe widgets, loaded one by one: a skeleton with shimmer appears, then the real widget fades in, top-left to bottom-right.
 */
export default function WidgetsLoadingDemo(p: Partial<Props>) {
    const { replay, layout, stagger, previewAt, style } = { replay: false, layout: "all", stagger: 0.14, previewAt: -1, ...p } as Props
    const left = layout === "left"
    const list = BOXES.map((b, i) => ({ b, i })).filter((x) => !left || x.b[0] === 0)
    const VW = left ? 928 : W
    const ref = useRef<HTMLDivElement>(null)
    const inView = useInView(ref, { once: !replay, amount: 0.35 })
    const reduce = useReducedMotion()
    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const TOTAL = START + stagger * (left ? 1.8 : 1) * (list.length - 1) + SKEL + HOLD + REVEAL + 0.1
    const tv = useMotionValue(isCanvas ? TOTAL : 0)
    const [t, setT] = useState(isCanvas ? TOTAL : 0)
    const [run, setRun] = useState(0)
    const restart = () => { if (previewAt < 0 && !isCanvas) setRun((r) => r + 1) }
    useEffect(() => tv.on("change", setT), [])
    useEffect(() => {
        if (previewAt >= 0) { tv.set(Math.min(previewAt, TOTAL)); return }
        if (isCanvas || reduce) { tv.set(TOTAL); return }
        if (!inView && run === 0) { if (replay) tv.set(0); return }
        tv.set(0)
        const a = animate(tv, TOTAL, { duration: TOTAL, ease: "linear" })
        return () => a.stop()
    }, [inView, isCanvas, reduce, replay, previewAt, run, TOTAL])

    // one shimmer band sweeping diagonally across the whole grid
    const sweep = ((t * 0.9) % 1.4) / 1.4
    const sx = -900 + sweep * (W + 1800)

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} role="button"
            aria-label="Replay animation. Pipe design system widgets loading one by one: assets overview, account movements, personal contact, account transfer, current and savings accounts, execution-only account, new payment, tips and tricks"
            style={{ ...style, position: "relative", overflow: "visible", cursor: "pointer", outline: "none" }}>
            <svg viewBox={"0 0 " + VW + " " + H} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block", overflow: "visible" }}>
                <defs>
                    <linearGradient id="wl-shimmer" gradientUnits="userSpaceOnUse" x1={sx} y1={0} x2={sx + 900} y2={500}>
                        <stop offset="0" stopColor="#E9EDF0" />
                        <stop offset="0.5" stopColor="#F6F8F9" />
                        <stop offset="1" stopColor="#E9EDF0" />
                    </linearGradient>
                    {BOXES.map((b, i) => (
                        <clipPath key={i} id={"wl-c" + i}><rect x={b[0]} y={b[1]} width={b[2] - b[0]} height={b[3] - b[1]} rx={R} /></clipPath>
                    ))}
                </defs>
                {list.map(({ b, i }, k) => {
                    const d = START + k * (left ? stagger * 1.8 : stagger)
                    const appear = easeOut((t - d) / SKEL)
                    const reveal = easeOut((t - d - SKEL - HOLD) / REVEAL)
                    if (appear <= 0.001) return null
                    const lift = 18 * (1 - appear)
                    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2
                    const sc = 0.985 + 0.015 * appear
                    return (
                        <g key={i} opacity={appear} transform={"translate(0 " + lift.toFixed(2) + ") translate(" + cx + " " + cy + ") scale(" + sc.toFixed(4) + ") translate(" + -cx + " " + -cy + ")"}>
                            {reveal < 0.999 && (
                                <g>
                                    <rect x={b[0]} y={b[1]} width={b[2] - b[0]} height={b[3] - b[1]} rx={R} fill="#FFFFFF" />
                                    {bars(b).map((r, k) => <rect key={k} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} fill="url(#wl-shimmer)" />)}
                                </g>
                            )}
                            <g clipPath={"url(#wl-c" + i + ")"} opacity={reveal}>
                                <image href={IMG} x={0} y={0} width={W} height={H} />
                            </g>
                        </g>
                    )
                })}
            </svg>
        </div>
    )
}
