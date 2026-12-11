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
const GRAY = "#7A7A7A"
const PANEL = "#F4EFE9"
const MUTED = "#A6A4A2"
const TOTAL = 20.1
const W = 541
const H_MAX = 795

// Accounts and external assets (from the Figma file "3a-retirement-age")
const ACCOUNTS = [
    { name: "Account 1", amount: 50127, year: 60, tap: 1.0 },
    { name: "Account 2", amount: 23700, year: 62, tap: 1.7 },
    { name: "Account 3", amount: 70500, year: 64, tap: 2.4, drag: { from: 64, to: 61, t0: 16.3, t1: 17.1 } },
    { name: "Account 4", amount: 41010, year: 65, tap: 3.1 },
    { name: "Account 5", amount: 5450, year: 62, tap: 3.8 },
]
const EXTERNAL = [
    { label: "Pillar 3a · Luzerner Kantonalbank", short: "3a Ext.", amount: 55506, year: 62, add: 10.55, type: "Pillar 3a", foundation: "Luzerner Kantonalbank" },
    { label: "PK–Bezug", short: "PK-Bezug", amount: 120000, year: 66, add: 14.85, type: "PK–Bezug", foundation: "", drag: { from: 66, to: 68, t0: 18.1, t1: 18.7 } },
]
const PX_PER_CHF = 96 / 120000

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
const chf = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "’")
const yearLabel = (age: number) => age + " years · " + (age + 1975)
const typed = (s: string, t: number, t0: number, t1: number) => s.slice(0, Math.round(s.length * clamp01((t - t0) / (t1 - t0))))

function Chevron(p: { x: number; y: number; c?: string }) {
    return <path d={"M" + (p.x - 4.5) + " " + (p.y - 2.2) + " l4.5 4.5 l4.5 -4.5"} fill="none" stroke={p.c || INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
}
function Dropdown(p: { y: number; text: string; placeholder?: boolean; flash?: number; x?: number; w?: number }) {
    const x = p.x ?? 321, w = p.w ?? 198.3
    return (
        <g>
            <rect x={x} y={p.y} width={w} height={25.3} rx={3} fill="#FFF" stroke={LINE} />
            {(p.flash || 0) > 0.01 && <rect x={x} y={p.y} width={w} height={25.3} rx={3} fill="#F6F0EA" opacity={p.flash} />}
            <text x={x + 10.7} y={p.y + 16.6} fontSize={11.5} fill={p.placeholder ? BROWN : INK}>{p.text}</text>
            <Chevron x={x + w - 15.6} y={p.y + 12.6} />
        </g>
    )
}

/**
 * Animated True Wealth 3a transfer plan: choose years, add external assets, drag bars to change the payout year.
 */
export default function TransferPlanDemo(p: Partial<Props>) {
    const { replay, showTouch, previewAt, crop, style } = { replay: false, showTouch: true, previewAt: -1, crop: false, ...p } as Props
    const cam = useRef<number[] | null>(null)
    const [box, setBox] = useState<{ w: number; h: number } | null>(null)
    const ref = useRef<HTMLDivElement>(null)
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
    // Measure the checkbox label so the info icon sits right after it, whatever font loads
    const labelRef = useRef<SVGTextElement>(null)
    const [labelW, setLabelW] = useState(0)
    useEffect(() => {
        let alive = true
        const m = () => { if (alive && labelRef.current) setLabelW(labelRef.current.getComputedTextLength()) }
        m()
        const fs: any = typeof document !== "undefined" ? (document as any).fonts : null
        if (fs && fs.ready) fs.ready.then(m)
        return () => { alive = false }
    }, [])
    const infoX = labelW ? 45.3 + labelW + 8 : 238
    useEffect(() => {
        if (previewAt >= 0) { tv.set(Math.min(previewAt, TOTAL)); return }
        if (isCanvas) { tv.set(0); return }
        if (!inView && run === 0) { if (replay) tv.set(0); return }
        if (reduce) { tv.set(TOTAL); return }
        tv.set(0)
        const a = animate(tv, TOTAL, { duration: TOTAL, ease: "linear" })
        return () => a.stop()
    }, [inView, isCanvas, reduce, replay, previewAt, run])

    // ---------- state at time t
    const checked = t >= 4.75
    const cols = kf(t, [[4.8, 0], [5.4, 1]])
    const form1 = kf(t, [[6.1, 0], [6.5, 1], [10.6, 1], [11.0, 0]])
    const form2 = kf(t, [[12.0, 0], [12.4, 1], [14.9, 1], [15.3, 0]])
    const form = Math.max(form1, form2)
    const formIdx = t < 11.3 ? 0 : 1
    const hdr = kf(t, [[6.1, 0], [6.5, 1]])
    const nRows = kf(t, [[10.6, 0], [11.0, 1], [14.9, 1], [15.3, 2]])

    // vertical layout (grows as content is added)
    const yCheck = 332.3
    const H = yCheck + 31.7
    const contentTop = H - 25.4 * (1 - hdr) + nRows * 38.3
    const linkY = contentTop + 24.7
    const chartTop = contentTop + lerp(44.4, 118, form)
    const cardH = chartTop + 272.3

    // chart columns
    const years = Array.from({ length: 11 }, (_, i) => 60 + i)
    const colX = (age: number) => {
        const i = age - 60
        const x11 = 50.7 + i * 43.87
        if (i >= 6) return x11
        return lerp(270.5 + (i - 2.5) * 52.9, x11, cols)
    }
    const colOp = (age: number) => (age - 60 >= 6 ? cols : 1)
    const barBase = chartTop + 137.3

    // account years (dragged ones change)
    const accYear = (a: typeof ACCOUNTS[0]) => (a.drag && t >= a.drag.t1 ? a.drag.to : a.year)
    const extYear = (e: typeof EXTERNAL[0]) => (e.drag && t >= e.drag.t1 ? e.drag.to : e.year)
    const accGrow = (a: typeof ACCOUNTS[0]) => kf(t, [[a.tap + 0.1, 0], [a.tap + 0.5, 1]])
    const extGrow = (e: typeof EXTERNAL[0]) => kf(t, [[e.add + 0.3, 0], [e.add + 0.7, 1]])
    const dragging = (d?: { t0: number; t1: number }) => !!d && t >= d.t0 - 0.15 && t < d.t1 + 0.1

    // ---------- touch path
    const ddCenter = (i: number) => [420, 101.3 + i * 43.83 + 12.6]
    const formY = contentTop + 34.3 + 14.3
    const barCenter = (age: number, h: number, stackBelow: number) => [colX(age), barBase - stackBelow - h / 2]
    const acc3 = ACCOUNTS[2], pk = EXTERNAL[1]
    const acc3X = dragging(acc3.drag) ? lerp(colX(acc3.drag!.from), colX(acc3.drag!.to), ease(clamp01((t - acc3.drag!.t0) / (acc3.drag!.t1 - acc3.drag!.t0)))) : colX(accYear(acc3))
    const pkX = dragging(pk.drag) ? lerp(colX(pk.drag!.from), colX(pk.drag!.to), ease(clamp01((t - pk.drag!.t0) / (pk.drag!.t1 - pk.drag!.t0)))) : colX(extYear(pk))
    const WP: [number, () => number[]][] = [
        [0.5, () => ddCenter(0)],
        ...ACCOUNTS.flatMap((a, i) => [[a.tap - 0.35, () => (i === 0 ? ddCenter(0) : ddCenter(i - 1))], [a.tap, () => ddCenter(i)]] as [number, () => number[]][]),
        [4.35, () => ddCenter(4)], [4.65, () => [29.5, 329.5]],
        [5.6, () => [29.5, 329.5]], [5.95, () => [86, linkY - 4]],
        [6.6, () => [86, linkY - 4]], [6.9, () => [88, formY]], [7.4, () => [88, formY]], [7.7, () => [226, formY]], [8.7, () => [226, formY]], [9.0, () => [409, formY]], [10.2, () => [409, formY]], [10.5, () => [124.6, contentTop + 86.1]],
        [11.5, () => [124.6, linkY - 4]], [11.85, () => [86, linkY - 4]],
        [12.5, () => [86, linkY - 4]], [12.8, () => [88, formY]], [13.2, () => [88, formY]], [13.5, () => [226, formY]], [14.5, () => [226, formY]], [14.8, () => [124.6, contentTop + 86.1]],
        [15.7, () => [124.6, linkY - 4]], [16.15, () => barCenter(64, acc3.amount * PX_PER_CHF, 0)],
        [16.3, () => barCenter(64, acc3.amount * PX_PER_CHF, 0)], [17.1, () => [acc3X, barBase - acc3.amount * PX_PER_CHF / 2 - 6]],
        [17.55, () => [colX(61), barBase - acc3.amount * PX_PER_CHF / 2]], [17.95, () => barCenter(66, pk.amount * PX_PER_CHF, 0)],
        [18.1, () => barCenter(66, pk.amount * PX_PER_CHF, 0)], [18.7, () => [pkX, barBase - pk.amount * PX_PER_CHF / 2 - 6]],
    ]
    let touch = WP[WP.length - 1][1]()
    if (t <= WP[0][0]) touch = WP[0][1]()
    else for (let i = 1; i < WP.length; i++) {
        if (t <= WP[i][0]) {
            const p = clamp01((t - WP[i - 1][0]) / (WP[i][0] - WP[i - 1][0]))
            const a = WP[i - 1][1](), b = WP[i][1]()
            // while dragging follow the bar exactly
            const linear = (WP[i][0] === 17.1 || WP[i][0] === 18.7)
            const e = linear ? 1 : ease(p)
            touch = linear ? [lerp(a[0], b[0], 1) , lerp(a[1], b[1], 1)] : [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]
            if (linear) touch = WP[i][0] === 17.1 ? [acc3X, barBase - acc3.amount * PX_PER_CHF / 2 - 6 * clamp01((t - 16.15) / 0.15)] : [pkX, barBase - pk.amount * PX_PER_CHF / 2 - 6 * clamp01((t - 17.95) / 0.15)]
            break
        }
    }
    const touchOp = kf(t, [[0.35, 0], [0.55, 1], [19.2, 1], [19.55, 0]])
    const hold = Math.max(t >= 16.2 && t < 17.2 ? 1 : 0, t >= 18.0 && t < 18.8 ? 1 : 0)
    const taps = [...ACCOUNTS.map((a) => a.tap), 4.65, 6.0, 6.95, 7.75, 9.05, 10.55, 11.9, 12.85, 13.55, 14.85]
    const press = Math.max(hold, ...taps.map((x) => pulse(t, x)))

    // ---------- bars
    type Seg = { x: number; amount: number; h: number; color: string; label: string; label2?: string; lift: number; drag: boolean }
    const stacks: { [age: number]: { o: number; oAmt: number; g: number; gAmt: number; gName: string } } = {}
    years.forEach((y) => { stacks[y] = { o: 0, oAmt: 0, g: 0, gAmt: 0, gName: "" } })
    const floating: Seg[] = []
    ACCOUNTS.forEach((a) => {
        const g = accGrow(a); if (g <= 0) return
        if (a.drag && dragging(a.drag)) {
            const lift = 6 * Math.min(clamp01((t - (a.drag.t0 - 0.15)) / 0.15), clamp01((a.drag.t1 + 0.1 - t) / 0.1))
            floating.push({ x: acc3X, amount: a.amount, h: a.amount * PX_PER_CHF, color: ORANGE, label: chf(a.amount), lift, drag: true })
            return
        }
        const s = stacks[accYear(a)]; s.o += a.amount * PX_PER_CHF * g; s.oAmt += a.amount
    })
    EXTERNAL.forEach((e) => {
        const g = extGrow(e); if (g <= 0) return
        if (e.drag && dragging(e.drag)) {
            const lift = 6 * Math.min(clamp01((t - (e.drag.t0 - 0.15)) / 0.15), clamp01((e.drag.t1 + 0.1 - t) / 0.1))
            floating.push({ x: pkX, amount: e.amount, h: e.amount * PX_PER_CHF, color: GRAY, label: e.short, label2: chf(e.amount), lift, drag: true })
            return
        }
        const s = stacks[extYear(e)]; s.g += e.amount * PX_PER_CHF * g; s.gAmt += e.amount; s.gName = e.short
    })

    const accText = (a: typeof ACCOUNTS[0]) => (t >= a.tap + 0.1 ? yearLabel(accYear(a)) : "Choose year")
    const accFlash = (a: typeof ACCOUNTS[0]) => Math.max(kf(t, [[a.tap, 0], [a.tap + 0.1, 1], [a.tap + 0.7, 0]]), a.drag ? kf(t, [[a.drag.t1, 0], [a.drag.t1 + 0.1, 1], [a.drag.t1 + 0.8, 0]]) : 0)
    const extFlash = (e: typeof EXTERNAL[0]) => (e.drag ? kf(t, [[e.drag.t1, 0], [e.drag.t1 + 0.1, 1], [e.drag.t1 + 0.8, 0]]) : 0)
    const fType = formIdx === 0 ? (t >= 7.05 ? EXTERNAL[0].type : "") : (t >= 12.95 ? EXTERNAL[1].type : "")
    const fAmt = formIdx === 0 ? typed(chf(EXTERNAL[0].amount), t, 7.85, 8.45) : typed(chf(EXTERNAL[1].amount), t, 13.65, 14.25)
    const fFound = formIdx === 0 ? typed(EXTERNAL[0].foundation, t, 9.15, 9.95) : ""
    // Crop window for phones: zoomed in, following the touch dot
    // Starts on the whole modal, zooms in for the steps, zooms back out on the finished plan
    const zin = kf(t, [[0.5, 0], [1.0, 1]]) * (1 - kf(t, [[19.3, 0], [19.9, 1]]))
    const CW = lerp(W, 400, zin), CH = CW * 1.1
    const target = [Math.min(W - CW, Math.max(0, lerp(W / 2, touch[0], 0.7) - CW / 2)), Math.min(Math.max(0, cardH - CH), Math.max(0, lerp(t > 10 ? cardH : CH * 0.55, touch[1], zin) - CH * 0.55 - (t > 10 ? CH * 0.45 : 0) * (1 - zin)))]
    if (!cam.current || previewAt >= 0 || t < 0.05) cam.current = target
    else cam.current = [cam.current[0] + (target[0] - cam.current[0]) * 0.12, cam.current[1] + (target[1] - cam.current[1]) * 0.12]
    const vb = crop ? cam.current[0].toFixed(1) + " " + cam.current[1].toFixed(1) + " " + CW.toFixed(1) + " " + CH.toFixed(1) : "0 0 " + W + " " + H_MAX
    const vbParts = String(vb).split(" ").map(Number)
    const u = box ? Math.max(vbParts[2] / box.w, vbParts[3] / box.h) : 2
    const pillX = crop ? cam.current[0] + CW / 2 : W / 2, pillY = crop ? cam.current[1] + CH / 2 : cardH / 2

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} role="button"
            aria-label="Replay animation. 3a transfer plan: choosing a payout year for each account, adding external pension assets and dragging bars to another year"
            style={{ ...style, position: "relative", overflow: "hidden", cursor: "pointer", outline: "none" }}>
            <style>{FONT_CSS}</style>
            <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMin meet" style={{ display: "block", fontFamily: FONT, fontVariantNumeric: "tabular-nums" }}>
                <defs>
                    <clipPath id="tp-card"><rect x={5.5} y={5.5} width={530} height={cardH - 11} rx={13} /></clipPath>
                </defs>
                <g clipPath="url(#tp-card)">
                    <rect x={0} y={0} width={W} height={cardH} fill="#FFFFFF" />
                    {/* Header */}
                    <text x={21.7} y={34.3} fontSize={16.5} fontWeight={500} fill={INK}>3a transfer plan</text>
                    <path d="M509 25.7 l10.6 10.6 M519.6 25.7 l-10.6 10.6" stroke={INK} strokeWidth={1.7} strokeLinecap="round" />
                    <line x1={0} y1={56.7} x2={W} y2={56.7} stroke="#EDE7DF" />

                    {/* Accounts */}
                    <text x={21.7} y={83.3} fontSize={11.5} fontWeight={500} fill={INK}>Choose a year for each account</text>
                    {ACCOUNTS.map((a, i) => (
                        <g key={a.name}>
                            <text x={21.7} y={107.7 + i * 43.83} fontSize={11.5} fill={BROWN}>{a.name}</text>
                            <text x={21.7} y={122.7 + i * 43.83} fontSize={11.5} fontWeight={500} fill={INK}>{"CHF " + chf(a.amount)}</text>
                            <Dropdown y={101.3 + i * 43.83} text={accText(a)} placeholder={t < a.tap + 0.1} flash={accFlash(a)} />
                        </g>
                    ))}

                    {/* Work beyond retirement age */}
                    <rect x={21.7} y={321.7} width={15.7} height={15.7} rx={2} fill={checked ? INK : "#FFF"} stroke={checked ? INK : LINE} />
                    {checked && <path d="M25.6 329.8 l2.9 2.9 l5.6 -5.8" fill="none" stroke="#FFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}
                    <text ref={labelRef} x={45.3} y={333.4} fontSize={11.5} fill={INK}>I plan to work beyond the retirement age.</text>
                    <circle cx={infoX} cy={329.6} r={4.4} fill="none" stroke={BROWN} strokeWidth={1.1} />
                    <line x1={infoX} y1={329.2} x2={infoX} y2={331.8} stroke={BROWN} strokeWidth={1.1} strokeLinecap="round" />
                    <circle cx={infoX} cy={327.4} r={0.65} fill={BROWN} />

                    {/* External accounts */}
                    <text x={21.7} y={H} fontSize={11.5} fontWeight={500} fill={INK} opacity={hdr}>External accounts</text>
                    {EXTERNAL.map((e, k) => {
                        const op = clamp01(nRows - k)
                        if (op <= 0) return null
                        const ly = H + 24.7 + k * 38.3
                        return (
                            <g key={e.label} opacity={op}>
                                <text x={21.7} y={ly} fontSize={11.5} fill={BROWN}>{e.label}</text>
                                <text x={21.7} y={ly + 15} fontSize={11.5} fontWeight={500} fill={INK}>{"CHF " + chf(e.amount)}</text>
                                {[201.6, 207.7, 213.8].map((x) => <circle key={x} cx={x} cy={ly + 5} r={1.4} fill={BROWN} />)}
                                <Dropdown y={ly - 7.7} text={yearLabel(extYear(e))} flash={extFlash(e)} />
                            </g>
                        )
                    })}
                    {/* Add link */}
                    <g opacity={1 - form}>
                        <text x={21.7} y={linkY} fontSize={11.5} fill={BROWN} style={{ textDecoration: "underline", textUnderlineOffset: 2 }}>Add external pension assets</text>
                    </g>
                    {/* Inline form */}
                    {form > 0.01 && (
                        <g opacity={form}>
                            <text x={21.7} y={contentTop + 22.3} fontSize={11} fill={INK}>Account type</text>
                            <text x={160.3} y={contentTop + 22.3} fontSize={11} fill={INK}>Amount</text>
                            <text x={298} y={contentTop + 22.3} fontSize={11} fill={INK}>Foundation name</text>
                            <Dropdown x={21.7} w={132.3} y={contentTop + 34.3} text={fType} />
                            <rect x={160.3} y={contentTop + 34.3} width={131.5} height={25.3} rx={3} fill="#FFF" stroke={LINE} />
                            <text x={170.8} y={contentTop + 50.9} fontSize={11.5} fill={INK}>{fAmt}</text>
                            <text x={282.5} y={contentTop + 50.5} fontSize={8.5} fill={BROWN} textAnchor="end">CHF</text>
                            <rect x={298} y={contentTop + 34.3} width={221.4} height={25.3} rx={3} fill="#FFF" stroke={LINE} />
                            <text x={308.5} y={contentTop + 50.9} fontSize={11.5} fill={INK}>{fFound}</text>
                            <rect x={21.7} y={contentTop + 71.8} width={65.7} height={28.7} rx={1} fill="#FFF" stroke={LINE} />
                            <text x={54.5} y={contentTop + 90.3} fontSize={11.5} fill={BROWN} textAnchor="middle">Cancel</text>
                            <rect x={98.4} y={contentTop + 71.8} width={52.4} height={28.7} rx={1} fill={ORANGE} />
                            <text x={124.6} y={contentTop + 90.3} fontSize={11.5} fill="#FFF" textAnchor="middle">Add</text>
                        </g>
                    )}

                    {/* Payout chart */}
                    <rect x={21.7} y={chartTop} width={497.7} height={193} fill={PANEL} />
                    {years.map((age) => {
                        const op = colOp(age); if (op <= 0.01) return null
                        const x = colX(age), s = stacks[age]
                        return (
                            <g key={age} opacity={op}>
                                {s.o + s.g < 1 && <rect x={x - 15.85} y={chartTop + 16} width={31.7} height={121.3} fill="none" stroke="#D9CFC2" strokeWidth={0.8} strokeDasharray="3 3" />}
                                {s.o > 0.5 && <rect x={x - 15.85} y={barBase - s.o} width={31.7} height={s.o} fill={ORANGE} />}
                                {s.o > 12 && <text x={x} y={barBase - s.o + 10.6} fontSize={7.6} fill="#FFF" textAnchor="middle">{chf(s.oAmt)}</text>}
                                {s.g > 0.5 && <rect x={x - 15.85} y={barBase - s.o - s.g} width={31.7} height={s.g} fill={GRAY} />}
                                {s.g > 20 && <text x={x} y={barBase - s.o - s.g + 10.6} fontSize={7.6} fill="#FFF" textAnchor="middle">{s.gName}</text>}
                                {s.g > 20 && <text x={x} y={barBase - s.o - s.g + 19.4} fontSize={7.6} fill="#FFF" textAnchor="middle">{chf(s.gAmt)}</text>}
                                <text x={x} y={chartTop + 159.3} fontSize={9.6} fill={BROWN} textAnchor="middle">{age + " Years"}</text>
                                <text x={x} y={chartTop + 171.3} fontSize={9.6} fill={BROWN} textAnchor="middle">{age + 1975}</text>
                            </g>
                        )
                    })}
                    {floating.map((f, i) => (
                        <g key={"f" + i}>
                            <rect x={f.x - 15.85} y={barBase - f.h - f.lift + 3} width={31.7} height={f.h} fill="rgba(33,28,23,0.12)" />
                            <rect x={f.x - 15.85} y={barBase - f.h - f.lift} width={31.7} height={f.h} fill={f.color} />
                            <text x={f.x} y={barBase - f.h - f.lift + 10.6} fontSize={7.6} fill="#FFF" textAnchor="middle">{f.label}</text>
                            {f.label2 && <text x={f.x} y={barBase - f.h - f.lift + 19.4} fontSize={7.6} fill="#FFF" textAnchor="middle">{f.label2}</text>}
                        </g>
                    ))}

                    {/* Footer */}
                    <line x1={0} y1={cardH - 63.3} x2={W} y2={cardH - 63.3} stroke="#EDE7DF" />
                    <rect x={396.7} y={cardH - 46.7} width={56.7} height={29} fill="#FFF" stroke={LINE} />
                    <text x={425} y={cardH - 27.6} fontSize={13} fill={BROWN} textAnchor="middle">Back</text>
                    <rect x={464} y={cardH - 46.7} width={55.4} height={29} fill={ORANGE} />
                    <text x={491.7} y={cardH - 27.6} fontSize={13} fill="#FFF" textAnchor="middle">Next</text>

                    {/* Touch indicator */}
                    {showTouch && touchOp > 0.01 && (
                        <circle cx={touch[0]} cy={touch[1]} r={13 - 2.5 * press} fill={"rgba(33,28,23," + (0.13 + 0.1 * press) + ")"} stroke="rgba(255,255,255,0.9)" strokeWidth={1.3} opacity={touchOp} />
                    )}
                </g>
                {/* Replay hint */}
                {!isCanvas && previewAt < 0 && (
                    <g opacity={kf(t, [[TOTAL - 0.4, 0], [TOTAL, 1]])}>
                        <rect x={pillX - 50} y={pillY - 15} width={100} height={30} rx={15} fill="rgba(33,28,23,0.82)" />
                        <path d={"M" + (pillX - 28.5) + " " + (pillY + 1) + " a6 6 0 1 1 1.8 4.3 M" + (pillX - 29) + " " + (pillY - 4.5) + " v5.2 h5.2"} fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={pillX - 15.5} y={pillY + 4.5} fontSize={13} fontWeight={500} fill="#FFF">Replay</text>
                    </g>
                )}
                {/* 4px border around the card */}
                <rect x={5.5 - 2 * u} y={5.5 - 2 * u} width={530 + 4 * u} height={cardH - 11 + 4 * u} rx={13 + 2 * u} fill="none" stroke="#E6E3DF" strokeWidth={4} vectorEffect="non-scaling-stroke" />
            </svg>
        </div>
    )
}
