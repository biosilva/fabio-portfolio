import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion"
import { RenderTarget } from "./framer-shim"

interface Props {
    mode: "desktop" | "mobile"
    replay: boolean
    showTouch: boolean
    previewAt: number
    style?: React.CSSProperties
}

const DASH = "/images/demos/hTbQMlQyhihxVLT4emRNvUZ8Hg.png"
const POP = "/images/demos/26rj1erKATQ8D7hDpiyCfBmuk.png"
const PHONES = "/images/demos/hmhgiUu7jPu3tJar21zdlLSUUc.png" // 1723×1157: [sheet open] [strategy] [list]

const BORDER = "#292929", BORDER_W = 4
// screen area inside the screenshots (the old device frame is cropped off)
const D_SCREEN = { x: 15.5, y: 16, w: 2091 - 31, h: 1341 - 31.5, r: 24 }
const M_SCREEN = { x: 10, y: 10, w: 545 - 20, h: 1157 - 20, r: 20 }

function Border({ s, u }: { s: { x: number; y: number; w: number; h: number; r: number }; u: number }) {
    const o = (BORDER_W / 2) * u
    return <rect x={s.x - o} y={s.y - o} width={s.w + 2 * o} height={s.h + 2 * o} rx={s.r + o} fill="none" stroke={BORDER} strokeWidth={BORDER_W} vectorEffect="non-scaling-stroke" />
}

function clamp01(x: number) { return Math.max(0, Math.min(1, x)) }
function ease(x: number) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
function easeOut(x: number) { return 1 - Math.pow(1 - x, 3) }
function kf(t: number, pts: [number, number][], e: (x: number) => number = ease) {
    if (t <= pts[0][0]) return pts[0][1]
    for (let i = 1; i < pts.length; i++) {
        const [t1, v1] = pts[i], [t0, v0] = pts[i - 1]
        if (t <= t1) return v0 + (v1 - v0) * e((t - t0) / (t1 - t0 || 1))
    }
    return pts[pts.length - 1][1]
}
function pulse(t: number, at: number) { const d = Math.abs(t - at); return d < 0.16 ? 1 - d / 0.16 : 0 }

// ---------- Desktop timeline (viewBox 2091×1341) ----------
const D = { W: 2091, H: 1341, TOTAL: 5.6, TAP1: 1.45, TAP2: 4.0 }
const POP_X = 148, POP_Y = 117, POP_S = 0.71
// popover rows, in popover image px: [y0, y1]
const ROWS: [number, number][] = [[48, 167], [180, 290], [300, 410], [420, 530], [560, 690], [714, 846], [868, 1000]]

// ---------- Mobile timeline (viewBox 545×1157) ----------
const M = { W: 545, H: 1157, TOTAL: 5.8, TAP1: 1.3, PRESS: 3.2, SHEET_Y: 398 }

/**
 * True Wealth product & portfolio switcher: tap the switcher, the popover (desktop) or sheet (mobile) opens, then closes.
 */
export default function SwitcherDemo(p: Partial<Props>) {
    const { mode, replay, showTouch, previewAt, style } = { mode: "desktop", replay: false, showTouch: true, previewAt: -1, ...p } as Props
    const mobile = mode === "mobile"
    const TOTAL = mobile ? M.TOTAL : D.TOTAL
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
    const restart = () => { if (previewAt < 0 && !isCanvas) setRun((r) => r + 1) }
    useEffect(() => tv.on("change", setT), [])
    useEffect(() => {
        if (previewAt >= 0) { tv.set(Math.min(previewAt, TOTAL)); return }
        if (isCanvas) { tv.set(mobile ? 2.4 : 2.6); return }
        if (!inView && run === 0) { if (replay) tv.set(0); return }
        if (reduce) { tv.set(mobile ? 2.4 : 2.6); return }
        tv.set(0)
        const a = animate(tv, TOTAL, { duration: TOTAL, ease: "linear" })
        return () => a.stop()
    }, [inView, isCanvas, reduce, replay, previewAt, run, mobile])

    const hint = isCanvas || previewAt >= 0 ? 0 : clamp01((t - TOTAL + 0.5) / 0.5)
    const W = mobile ? M.W : D.W, H = mobile ? M.H : D.H
    const u = box ? Math.max(W / box.w, H / box.h) : mobile ? 545 / 260 : 2091 / 782
    const label = mobile
        ? "Replay animation. On mobile, tapping the account switcher opens a sheet with all products and portfolios; dragging it down closes it"
        : "Replay animation. On desktop, clicking the account switcher in the header opens a popover with all products and portfolios, then it closes again"

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} role="button" aria-label={label}
            style={{ ...style, position: "relative", overflow: "hidden", cursor: "pointer", outline: "none" }}>
            <svg viewBox={"0 0 " + W + " " + H} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block" }}>
                {mobile ? <Mobile t={t} showTouch={showTouch} u={u} /> : <Desktop t={t} showTouch={showTouch} u={u} />}
                {hint > 0.01 && (
                    <g opacity={hint} transform={"translate(" + W / 2 + " " + (mobile ? H - 150 : H - 110) + ") scale(" + (mobile ? 2.1 : 3.2) + ")"}>
                        <rect x={-50} y={-15} width={100} height={30} rx={15} fill="rgba(33,28,23,0.85)" />
                        <path d="M-28.5 1 a6 6 0 1 1 1.8 4.3 M-29 -4.5 v5.2 h5.2" fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={-15.5} y={4.5} fontSize={13} fontWeight={500} fill="#FFF" style={{ fontFamily: "system-ui, sans-serif" }}>Replay</text>
                    </g>
                )}
            </svg>
        </div>
    )
}

function Touch({ x, y, r, press, op }: { x: number; y: number; r: number; press: number; op: number }) {
    if (op <= 0.01) return null
    return <circle cx={x} cy={y} r={r * (1 - 0.2 * press)} fill={"rgba(255,255,255," + (0.22 + 0.15 * press) + ")"} stroke="rgba(255,255,255,0.85)" strokeWidth={r * 0.09} opacity={op} />
}

function Desktop({ t, showTouch, u }: { t: number; showTouch: boolean; u: number }) {
    // touch path: centre → switcher → over rows → back to switcher
    const SW: [number, number] = [352, 74]
    const rowY = (i: number) => POP_Y + POP_S * (ROWS[i][0] + ROWS[i][1]) / 2
    const tx = kf(t, [[0.55, 1150], [1.3, SW[0]], [2.2, SW[0] + 10], [2.75, SW[0] + 30], [3.3, SW[0] + 20], [3.85, SW[0]]])
    const ty = kf(t, [[0.55, 760], [1.3, SW[1]], [2.2, rowY(2)], [2.75, rowY(4)], [3.3, rowY(1)], [3.85, SW[1]]])
    const press = Math.max(pulse(t, D.TAP1), pulse(t, D.TAP2))
    const op = Math.min(clamp01((t - 0.45) / 0.25), 1 - clamp01((t - 4.4) / 0.3))
    const open = kf(t, [[D.TAP1 + 0.08, 0], [D.TAP1 + 0.4, 1], [D.TAP2 + 0.08, 1], [D.TAP2 + 0.3, 0]], easeOut)
    const hoverSw = clamp01(1 - Math.hypot(tx - SW[0], ty - SW[1]) / 60) * 1
    // hovered row (in popover px)
    let hov = -1
    if (open > 0.9) for (let i = 1; i < ROWS.length; i++) { const y0 = POP_Y + POP_S * ROWS[i][0], y1 = POP_Y + POP_S * ROWS[i][1]; if (ty > y0 && ty < y1) hov = i }
    return (
        <g>
            <defs><clipPath id="sw-d-screen"><rect x={D_SCREEN.x} y={D_SCREEN.y} width={D_SCREEN.w} height={D_SCREEN.h} rx={D_SCREEN.r} /></clipPath></defs>
            <g clipPath="url(#sw-d-screen)">
                <image href={DASH} x={0} y={0} width={D.W} height={D.H} />
                <rect x={280} y={34} width={276} height={78} rx={12} fill="#FFFFFF" opacity={0.07 * Math.max(hoverSw, open)} />
                {open > 0.001 && (
                    <g opacity={open} transform={"translate(" + POP_X + " " + (POP_Y - 14 * (1 - open)) + ") scale(" + POP_S * (0.97 + 0.03 * open) + ")"}>
                        <image href={POP} x={0} y={0} width={776} height={1076} />
                        {hov > 0 && <rect x={hov <= 3 ? 184 : 66} y={ROWS[hov][0] + 2} width={hov <= 3 ? 528 : 646} height={ROWS[hov][1] - ROWS[hov][0] - 4} rx={10} fill="#FFFFFF" opacity={0.05} />}
                    </g>
                )}
                {showTouch && <Touch x={tx} y={ty} r={30} press={press} op={op} />}
            </g>
            <Border s={D_SCREEN} u={u} />
        </g>
    )
}

function Mobile({ t, showTouch, u }: { t: number; showTouch: boolean; u: number }) {
    const SW: [number, number] = [92, 136]
    const HANDLE: [number, number] = [272, 433]
    const SHEET_TOP = 419 // sheet edge in the screenshot (2x)
    const drag = kf(t, [[M.PRESS + 0.05, 0], [M.PRESS + 0.45, 150]])
    const tx = kf(t, [[0.5, 330], [1.15, SW[0]], [2.6, SW[0] + 20], [3.05, HANDLE[0]]])
    const ty = kf(t, [[0.5, 760], [1.15, SW[1]], [2.6, 640], [3.05, HANDLE[1]]]) + drag
    const press = pulse(t, M.TAP1) + (t > M.PRESS - 0.1 && t < M.PRESS + 0.5 ? 1 : 0) * clamp01((t - M.PRESS + 0.1) / 0.1)
    const op = Math.min(clamp01((t - 0.4) / 0.25), 1 - clamp01((t - 3.75) / 0.3))
    const travel = M.H - SHEET_TOP + 30
    const opening = kf(t, [[M.TAP1 + 0.08, 0], [M.TAP1 + 0.7, 1]], easeOut)
    const closing = t < M.PRESS + 0.45 ? 0 : kf(t, [[M.PRESS + 0.45, 0], [M.PRESS + 0.95, 1]], easeOut)
    const offset = (1 - opening) * travel + (t > M.PRESS ? drag : 0) + closing * (travel - 150)
    const vis = clamp01(1 - offset / travel)
    return (
        <g>
            <defs>
                <clipPath id="sw-m-phone"><rect x={M_SCREEN.x} y={M_SCREEN.y} width={M_SCREEN.w} height={M_SCREEN.h} rx={M_SCREEN.r} /></clipPath>
                <clipPath id="sw-m-screen"><rect x={M_SCREEN.x} y={M_SCREEN.y} width={M_SCREEN.w} height={M_SCREEN.h} rx={M_SCREEN.r} /></clipPath>
                <clipPath id="sw-m-sheet"><rect x={10} y={SHEET_TOP} width={M.W - 20} height={M.H - SHEET_TOP - 10} /></clipPath>
                <linearGradient id="sw-m-shadow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#000" stopOpacity="0" />
                    <stop offset="1" stopColor="#000" stopOpacity="0.28" />
                </linearGradient>
            </defs>
            {/* strategy screen (middle phone of the strip) */}
            <g clipPath="url(#sw-m-phone)"><image href={PHONES} x={-589} y={0} width={1723} height={1157} /></g>
            <g clipPath="url(#sw-m-screen)">
                {/* even dim over the whole screen, same tone as the app's scrim */}
                <rect x={0} y={0} width={M.W} height={M.H} fill="rgb(29,37,53)" opacity={0.55 * vis} />
                {/* sheet: always mounted so the image never reloads, moved with a transform */}
                <g transform={"translate(0 " + offset.toFixed(2) + ")"} opacity={vis > 0.001 ? 1 : 0}>
                    <rect x={10} y={SHEET_TOP - 26} width={M.W - 20} height={26} fill="url(#sw-m-shadow)" />
                    <g clipPath="url(#sw-m-sheet)"><image href={PHONES} x={0} y={0} width={1723} height={1157} /></g>
                </g>
            </g>
            {showTouch && <g clipPath="url(#sw-m-screen)"><Touch x={tx} y={ty} r={26} press={Math.min(1, press)} op={op} /></g>}
            <Border s={M_SCREEN} u={u} />
        </g>
    )
}
