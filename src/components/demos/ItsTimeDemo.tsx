import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion"
import { RenderTarget } from "./framer-shim"

interface Props {
    replay: boolean
    showTouch: boolean
    previewAt: number
    crop: boolean
    style?: React.CSSProperties
}

const FONT_CSS =
    '@font-face{font-family:"DIN Next TW";src:url(/fonts/din-next-tw-400.woff2) format("woff2");font-weight:400;font-style:normal;font-display:block}' +
    '@font-face{font-family:"DIN Next TW";src:url(/fonts/din-next-tw-500.woff2) format("woff2");font-weight:500;font-style:normal;font-display:block}'
const FONT = '"DIN Next TW", "DIN Next LT Pro", "DIN Alternate", system-ui, sans-serif'

const INK = "#211C17"
const BROWN = "#6E5B45"
const LINE = "#E0D5C7"
const ORANGE = "#DE8218"
const PANEL = "#F4EFE9"
const MUTED = "#A6A4A2"
const TOTAL = 12.8
const W = 800
const H_MAX = 880
// Card heights of the three modals (Figma frames 437:1648, 628:3464, 847:4604)
const H_A = 576, H_B0 = 583, H_B1 = 675, H_C = 380
// "Why transfer to your untied portfolio?" expanded (Figma 949:4108)
const EXP = 195
const WHY = [
    "Your untied portfolio is ready",
    "The transfer is fully digital – no forms or signature required",
    "Minimum investment amount: CHF 8’500",
    "Fees: 0.25% – 0.50%",
    "FX Markup: About 0.1%",
    "External Product Costs (TER): About 0.13%",
    "Liquidity: Unlimited payouts in 3–7 days",
]

function ease(x: number) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
function clamp01(x: number) { return Math.max(0, Math.min(1, x)) }
function kf(t: number, pts: number[][]) {
    if (t <= pts[0][0]) return pts[0][1]
    for (let i = 1; i < pts.length; i++) {
        const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]
        if (t <= t1) return t1 === t0 ? v1 : v0 + (v1 - v0) * ease((t - t0) / (t1 - t0))
    }
    return pts[pts.length - 1][1]
}
function pulse(t: number, at: number) { const d = Math.abs(t - at); return d < 0.18 ? 1 - d / 0.18 : 0 }
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const typed = (s: string, t: number, t0: number, t1: number) => s.slice(0, Math.round(s.length * clamp01((t - t0) / (t1 - t0))))

function Close(p: { x: number; y: number }) {
    return <path d={"M" + (p.x - 7) + " " + (p.y - 7) + " l14 14 M" + (p.x + 7) + " " + (p.y - 7) + " l-14 14"} stroke={BROWN} strokeWidth={2} strokeLinecap="round" />
}
function Radio(p: { cx: number; cy: number; on: number }) {
    return (
        <g>
            <circle cx={p.cx} cy={p.cy} r={11} fill="#FFF" stroke={p.on > 0.5 ? ORANGE : "#BFB3A5"} strokeWidth={p.on > 0.5 ? 2 : 1.5} />
            {p.on > 0.01 && <circle cx={p.cx} cy={p.cy} r={6.5 * p.on} fill={ORANGE} />}
        </g>
    )
}
function Info(p: { cx: number; cy: number }) {
    return (
        <g>
            <circle cx={p.cx} cy={p.cy} r={5.5} fill="none" stroke={BROWN} strokeWidth={1.2} />
            <line x1={p.cx} y1={p.cy - 0.6} x2={p.cx} y2={p.cy + 2.6} stroke={BROWN} strokeWidth={1.2} strokeLinecap="round" />
            <circle cx={p.cx} cy={p.cy - 2.8} r={0.8} fill={BROWN} />
        </g>
    )
}
function Button(p: { x: number; y: number; w: number; label: string; primary?: boolean; h?: number; size?: number }) {
    const h = p.h ?? 44
    return (
        <g>
            <rect x={p.x} y={p.y} width={p.w} height={h} fill={p.primary ? ORANGE : "#FFF"} stroke={p.primary ? ORANGE : LINE} />
            <text x={p.x + p.w / 2} y={p.y + h / 2 + 6} fontSize={p.size ?? 17} fill={p.primary ? "#FFF" : BROWN} textAnchor="middle">{p.label}</text>
        </g>
    )
}

/**
 * Animated True Wealth "It's time" flow: accounts due this year, destination and date, confirmation.
 */
export default function ItsTimeDemo(p: Partial<Props>) {
    const { replay, showTouch, previewAt, crop, style } = { replay: false, showTouch: true, previewAt: -1, crop: false, ...p } as Props
    const ref = useRef<HTMLDivElement>(null)
    const cam = useRef<number[] | null>(null)
    const [box, setBox] = useState<{ w: number; h: number } | null>(null)
    useEffect(() => {
        const el = ref.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (r.width && r.height) setBox({ w: r.width, h: r.height }) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    const inView = useInView(ref, { once: !replay, amount: 0.4 })
    const reduce = useReducedMotion()
    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const tv = useMotionValue(0)
    const [t, setT] = useState(0)
    const [run, setRun] = useState(0)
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

    // ---------- timeline (same ~0.7s rhythm as the transfer plan animation)
    const opA = 1 - kf(t, [[3.1, 0], [3.45, 1]])
    const opB = kf(t, [[3.35, 0], [3.7, 1], [10.4, 1], [10.7, 0]])
    const opC = kf(t, [[10.6, 0], [10.95, 1]])
    const dateOpen = kf(t, [[7.7, 0], [8.1, 1]])
    const exp = kf(t, [[5.1, 0], [5.5, 1]])
    const whyIn = WHY.map((_, i) => kf(t, [[5.25 + i * 0.12, 0], [5.55 + i * 0.12, 1]]))
    const cardH = t < 3.3 ? H_A : t < 10.6 ? lerp(H_A, lerp(H_B0, H_B1, dateOpen) + EXP * exp, kf(t, [[3.1, 0], [3.6, 1]])) : lerp(H_B1 + EXP, H_C, kf(t, [[10.4, 0], [10.9, 1]]))
    const oy = (H_MAX - cardH) / 2
    const rowsIn = [kf(t, [[0.7, 0], [1.05, 1]]), kf(t, [[1.4, 0], [1.75, 1]]), kf(t, [[2.1, 0], [2.45, 1]])]
    const hand = kf(t, [[0.2, 0], [1.8, 360]])
    const untied = kf(t, [[4.2, 0], [4.35, 1]])
    const specific = kf(t, [[7.6, 0], [7.75, 1]])
    const dateText = typed("31.05.2037", t, 8.7, 9.5)
    const dateFocus = t >= 8.6 && t < 9.9 ? 1 : 0
    const check = kf(t, [[10.9, 0], [11.4, 1]])

    // ---------- touch
    const WP: [number, number[]][] = [
        [2.3, [473, 506]], [3.0, [473, 506]],
        [3.6, [473, 506]], [4.05, [200, 185]],
        [4.5, [200, 185]], [4.95, [150, 334]],
        [5.55, [150, 334]], [6.05, [250, 445]],
        [6.95, [250, 445]], [7.45, [261, 474 + EXP]],
        [8.25, [261, 474 + EXP]], [8.6, [300, 553 + EXP]],
        [9.55, [300, 553 + EXP]], [10.0, [734, 637 + EXP]],
    ]
    let touch = WP[WP.length - 1][1]
    if (t <= WP[0][0]) touch = WP[0][1]
    else for (let i = 1; i < WP.length; i++) if (t <= WP[i][0]) {
        const p = ease(clamp01((t - WP[i - 1][0]) / (WP[i][0] - WP[i - 1][0])))
        touch = [lerp(WP[i - 1][1][0], WP[i][1][0], p), lerp(WP[i - 1][1][1], WP[i][1][1], p)]; break
    }
    const touchOp = kf(t, [[2.1, 0], [2.35, 1], [10.15, 1], [10.45, 0]])
    const press = Math.max(...[3.0, 4.2, 5.0, 7.6, 8.6, 10.0].map((x) => pulse(t, x)))

    // ---------- phone crop: whole modal, zoom in for the steps, whole modal again at the end
    const zin = kf(t, [[2.0, 0], [2.6, 1]]) * (1 - kf(t, [[10.3, 0], [10.8, 1]]))
    const CW = lerp(W, 560, zin), CH = CW * 1.1
    const fy = touch[1] + oy
    const target = [Math.min(W - CW, Math.max(0, lerp(W / 2, touch[0], 0.75) - CW / 2)), Math.min(Math.max(0, H_MAX - CH), Math.max(0, lerp(H_MAX / 2, fy, zin) - CH / 2))]
    if (!cam.current || previewAt >= 0 || t < 0.05) cam.current = target
    else cam.current = [cam.current[0] + (target[0] - cam.current[0]) * 0.12, cam.current[1] + (target[1] - cam.current[1]) * 0.12]
    const vb = crop ? cam.current[0].toFixed(1) + " " + cam.current[1].toFixed(1) + " " + CW.toFixed(1) + " " + CH.toFixed(1) : "0 0 " + W + " " + H_MAX
    const vbParts = String(vb).split(" ").map(Number)
    const u = box ? Math.max(vbParts[2] / box.w, vbParts[3] / box.h) : 2
    const pillX = crop ? cam.current[0] + CW / 2 : W / 2, pillY = crop ? cam.current[1] + CH / 2 : H_MAX / 2

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} role="button"
            aria-label="Replay animation. It’s time: the accounts due this year, choosing the destination and transfer date, and the confirmation"
            style={{ ...style, position: "relative", overflow: "hidden", cursor: "pointer", outline: "none" }}>
            <style>{FONT_CSS}</style>
            <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block", fontFamily: FONT, fontVariantNumeric: "tabular-nums" }}>
                <g transform={"translate(0 " + oy + ")"}>
                    <defs><clipPath id="it-card"><rect x={8} y={8} width={W - 16} height={cardH - 16} rx={18} /></clipPath></defs>
                    <g clipPath="url(#it-card)">
                        <rect x={0} y={0} width={W} height={cardH} fill="#FFF" />

                        {/* A · It's time */}
                        {opA > 0.01 && (
                            <g opacity={opA}>
                                <Close x={764} y={36} />
                                {/* Timer icon: crown marks, dial, minute hand sweeps once to 12, hour hand at about 7 */}
                                <path d="M381.5 80.2 A36 36 0 0 1 392.5 76.4 M403.5 76.4 A36 36 0 0 1 414.5 80.2" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
                                <circle cx={398} cy={112} r={28} fill="none" stroke={INK} strokeWidth={2.4} />
                                <line x1={398} y1={114} x2={387} y2={126.5} stroke={ORANGE} strokeWidth={2.4} strokeLinecap="round" />
                                <line x1={398} y1={114} x2={398} y2={94} stroke={ORANGE} strokeWidth={2.4} strokeLinecap="round" transform={"rotate(" + hand + " 398 114)"} />
                                <text x={400} y={193} fontSize={24} fontWeight={500} fill={INK} textAnchor="middle">3a transfer</text>
                                <text x={400} y={235} fontSize={15.5} fill={INK} textAnchor="middle">You’ve set up a transfer plan and selected the following account(s) for transfer this year</text>
                                <text x={400} y={258} fontSize={15.5} fill={INK} textAnchor="middle">In the next step, you can choose whether to transfer your assets to the untied portfolio or to an external</text>
                                <text x={400} y={281} fontSize={15.5} fill={INK} textAnchor="middle">account.</text>
                                <g opacity={Math.max(rowsIn[0], 0)}>
                                    <rect x={178.5} y={311.5} width={439} height={85} fill={PANEL} stroke={LINE} />
                                </g>
                                <g opacity={rowsIn[0]} transform={"translate(0 " + 6 * (1 - rowsIn[0]) + ")"}>
                                    <text x={194} y={344} fontSize={16} fill={INK}>Account 2</text>
                                    <text x={601} y={344} fontSize={16} fontWeight={500} fill={INK} textAnchor="end">CHF 23’700</text>
                                </g>
                                <g opacity={rowsIn[1]} transform={"translate(0 " + 6 * (1 - rowsIn[1]) + ")"}>
                                    <text x={194} y={375} fontSize={16} fill={INK}>Account 5</text>
                                    <text x={601} y={375} fontSize={16} fontWeight={500} fill={INK} textAnchor="end">CHF 5’450</text>
                                </g>
                                <g opacity={rowsIn[2]} transform={"translate(0 " + 6 * (1 - rowsIn[2]) + ")"}>
                                    <rect x={178.5} y={405.5} width={439} height={54} fill="#FFF" stroke={LINE} />
                                    <text x={194} y={438} fontSize={16} fill={INK}>Pillar 3a · Luzerner Kantonalbank</text>
                                    <text x={601} y={438} fontSize={16} fontWeight={500} fill={INK} textAnchor="end">CHF 55’506</text>
                                </g>
                                <Button x={264} y={484} w={136} label="Adjust plan" />
                                <Button x={415.5} y={484} w={117} label="Continue" primary />
                            </g>
                        )}

                        {/* B · Destination and date */}
                        {opB > 0.01 && (
                            <g opacity={opB}>
                                <text x={24} y={42} fontSize={20} fontWeight={500} fill={INK}>Withdraw from Pillar 3a</text>
                                <Close x={768} y={36} />
                                <line x1={0} y1={64.5} x2={W} y2={64.5} stroke="#EDE7DF" />
                                <text x={24} y={105} fontSize={14.5} fontWeight={500} fill={INK}>Destination</text>
                                <rect x={24.5} y={128.5} width={367} height={107} rx={4} fill={untied > 0.5 ? PANEL : "#FFF"} stroke={untied > 0.5 ? ORANGE : LINE} strokeWidth={untied > 0.5 ? 2 : 1} />
                                <Radio cx={60} cy={156} on={untied} />
                                <text x={88} y={162} fontSize={15} fontWeight={500} fill={INK}>Untied Portfolio</text>
                                <rect x={203} y={144} width={85} height={24} rx={12} fill="#E6DCCF" />
                                <text x={245.5} y={160.5} fontSize={13} fill={BROWN} textAnchor="middle">Suggested</text>
                                <text x={88} y={190} fontSize={15} fill={INK}>Transfer all 3a assets to your existing</text>
                                <text x={88} y={214} fontSize={15} fill={INK}>untied portfolio.</text>
                                <rect x={408.5} y={128.5} width={367} height={107} rx={4} fill="#FFF" stroke={LINE} />
                                <Radio cx={444} cy={156} on={0} />
                                <text x={472} y={162} fontSize={15} fontWeight={500} fill={INK}>External Account</text>
                                <text x={472} y={190} fontSize={15} fill={INK}>Transfer your 3a assets to a third-party</text>
                                <text x={472} y={214} fontSize={15} fill={INK}>bank or account provider of your choice.</text>
                                <rect x={24} y={251} width={752} height={56} fill="#E8E1D8" />
                                <rect x={24} y={251} width={4} height={56} fill="#B8AA98" />
                                <text x={44} y={284} fontSize={15} fill={INK}>Auto top-up also takes into account withdrawals from your Pillar 3a.</text>
                                <text x={24} y={338} fontSize={15} fill={BROWN} style={{ textDecoration: "underline", textUnderlineOffset: 2 }}>Why transfer to your untied portfolio?</text>
                                <path d={exp > 0.5 ? "M273 335 l4 -4 l4 4" : "M273 331 l4 4 l4 -4"} fill="none" stroke={BROWN} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
                                {exp > 0.01 && WHY.map((line, i) => (
                                    <g key={line} opacity={whyIn[i]} transform={"translate(" + 6 * (1 - whyIn[i]) + " 0)"}>
                                        <circle cx={32} cy={365 + i * 27} r={2} fill={BROWN} />
                                        <text x={48} y={370 + i * 27} fontSize={15} fill={BROWN}>{line}</text>
                                    </g>
                                ))}
                                <g transform={"translate(0 " + EXP * exp + ")"}>
                                <text x={24} y={385} fontSize={15} fontWeight={500} fill={INK}>Initiate transfer</text>
                                <text x={24} y={415} fontSize={15} fill={BROWN}>Please select when you would like us to start the transfer process. A transfer is permitted at the earliest 5</text>
                                <text x={24} y={439} fontSize={15} fill={BROWN}>years before reaching your statutory AHV retirement age.</text>
                                <Radio cx={36} cy={474} on={0} />
                                <text x={60} y={479} fontSize={15} fill={INK}>As soon as possible</text>
                                <Info cx={200} cy={474} />
                                <Radio cx={249} cy={474} on={specific} />
                                <text x={273} y={479} fontSize={15} fill={INK}>Specific date</text>
                                <Info cx={369} cy={474} />
                                <g opacity={dateOpen} transform={"translate(0 " + -8 * (1 - dateOpen) + ")"}>
                                    <text x={24} y={518} fontSize={15} fill={INK}>Date</text>
                                    <rect x={24.5} y={531.5} width={751} height={43} rx={3} fill="#FFF" stroke={dateFocus ? ORANGE : LINE} />
                                    <text x={40} y={558} fontSize={15} fill={dateText ? INK : MUTED}>{dateText || "DD.MM.YYYY"}</text>
                                    <rect x={747} y={546} width={14} height={13} rx={1.5} fill="none" stroke={INK} strokeWidth={1.4} />
                                    <line x1={747} y1={550} x2={761} y2={550} stroke={INK} strokeWidth={1.4} />
                                </g>
                                </g>
                                <g transform={"translate(0 " + (cardH - H_B1) + ")"}>
                                    <line x1={0} y1={599.5} x2={W} y2={599.5} stroke="#EDE7DF" />
                                    <Button x={590.5} y={615.5} w={85} label="Back" />
                                    <Button x={692} y={615.5} w={84} label="Next" primary />
                                </g>
                            </g>
                        )}

                        {/* C · Confirmed */}
                        {opC > 0.01 && (
                            <g opacity={opC}>
                                <Close x={764} y={36} />
                                <circle cx={398} cy={108} r={29} fill="none" stroke={INK} strokeWidth={2.2} />
                                <path d="M383 106 L397 117 L431 81" fill="none" stroke={ORANGE} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - check} />
                                <text x={400} y={193} fontSize={22} fontWeight={500} fill={INK} textAnchor="middle">Confirmed</text>
                                <text x={400} y={234} fontSize={15} fill={INK} textAnchor="middle">We will proceed with the withdrawal requested.</text>
                                <text x={400} y={258} fontSize={15} fill={INK} textAnchor="middle">You may now close the view.</text>
                                <Button x={352} y={288} w={91} label="Close" primary />
                            </g>
                        )}

                        {showTouch && touchOp > 0.01 && (
                            <circle cx={touch[0]} cy={touch[1]} r={19 - 3.5 * press} fill={"rgba(33,28,23," + (0.13 + 0.1 * press) + ")"} stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} opacity={touchOp} />
                        )}
                    </g>
                    {/* 4px border around the card */}
                    <rect x={8 - 2 * u} y={8 - 2 * u} width={W - 16 + 4 * u} height={cardH - 16 + 4 * u} rx={18 + 2 * u} fill="none" stroke="#E6E3DF" strokeWidth={4} vectorEffect="non-scaling-stroke" />
                </g>
                {!isCanvas && previewAt < 0 && (
                    <g opacity={kf(t, [[TOTAL - 0.4, 0], [TOTAL, 1]])} transform={"translate(" + pillX + " " + pillY + ") scale(" + (crop ? CW / 400 : 1.48) + ")"}>
                        <rect x={-50} y={-15} width={100} height={30} rx={15} fill="rgba(33,28,23,0.82)" />
                        <path d="M-28.5 1 a6 6 0 1 1 1.8 4.3 M-29 -4.5 v5.2 h5.2" fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={-15.5} y={4.5} fontSize={13} fontWeight={500} fill="#FFF">Replay</text>
                    </g>
                )}
            </svg>
        </div>
    )
}
