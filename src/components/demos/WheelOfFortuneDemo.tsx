import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion"
import { RenderTarget } from "./framer-shim"

interface Props {
    replay: boolean
    previewAt: number
    style?: React.CSSProperties
}

const SCREEN_WHEEL = "/images/demos/laA9PUXaCzOXgx1yVihyoCmzFU.png"
const SCREEN_WON = "/images/demos/yoZI52C7xZ9FOTwlD34vbPsCXM.png"
const W = 750, H = 1624
const CX = 374, CY = 828, R = 318
const TOTAL = 9.0
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif'

// Segments clockwise from the pointer (12 o'clock), 45° each, as in the app
const SEG = [
    { fill: "#303030", rim: "#EBEBEB", shade: "#1D1D1D", icon: "" },
    { fill: "#EB6A20", rim: "#EB6A20", shade: "#C65A1B", icon: "star" },
    { fill: "#303030", rim: "#EBEBEB", shade: "#292929", icon: "" },
    { fill: "#97C02C", rim: "#97C02C", shade: "#80A226", icon: "clover" },
    { fill: "#303030", rim: "#EBEBEB", shade: "#292929", icon: "" },
    { fill: "#EB6A20", rim: "#EB6A20", shade: "#C3581B", icon: "star" },
    { fill: "#303030", rim: "#EBEBEB", shade: "#282828", icon: "" },
    { fill: "#EB6A20", rim: "#EB6A20", shade: "#C1581B", icon: "star" },
]

function clamp01(x: number) { return Math.max(0, Math.min(1, x)) }
function ease(x: number) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
const pol = (r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)] }
function sector(r0: number, r1: number, a0: number, a1: number) {
    const [x0, y0] = pol(r1, a0), [x1, y1] = pol(r1, a1), [x2, y2] = pol(r0, a1), [x3, y3] = pol(r0, a0)
    return "M" + x0 + " " + y0 + " A" + r1 + " " + r1 + " 0 0 1 " + x1 + " " + y1 + " L" + x2 + " " + y2 + (r0 > 0 ? " A" + r0 + " " + r0 + " 0 0 0 " + x3 + " " + y3 : "") + " Z"
}
function star(cx: number, cy: number, ro: number, ri: number, rot: number) {
    const pts: string[] = []
    for (let i = 0; i < 10; i++) {
        const r = i % 2 ? ri : ro, a = ((rot + i * 36 - 90) * Math.PI) / 180
        pts.push((cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1))
    }
    return "M" + pts.join(" L") + " Z"
}

// Wheel angle: rest, spin up, full speed, starts slowing at 2.0s on its own, long suspenseful slow-down into green
const STOP_AT = 2.0, END = 5.6
const THETA_STOP = 720
const THETA_END = 4 * 360 + 190 // pointer ends at 170°, just inside the green segment
function theta(t: number) {
    if (t < 0.5) return 0
    if (t < 1.1) return (600 * Math.pow(t - 0.5, 2)) / (2 * 0.6)
    if (t < STOP_AT) return 180 + 600 * (t - 1.1)
    const D = END - STOP_AT, d = THETA_END - THETA_STOP, n = (600 * D) / d
    const p = clamp01((t - STOP_AT) / D)
    return THETA_STOP + d * (1 - Math.pow(1 - p, n))
}

/**
 * migrolino "Täglich drehen": the wheel of fortune spins by itself, slows down, lands on green and win a sandwich.
 */
export default function WheelOfFortuneDemo(p: Partial<Props>) {
    const { replay, previewAt, style } = { replay: false, previewAt: -1, ...p } as Props
    const ref = useRef<HTMLDivElement>(null)
    const inView = useInView(ref, { once: !replay, amount: 0.5 })
    const reduce = useReducedMotion()
    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const tv = useMotionValue(0)
    const [t, setT] = useState(0)
    const [run, setRun] = useState(0)
    const [box, setBox] = useState<{ w: number; h: number } | null>(null)
    useEffect(() => {
        const el = ref.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (r.width && r.height) setBox({ w: r.width, h: r.height }) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    const u = box ? Math.max((W + 52) / box.w, (H + 52) / box.h) : (W + 52) / 300
    const restart = () => { if (previewAt < 0 && !isCanvas) setRun((r) => r + 1) }
    useEffect(() => tv.on("change", setT), [])
    useEffect(() => {
        if (previewAt >= 0) { tv.set(Math.min(previewAt, TOTAL)); return }
        if (isCanvas) { tv.set(0); return }
        if (!inView && run === 0) { if (replay) tv.set(0); return }
        if (reduce) { tv.set(TOTAL); return }
        tv.set(0)
        const a = animate(tv, TOTAL, { duration: TOTAL, ease: "linear" })
        return () => a.stop()
    }, [inView, isCanvas, reduce, replay, previewAt, run])

    const th = theta(t)
    // pointer flicks back each time a segment line passes under it, less at high speed
    const speed = Math.abs(theta(t + 0.01) - th) / 0.01
    const since = ((th % 45) + 45) % 45
    const flick = -16 * Math.exp(-since / 7) * clamp01(1.2 - speed / 700) * clamp01(th / 6)
    const winPulse = t > END && t < 6.5 ? 0.35 * Math.abs(Math.sin((t - END) * Math.PI * 2.2)) : 0
    const dip = clamp01((t - 6.4) / 0.3)
    const toWon = ease(clamp01((t - 6.7) / 0.4))
    const hint = isCanvas || previewAt >= 0 ? 0 : clamp01((t - TOTAL + 0.5) / 0.5)

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} role="button"
            aria-label="Replay animation. migrolino wheel of fortune: it spins, stops on the green clover and the win screen with a sandwich appears"
            style={{ ...style, position: "relative", overflow: "hidden", cursor: "pointer", outline: "none" }}>
            <svg viewBox={"-26 -26 " + (W + 52) + " " + (H + 52)} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block", fontFamily: FONT }}>
                <defs>
                    <clipPath id="wf-screen"><rect x={0} y={0} width={W} height={H} rx={92} /></clipPath>
                    <radialGradient id="wf-hub" cx="0.45" cy="0.4" r="0.6"><stop offset="0" stopColor="#FFEB3B" /><stop offset="1" stopColor="#F7D900" /></radialGradient>
                </defs>
                <g clipPath="url(#wf-screen)">
                    <rect x={0} y={0} width={W} height={H} fill="#000" />
                    {/* Screen 1: wheel */}
                    <g opacity={1 - dip} transform={"translate(" + CX + " " + CY + ") scale(" + (1 + 0.05 * dip) + ") translate(" + -CX + " " + -CY + ")"}>
                        <image href={SCREEN_WHEEL} x={0} y={0} width={W} height={H} />
                        <circle cx={CX} cy={CY} r={R + 4} fill="#000" />
                        <g transform={"rotate(" + th.toFixed(2) + " " + CX + " " + CY + ")"}>
                            {SEG.map((s, i) => {
                                const a0 = i * 45, a1 = a0 + 45, mid = a0 + 22.5
                                const [ix, iy] = pol(152, mid)
                                return (
                                    <g key={i}>
                                        <path d={sector(0, 304, a0, a1)} fill={s.fill} />
                                        <path d={sector(296, 304, a0, a1)} fill={s.shade} />
                                        <path d={sector(304, R, a0, a1)} fill={s.rim} />
                                        {i === 3 && winPulse > 0 && <path d={sector(0, R, a0, a1)} fill="#FFFFFF" opacity={winPulse} />}
                                        {s.icon === "star" && <path d={star(ix, iy, 36, 15, mid + 8)} fill="#FFF" />}
                                        {s.icon === "clover" && (
                                            <g transform={"translate(" + ix + " " + iy + ") rotate(" + (mid - 150) + ")"} fill="#FFF">
                                                {[0, 120, 240].map((r) => (
                                                    <path key={r} transform={"rotate(" + r + ")"} d="M0 2 C -5 -6 -20 -8 -20 -21 C -20 -31 -7 -34 0 -24 C 7 -34 20 -31 20 -21 C 20 -8 5 -6 0 2 Z" />
                                                ))}
                                                <path d="M0 0 q6 18 18 28" stroke="#FFF" strokeWidth={5} fill="none" strokeLinecap="round" />
                                            </g>
                                        )}
                                    </g>
                                )
                            })}
                            {SEG.map((_, i) => { const [x, y] = pol(304, i * 45); return <line key={"l" + i} x1={CX} y1={CY} x2={x} y2={y} stroke="#1A1A1A" strokeWidth={2.5} /> })}
                        </g>
                        {/* Hub with "Stop" label (static, not tapped) */}
                        <g>
                            <circle cx={CX} cy={CY} r={90} fill="#7D7D7D" opacity={0.55} />
                            <circle cx={CX} cy={CY} r={88} fill="#EBEBEB" />
                            <circle cx={CX} cy={CY} r={76} fill="url(#wf-hub)" />
                            <text x={CX} y={CY + 15} fontSize={44} fill="#262626" textAnchor="middle">Stop</text>
                        </g>
                        {/* Pointer */}
                        <g transform={"rotate(" + flick.toFixed(2) + " 371 476)"}>
                            <path d="M338 472 L404 472 L371 546 Z" fill="#2E2E2E" stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
                        </g>
                    </g>
                    {/* Screen 2: you won */}
                    {toWon > 0.001 && (
                        <g opacity={toWon} transform={"translate(" + CX + " 800) scale(" + (0.94 + 0.06 * toWon) + ") translate(" + -CX + " -800)"}>
                            <image href={SCREEN_WON} x={0} y={0} width={W} height={H} />
                        </g>
                    )}
                </g>
                {/* device border: 4px #292929 just outside the screen */}
                <rect x={-2 * u} y={-2 * u} width={W + 4 * u} height={H + 4 * u} rx={92 + 2 * u} fill="none" stroke="#292929" strokeWidth={4} vectorEffect="non-scaling-stroke" />
                {hint > 0.01 && (
                    <g opacity={hint} transform={"translate(" + W / 2 + " " + (H - 300) + ") scale(3.2)"}>
                        <rect x={-50} y={-15} width={100} height={30} rx={15} fill="rgba(33,28,23,0.85)" />
                        <path d="M-28.5 1 a6 6 0 1 1 1.8 4.3 M-29 -4.5 v5.2 h5.2" fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={-15.5} y={4.5} fontSize={13} fontWeight={500} fill="#FFF">Replay</text>
                    </g>
                )}
            </svg>
        </div>
    )
}
