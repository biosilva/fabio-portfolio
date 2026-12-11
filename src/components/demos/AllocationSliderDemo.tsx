import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion"
import { RenderTarget } from "./framer-shim"

interface Props {
    assetClass: string
    startValue: number
    firstStop: number
    endValue: number
    accent: string
    fontFamily: string
    replay: boolean
    showTouch: boolean
    previewAt: number
    style?: React.CSSProperties
}

// Dimmed slices of the other asset classes in the donut (USA, Asia Pacific Ex Japan, Emerging Markets: 1% each)
const OTHERS = [
    { share: 1 / 3, color: "#DBA980" },
    { share: 1 / 3, color: "#BC9A80" },
    { share: 1 / 3, color: "#9D8C80" },
]
const INK = "#211C17"
const MUTED = "#A6A4A2"
const BROWN = "#685945"
const GREEN = "#1FA34A"
const BEIGE = "#E0D5C7"
const LINE = "#E0D5C7"
const SELECTED = "#F6F0EA"
const TRACK_X0 = 68
const TRACK_X1 = 316
const TOTAL = 11.2

// App font: DIN Next LT Pro Regular + Medium, subset to Latin and hosted in this project
const FONT_CSS =
    '@font-face{font-family:"DIN Next TW";src:url(/fonts/din-next-tw-400.woff2) format("woff2");font-weight:400;font-style:normal;font-display:block}' +
    '@font-face{font-family:"DIN Next TW";src:url(/fonts/din-next-tw-500.woff2) format("woff2");font-weight:500;font-style:normal;font-display:block}'

const ROWS = [
    { name: "Switzerland", factual: "0%", target: "0%", color: "#F1C6A3", chevron: true, muted: true, info: 150 },
    { name: "Europe", factual: "18%", target: "97%", color: "#DE8218", chevron: true, muted: false, info: 117 },
    { name: "UK", factual: "0%", target: "0%", color: "#DBB799", chevron: false, muted: true, info: 88 },
    { name: "USA", factual: "56%", target: "1%", color: "#B75300", chevron: true, muted: false, info: 98 },
    { name: "Japan", factual: "0%", target: "0%", color: "#D4B399", chevron: false, muted: true, info: 110 },
    { name: "Asia Pacific Ex Japan", factual: "14%", target: "1%", color: "#7A3501", chevron: false, muted: false, info: 212 },
    { name: "Emerging Markets", factual: "12%", target: "1%", color: "#3B1A00", chevron: false, muted: false, info: 194 },
]

// Tab bar icons cut from the app screenshot (2x)
const TAB_ICONS = [{"x":29,"y":743.5,"w":24.5,"h":18,"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADEAAAAkCAYAAAAgh9I0AAAEE0lEQVR42tVYPXMSURQ9ISl0JhPARjPjDJtOK4N/AGKVDiitdlNpF+iszFJpFddKrULKNBE7O+APBOjssnTpgC5WWnjezJ3nfcsyAZLsDLPLvt23595z7sd7aztPH2OFxxGACMB0kZNmVmjALoAQwJ4yVgLQuQ9GHPLsKex07wsTAc9Zy4CQ1627bsQLcW3iwRcGxABO77oROXHd51kaUE54t3BXjIjFucdA9vi/BmBkPZ+l1MZChs5jY0VGTHjuCkkF/G8bUKcBubSxsmwmCgQ0Jbi6wo6dqT4JA0LFyP+OtSUXuwsAawCKIpgjK0ZaNM4DMBD3u46aslImjgi+QI37BJxTUm8bwJAsGAOqaT+0LCYKllzKVky46khMw6N5PraswLbBVgA0GeA55dkW2Zgye916nfCV1qJGgAPrfoO6jwEcADgBcMwUjNuU04UIZCRIqkHZHPNaYzNIk50ySo7uWP3NvO1F0TFWoVQmBJhkgDH6exos6/mtTZlNPlIKP9N4QDleA9h3jD0D8FWkVQ/AtxnzbQO4nhUnGZFNwgVIqZIwlifTEUFVUs5ZTiuncEHxUJ/RJgSii/VSzqk9l5UyM0ZUrXZgMCf4kuh3Dgh24gDkWy152r7LZ7yOeW/C6/MNBqPM3fOwkqU8AqWNGPKjdl0IRYVOcxiHRspclwAaGaWPOeULfsrWIlAk0+EH6g426qwJcQoWQsXRJv2+BDDKWLSHBB84ANgsTB2yKRLkqYPZQxG0cYIBRpZm4VSkMXtyJbie39q8BvBOsNDmg1dKCiwRwBt2py3+qgrVz3luEoAM0IcAHgA4E9/7w5Q6AfCFsfWLrOaJ7QrAb1fFvmTRGYuKalrhjjDQLk6xVYk9R4o0ySKnjPUSkoWpJ2MAj2al2BbBVhwaNsHatOj3uGbOE5AmrZaQhjaWFZnnBMC5cKYnakxhlhFN6ruYEAPv6clAKWLflVQtDW0D+CHWC3IsFPoO2CzmElLtXF2smWgswLZIf9fBVk8BamRjmOwrBbKUUFuMVKeU8yV/F2TNt7vYE+HpGMAOH6ylXOA0OMfAER9FOsWOjxj/tjnLZM1mYNexLp8AaNpMfLa8m1VeDB1sSMnVHB41sttLKTm5zu4K4F3i8ABE2nrCF/2Py+tJGafPInToWGb2Cayq9FlmjVHi/Kk6admKm2PIyXfJxBmAt8zr0oiIXtlX2ucc9a91odsAnohMJ5PBPh3W43sf+N3hTVZ2piprXo3ouY6jXQ4J9MhRtU3azlnpdCyypGHa1KPRTZenGhiz3dJ2GFKlzs16JXBIL0uDArG9ucvEYprIMYBXWoc97xq7wKA1AT8Uk/qi/egTfG/GBvHIUanLnNc4oGsZN13lDuCid1HM/m1TDvwFOQ4hdpYksUoAAAAASUVORK5CYII="},{"x":105.5,"y":745.5,"w":18.5,"h":15.5,"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAfCAYAAABgfwTIAAABl0lEQVR42u2YQU7CQBiFP03XKBewsDc0HMBAvYCGE3ACol6A4N7IEcAY13gBhcQ9gQsUvICEE7jw1UwaoO0UEmPmJX8mMy3tm3/e3/yPo5fnpxB4A5b8INK40Nqn1qbAimI4BapAHTgDfKAClHUNwPeMH/iJcRNmIjgCJiKeRqIFXABhyrN/4eXcaaC41nwMDIBhgkgbuAKaNun0Ch5HU9EFejqajo7DGkVJxagqY3vBNlI9oC8xxsIMgEugZPmutQoqkjanKqIbZTpTplaKOfBqrNekmVYG4a6BBxXFJCv7Y4sdz4E7lXLb+JQkq7QJnAD3eQjtQ1Nx1SX19JiXSNFMHRyOlCPlSDlSjpQj5Uj9AWxrXbrqtWN7FQEfhtWyQV1xbnSzpU39/K5+qqwINL/V+KUmLq2bDIGGIshjJmyavLLhYrZh8C81NdXRxLa5pDOPLbZ/oHcvpdGFMQeIPDmWfsoDaiLYkEDzOt+Z7NUMeFcBFdbUPGG1KiLY3kFwrPsHef8YsXUzC8VQBDvK4EpyGGkTVvgG4QBUpUIp4skAAAAASUVORK5CYII="},{"x":178.5,"y":745,"w":17.5,"h":14.5,"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAdCAYAAAAgqdWEAAABpElEQVR42sWW0W3CMBCGPyIGgAVaeK+E1AUIvFetWKB0AdQu0JQswARVAVV9Z4EWFqjEBCQTFHWCvpwlK7ITxzH0JCSjs3V//v/3+Vof72vOHB1gAlwBv8CLSrTPXHwCXGq5/anBlBUvxkD2H0OCGQE3DsVNMQQ2AFEgMBfAkwcQgLFahAKza3B2GBpMBuSeZ5VvgoEB+GrKTkgwW+kbW/HPvK5vQl7tlfzU9f7+T2b0mAN9S25v880pmt4ImFlyiRAwMLET1Szi0n1fLbkcSEuMPnYF8wh8Am9Az1OeWJPpx5eZHvAs6ylw0B+3GvJksj4WfLMHFkDSqhgh1K0wfe1BmFhV7MsNbN5qnfvo+mqX0d4HlkJ/5CCPHhvTxnaFT2YOMk5Lcro8lRE5+MQ31O2hCZiO3JxuQzBx3QPtmj5JNAm7oeSxMVPmk6XQngLX8j+IPCYwZT7JC69wBjwAd4Y5JvbVNXL0SWyhfSMfkUhX9ZKn6Jkqn1QVSIF1EyCKmXsHn7iOnjQFs7PMr3nNaY0QYDJNdxefnBSMrvtUGEnODQTgDxklXBKc7cAGAAAAAElFTkSuQmCC"},{"x":252,"y":743.5,"w":17,"h":18,"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAkCAYAAADsHujfAAABXklEQVR42s3X3UkDQRDA8b9LnkOuAk0DYgdRCxBswUbuTCNCEMsQ04CCFeQqMORd8GVWzLEft+Zm7gZCIAzZH7ezM3tnL88blOICeAU2QJNLdsqIJVCPBfmL8JHFaEDmwCLwexKjAfkEroGvEoxWjRRjtCDFmFkn4QZ4wiZq+W5CEIBz7OIX4xg/amA1Fci2uzV7oB14oUp6SwyxDtXIh3TGobvsPIXQPr6hVh9EWA29LMJy6CURpZBFQa4rQZRAGuC9ZyHvpLW3fRF9IY380VIeeSkmi4i1+BDCh8fcymI5zJX0Jk65oXUR/6mr/SlFlUK08sh3Qx81NwVECDIKolusMYS/EL8NvPa9zLYjSArhJ2ilcNs/2ppVBmESDthOAeK3xne+x0jeIXIbVynWFOYbuJNXBCyO7zqyTZWcmksryGiYWIs3x6QGWAxzkI8ZJIRRa/WzHjn+ND1ozpsfsIdXpgmZf/QAAAAASUVORK5CYII="},{"x":324,"y":745,"w":19,"h":16,"src":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACYAAAAgCAYAAAB+ZAqzAAAA80lEQVR42u2YQQqCQBiFP6O15AmqE0Q30BPUEeYmdoRuoES0rRMYXaDoBnaCwgvUZhYiSiP+TBPMg7cQRvlgnu93DA77HT2UAQoLGuGonAUbD7z/BLyEWFZAJAW2BS5CYGcg9hmTztisoxaWjWsFJAMZcqA0BZsDqcFDlVC2St9jtnos15aQMomAKdhDsK8SG80voSNQAaFrYFF9FNXD/25x0ViXdqzr48x/9ggpBoKmmxmrgKdgdkKpHrsKzL56LRT/sJUTDTt1rcfW2v6tdPIw0kd3fXhpm8M/BbsBG58xWxlb9B22X3pLDCyy9dPEZ0xaH3Q7M+jPLmpDAAAAAElFTkSuQmCC"}]
const TABS = ["Strategy", "Details", "Performance", "Payments", "Blog"]
const TAB_X = [41.5, 114.5, 187.5, 260.5, 333.5]

function ease(x: number) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
// Eased keyframes: pts = [[time, value], ...]
function kf(t: number, pts: number[][]) {
    if (t <= pts[0][0]) return pts[0][1]
    for (let i = 1; i < pts.length; i++) {
        const [t0, v0] = pts[i - 1]
        const [t1, v1] = pts[i]
        if (t <= t1) return t1 === t0 ? v1 : v0 + (v1 - v0) * ease((t - t0) / (t1 - t0))
    }
    return pts[pts.length - 1][1]
}
function pulse(t: number, at: number) {
    const d = Math.abs(t - at)
    return d < 0.18 ? 1 - d / 0.18 : 0
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
    const a = ((deg - 90) * Math.PI) / 180
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}

function ring(cx: number, cy: number, ro: number, ri: number, a0: number, a1: number) {
    if (a1 - a0 <= 0.01) return ""
    if (a1 - a0 >= 359.99) a1 = a0 + 359.99
    const large = a1 - a0 > 180 ? 1 : 0
    const [x0, y0] = polar(cx, cy, ro, a0)
    const [x1, y1] = polar(cx, cy, ro, a1)
    const [x2, y2] = polar(cx, cy, ri, a1)
    const [x3, y3] = polar(cx, cy, ri, a0)
    return "M" + x0 + " " + y0 + " A" + ro + " " + ro + " 0 " + large + " 1 " + x1 + " " + y1 +
        " L" + x2 + " " + y2 + " A" + ri + " " + ri + " 0 " + large + " 0 " + x3 + " " + y3 + " Z"
}

function Donut(p: { cx: number; cy: number; ro: number; ri: number; value: number; accent: string; gap: number }) {
    const slices = [{ v: p.value, color: p.accent }, ...OTHERS.map((o) => ({ v: (100 - p.value) * o.share, color: o.color }))]
    let a = 0
    return (
        <g>
            {slices.map((s, i) => {
                const a0 = a
                a += s.v * 3.6
                return <path key={i} d={ring(p.cx, p.cy, p.ro, p.ri, a0, a)} fill={s.color} stroke="#FFFFFF" strokeWidth={p.gap} strokeLinejoin="round" />
            })}
        </g>
    )
}

function Gauge(p: { cx: number; cy: number; r: number; value: number; id: string }) {
    const ang = (v: number) => -100 + v * 20
    const [w0x, w0y] = polar(p.cx, p.cy, p.r - 2, ang(6.2))
    const [w1x, w1y] = polar(p.cx, p.cy, p.r - 2, ang(9.8))
    const [a0x, a0y] = polar(p.cx, p.cy, p.r, ang(0))
    const [a1x, a1y] = polar(p.cx, p.cy, p.r, ang(10))
    const [tx, ty] = polar(p.cx, p.cy, p.r - 10, ang(p.value))
    const [bx, by] = polar(p.cx, p.cy, p.r - 16, ang(p.value) - 7)
    return (
        <g>
            <defs>
                <linearGradient id={p.id} gradientUnits="userSpaceOnUse" x1={p.cx - p.r} y1={0} x2={p.cx + p.r} y2={0}>
                    <stop offset="0" stopColor="#2A2E38" />
                    <stop offset="0.55" stopColor="#5A5C63" />
                    <stop offset="1" stopColor="#D8D2C8" />
                </linearGradient>
            </defs>
            <path d={"M" + p.cx + " " + p.cy + " L" + w0x + " " + w0y + " A" + (p.r - 2) + " " + (p.r - 2) + " 0 0 1 " + w1x + " " + w1y + " Z"} fill="#EDE6DB" />
            <path d={"M" + a0x + " " + a0y + " A" + p.r + " " + p.r + " 0 1 1 " + a1x + " " + a1y} fill="none" stroke={"url(#" + p.id + ")"} strokeWidth={3.5} strokeLinecap="round" />
            {Array.from({ length: 11 }, (_, i) => {
                const [nx, ny] = polar(p.cx, p.cy, p.r - 11, ang(i))
                return <text key={i} x={nx} y={ny} fontSize={7.5} fill="#3A3A3A" textAnchor="middle" dominantBaseline="central">{i}</text>
            })}
            <line x1={p.cx} y1={p.cy} x2={bx} y2={by} stroke="#6B5844" strokeWidth={2.5} strokeLinecap="round" />
            <line x1={p.cx} y1={p.cy} x2={tx} y2={ty} stroke={GREEN} strokeWidth={3.5} strokeLinecap="round" />
            <circle cx={p.cx} cy={p.cy} r={3} fill={GREEN} />
        </g>
    )
}

// Projected return chart, in screen coordinates (years 1–25 at 11.21px per year)
const YEAR_X = (y: number) => 81.5 + (y - 1) * 11.2083
// Growth factors per year (0–25) read from the True Wealth demo projection
// (Projected return, Europe at 80% within equities). Applied to this portfolio's CHF 10’914.
const START = 10914
const PROJ = [
    { key: "fav", color: "#D6C2AF", dotFrom: 20, f: [1, 1.6695, 2.2144, 2.7285, 3.2792, 3.7844, 4.3322, 4.9755, 5.6658, 6.2878, 7.0252, 7.9072, 8.6838, 9.5498, 10.529, 11.6021, 12.6927, 13.7575, 15.1556, 16.6908, 18.2759, 20.4126, 22.7667, 24.4635, 26.795, 29.6264] },
    { key: "neu", color: "#211C17", dotFrom: 25, f: [1, 1.0946, 1.1935, 1.2956, 1.4209, 1.558, 1.6959, 1.8393, 2.0153, 2.1768, 2.3883, 2.5812, 2.8125, 3.0677, 3.3729, 3.6988, 4.0337, 4.3996, 4.818, 5.271, 5.733, 6.1648, 6.7977, 7.3845, 8.0797, 8.7908] },
    { key: "adv", color: "#9D8873", dotFrom: 20, f: [1, 0.7072, 0.649, 0.6194, 0.6168, 0.6324, 0.6396, 0.6745, 0.717, 0.7509, 0.7993, 0.8471, 0.9039, 0.9779, 1.0474, 1.1566, 1.2641, 1.3611, 1.4774, 1.6021, 1.7142, 1.8721, 2.03, 2.2266, 2.4904, 2.7162] },
]
const Y_MAX = 350000
const valueY = (v: number) => 404 - (v / Y_MAX) * 191.5
const line = (f: number[], from: number, to: number) =>
    f.slice(from, to + 1).map((k, i) => (i === 0 ? "M" : "L") + YEAR_X(from + i).toFixed(2) + " " + valueY(START * k).toFixed(2)).join(" ")
const chf = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "’")
const Y_TICKS = [50000, 100000, 150000, 200000, 250000, 300000, 350000]
const LEGEND = [
    { label: "Favourable market", amount: chf(START * 5925274 / 200000) + " CHF", pct: "+2863%", color: "#D6C2AF", dash: "" },
    { label: "Neutral market", amount: chf(START * 1758167 / 200000) + " CHF", pct: "+779%", color: "#211C17", dash: "" },
    { label: "Adverse market", amount: chf(START * 543246 / 200000) + " CHF", pct: "+172%", color: "#9D8873", dash: "" },
    { label: "Not invested", amount: chf(START) + " CHF", pct: "+0%", color: "#DE8117", dash: "3 2.5" },
]

function InfoIcon(p: { cx: number; cy: number; r: number; color?: string }) {
    const c = p.color || INK
    return (
        <g>
            <circle cx={p.cx} cy={p.cy} r={p.r} fill="none" stroke={c} strokeWidth={1.5} />
            <line x1={p.cx} y1={p.cy - 0.5} x2={p.cx} y2={p.cy + p.r * 0.5} stroke={c} strokeWidth={1.5} strokeLinecap="round" />
            <circle cx={p.cx} cy={p.cy - p.r * 0.45} r={0.85} fill={c} />
        </g>
    )
}

const DEFAULTS: Props = {
    assetClass: "Europe",
    startValue: 97,
    firstStop: 62,
    endValue: 80,
    accent: "#DE8218",
    fontFamily: '"DIN Next TW", "DIN Next LT Pro", "DIN Alternate", system-ui, sans-serif',
    replay: false,
    showTouch: true,
    previewAt: -1,
}

/**
 * Animated True Wealth strategy screen: pick Europe in the equities list, switch to the donut,
 * then move the target allocation slider while the donut slices follow.
 */
export default function AllocationSliderDemo(p: Partial<Props>) {
    const props = { ...DEFAULTS, ...p }
    const { assetClass, startValue, firstStop, endValue, accent, replay, showTouch, previewAt, style } = props
    const fontFamily = props.fontFamily
    const ref = useRef<HTMLDivElement>(null)
    const inView = useInView(ref, { once: !replay, amount: 0.5 })
    const reduce = useReducedMotion()
    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const tv = useMotionValue(0)
    const [t, setT] = useState(0)
    const [run, setRun] = useState(0)
    const restart = () => { if (previewAt < 0 && !isCanvas) setRun((r) => r + 1) }

    useEffect(() => tv.on("change", setT), [])

    // Measure text so icons sit right after the words, whatever font loads
    const meas = useRef<{ [k: string]: SVGTextElement | null }>({})
    const [w, setW] = useState<{ [k: string]: number }>({})
    useEffect(() => {
        let alive = true
        const measure = () => {
            if (!alive) return
            const o: { [k: string]: number } = {}
            for (const k in meas.current) {
                const el = meas.current[k]
                if (el && el.getComputedTextLength) o[k] = el.getComputedTextLength()
            }
            setW(o)
        }
        measure()
        const fs: any = typeof document !== "undefined" ? (document as any).fonts : null
        if (fs && fs.ready) fs.ready.then(measure)
        if (fs && fs.addEventListener) fs.addEventListener("loadingdone", measure)
        return () => { alive = false; if (fs && fs.removeEventListener) fs.removeEventListener("loadingdone", measure) }
    }, [fontFamily])
    const mref = (k: string) => (el: SVGTextElement | null) => { meas.current[k] = el }

    useEffect(() => {
        if (previewAt >= 0) { tv.set(Math.min(previewAt, TOTAL)); return }
        if (isCanvas) { tv.set(0); return }
        if (!inView && run === 0) { if (replay) tv.set(0); return }
        if (reduce) { tv.set(TOTAL); return }
        tv.set(0)
        const a = animate(tv, TOTAL, { duration: TOTAL, ease: "linear" })
        return () => a.stop()
    }, [inView, isCanvas, reduce, replay, previewAt, run])

    // Timeline: 0.8s tap Europe → 2.25s tap donut toggle → 3.85s grab slider → drag → settle
    const sel = kf(t, [[1.05, 0], [1.4, 1]])
    const view = kf(t, [[2.35, 0], [3.0, 1]])
    const value = kf(t, [[4.0, startValue], [5.6, firstStop], [6.2, firstStop], [7.4, endValue]])
    const v = Math.max(0, Math.min(100, value))
    const pct = Math.round(v) + "%"
    // Less of the one equity region: lower risk, better diversification (slight, visible change)
    const shift = Math.max(0, startValue - v)
    // Rates measured in the True Wealth demo: risk falls ~0.028 and diversification rises per point Europe gives up
    const risk = Math.round((8.3 - shift * 0.028) * 10) / 10
    const divers = Math.round(Math.min(9.9, 9.1 + shift * 0.022) * 10) / 10
    const thumbAt = (x: number) => TRACK_X0 + (TRACK_X1 - TRACK_X0) * (x / 100)
    const thumbX = thumbAt(v)
    const touchX = t < 3.7 ? kf(t, [[1.5, 150], [2.1, 309.5], [3.0, 309.5], [3.7, thumbAt(startValue)]]) : t < 7.7 ? thumbX : kf(t, [[7.7, thumbAt(endValue)], [8.35, 187.5]])
    const touchY = kf(t, [[1.5, 283], [2.1, 162], [3.0, 162], [3.7, 699.5], [7.7, 699.5], [8.35, 752]])
    const touchOp = kf(t, [[0.55, 0], [0.8, 1], [8.8, 1], [9.15, 0]])
    const hold = t < 7.55 ? kf(t, [[3.8, 0], [3.95, 1]]) : kf(t, [[7.55, 1], [7.7, 0]])
    const press = Math.max(pulse(t, 1.0), pulse(t, 2.25), pulse(t, 8.55), hold)
    const perf = kf(t, [[8.6, 0], [9.1, 1]])
    const draw = kf(t, [[9.0, 0], [10.4, 1]])
    const boxOp = kf(t, [[9.6, 0], [10.0, 1]])
    const listOp = 1 - kf(t, [[2.35, 0], [2.7, 1]])
    const donutOp = kf(t, [[2.55, 0], [3.0, 1]])
    const dy = 35 * (1 - view)
    const chevX = w.untied ? 18 + w.untied + 7 : 138
    const badgeDX = w.chf ? 18 + w.chf + 9 - 126 : 0
    const ds = 0.9 + 0.1 * view

    return (
        <div ref={ref} onClick={restart} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restart() } }} tabIndex={0} style={{ ...style, position: "relative", overflow: "hidden", cursor: "pointer", outline: "none" }} role="button" aria-label={"Replay animation. " + "Strategy screen: selecting " + assetClass + " in the equities list, switching to the donut chart, moving its target allocation slider and opening the projected return"}>
            <style>{FONT_CSS}</style>
            <svg viewBox="0 0 391 828" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block", fontFamily, fontVariantNumeric: "tabular-nums" }}>
                <defs>
                    <clipPath id="tw-screen"><rect x={0} y={0} width={375} height={812} rx={44} /></clipPath>
                </defs>
                <rect x={0} y={0} width={391} height={828} rx={52} fill="#E7E2DA" />
                <g transform="translate(8 8)" clipPath="url(#tw-screen)">
                    <rect x={0} y={0} width={375} height={812} fill="#FFFFFF" />

                    {/* Status bar */}
                    <text x={36} y={31} fontSize={15.5} fontWeight={500} fill={INK}>9:41</text>
                    <rect x={108} y={-20} width={160} height={52} rx={20} fill="#000" />
                    {[0, 1, 2, 3].map((i) => <rect key={i} x={274 + i * 5} y={27 - (i + 1) * 3} width={3.2} height={(i + 1) * 3 + 4} rx={1} fill={INK} />)}
                    <path d="M300 22 a10 10 0 0 1 16 0 M303 25.5 a6 6 0 0 1 10 0" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
                    <circle cx={308} cy={29} r={1.8} fill={INK} />
                    <rect x={324} y={20} width={24} height={12} rx={3.5} fill="none" stroke={INK} strokeWidth={1.2} />
                    <rect x={326} y={22} width={20} height={8} rx={2} fill={INK} />
                    <rect x={349.5} y={24} width={1.8} height={4} rx={0.9} fill={INK} />

                    {/* Header */}
                    <text ref={mref("untied")} x={18} y={79} fontSize={15.5} fill={BROWN}>Untied investing</text>
                    <path d={"M" + chevX + " 74 l4 4 l4 -4"} fill="none" stroke={BROWN} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                    <text ref={mref("chf")} x={18} y={107} fontSize={19.5} fontWeight={500} fill={INK}>{"CHF 10’914"}</text>
                    <g transform={"translate(" + badgeDX + " 0)"}>
                    <rect x={126} y={91} width={76} height={20} rx={10} fill={GREEN} />
                    <path d="M137 106 l7 -7 M139 99 h5 v5" fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                    <text x={150} y={105.5} fontSize={12.5} fontWeight={500} fill="#FFF">20.27%</text>
                    </g>
                    {[82, 88, 94].map((y) => <line key={y} x1={333} y1={y} x2={349} y2={y} stroke="#111" strokeWidth={2} strokeLinecap="round" />)}
                    <line x1={0} y1={129.5} x2={375} y2={129.5} stroke={LINE} />

                    <g opacity={1 - perf}>
                    {/* Strategy title + view toggle */}
                    <text x={18} y={168} fontSize={18.5} fontWeight={500} fill={INK}>Investment strategy</text>
                    <rect x={201} y={146} width={32} height={32} rx={6} fill={BEIGE} />
                    <InfoIcon cx={217} cy={162} r={7.5} />
                    <rect x={293.5} y={146.5} width={63} height={31} rx={6} fill={SELECTED} stroke={BEIGE} />
                    <path d="M299.5 146.5 h26 v31 h-26 a6 6 0 0 1 -6 -6 v-19 a6 6 0 0 1 6 -6 z" fill={BEIGE} />
                    <circle cx={309.5} cy={162} r={6.5} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="34 7" />
                    {[156, 162, 168].map((y) => (
                        <g key={y}>
                            <circle cx={334.5} cy={y} r={1.1} fill={INK} />
                            <line x1={338} y1={y} x2={349} y2={y} stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
                        </g>
                    ))}

                    {/* List view: equities */}
                    <g opacity={listOp} transform={"translate(0 " + (-8 * view) + ")"}>
                        <path d="M38 210 h-12 M31 205 l-5 5 l5 5" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={46.5} y={215.5} fontSize={15.5} fill={INK}>Equities</text>
                        <text x={257} y={215.5} fontSize={15.5} fill={INK} textAnchor="end">Factual</text>
                        <text x={316.5} y={215.5} fontSize={15.5} fill={INK} textAnchor="end">Target</text>
                        <rect x={18} y={266} width={339} height={36.5} fill={SELECTED} opacity={sel} />
                        {ROWS.map((r, i) => <line key={"l" + i} x1={18} y1={228.5 + i * 37} x2={357} y2={228.5 + i * 37} stroke={LINE} />)}
                        {ROWS.map((r, i) => {
                            const cy = 246 + i * 37
                            const c = r.muted ? MUTED : INK
                            return (
                                <g key={r.name}>
                                    <circle cx={34} cy={cy} r={8} fill={r.color} />
                                    {r.chevron && <path d={"M32.6 " + (cy - 3.6) + " l3.6 3.6 l-3.6 3.6"} fill="none" stroke="#FFF" strokeOpacity={r.muted ? 0.75 : 1} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />}
                                    <text ref={mref("row" + i)} x={58.5} y={cy + 5.5} fontSize={15.5} fill={c}>{r.name}</text>
                                    <InfoIcon cx={w["row" + i] ? 58.5 + w["row" + i] + 10.5 : r.info} cy={cy + 0.5} r={5.5} color={c} />
                                    <text x={257} y={cy + 5.5} fontSize={15.5} fill={c} textAnchor="end">{r.factual}</text>
                                    <text x={316.5} y={cy + 5.5} fontSize={15.5} fill={c} textAnchor="end">{r.target}</text>
                                </g>
                            )
                        })}
                    </g>

                    {/* Donut view */}
                    <g opacity={donutOp} transform={"translate(187.5 322.5) scale(" + ds + ") translate(-187.5 -322.5)"}>
                        <Donut cx={187.5} cy={322.5} ro={129} ri={71.5} value={v} accent={accent} gap={1.6} />
                        <text x={187.5} y={312} fontSize={21} fontWeight={500} fill={INK} textAnchor="middle">{pct}</text>
                        <text x={187.5} y={336} fontSize={13} fill={INK} textAnchor="middle">{assetClass}</text>
                        <InfoIcon cx={187.5} cy={350.5} r={5.5} color={BROWN} />
                    </g>
                    <g opacity={donutOp}>
                        {[247, 287, 327, 367].map((y) => <rect key={y} x={325} y={y} width={32} height={32} rx={5} fill="#E6DED2" />)}
                        <path d="M347 263 h-12 M340 258 l-5 5 l5 5" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M339 298 l5 5 l-5 5" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                        <rect x={335.5} y={341} width={11} height={8.5} rx={1.5} fill="none" stroke={INK} strokeWidth={1.7} />
                        <path d="M337.8 341 v-2.5 a3.2 3.2 0 0 1 6.4 0 v2.5" fill="none" stroke={INK} strokeWidth={1.7} />
                        <path d="M336 378 l10 10 M346 378 l-10 10" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
                    </g>

                    {/* Lower content: sits 35px lower in the list view */}
                    <g transform={"translate(0 " + dy + ")"}>
                        <rect x={18.5} y={476.5} width={41} height={41} rx={6} fill="#FFF" stroke="#DCD3C6" />
                        {[32, 39, 46].map((x) => <circle key={x} cx={x} cy={497} r={1.9} fill={INK} />)}
                        <rect x={76.5} y={476.5} width={280} height={41} rx={6} fill="#FFF" stroke="#DCD3C6" />
                        <path d="M132 493 h12 M140 489.5 l4 3.5 l-4 3.5 M145 501 h-12 M137 497.5 l-4 3.5 l4 3.5" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                        <text x={155} y={502} fontSize={15} fill={INK}>Return to total wealth</text>

                        <text x={18} y={560} fontSize={15} fill={INK}>High risk <tspan fill={GREEN}>{risk.toFixed(1)}</tspan></text>
                        <line x1={84} y1={565} x2={105} y2={565} stroke={GREEN} strokeWidth={1.2} strokeDasharray="1 2" />
                        <text x={18} y={588} fontSize={15} fill={GREEN}>Adequate strategy</text>
                        <Gauge cx={307.5} cy={591} r={48} value={risk} id="tw-g1" />
                        <line x1={18} y1={607.5} x2={357} y2={607.5} stroke={LINE} />
                        <text x={18} y={640} fontSize={15} fill={INK}>Diversification <tspan fill={GREEN}>{divers.toFixed(1)}</tspan></text>
                        <line x1={120} y1={645} x2={141} y2={645} stroke={GREEN} strokeWidth={1.2} strokeDasharray="1 2" />
                        <text x={18} y={663} fontSize={15} fill={GREEN}>Good</text>
                        <Gauge cx={306} cy={670} r={48} value={divers} id="tw-g2" />
                    </g>

                    </g>

                    {/* Performance: projected return (light mode) */}
                    <g opacity={perf}>
                        <text ref={mref("perfTitle")} x={18} y={168} fontSize={18.5} fontWeight={500} fill={INK}>Projected return</text>
                        <path d={"M" + (w.perfTitle ? 18 + w.perfTitle + 12 : 177) + " 157 l4 4 l4 -4"} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        <defs>
                            <clipPath id="tw-draw"><rect x={60} y={200} width={12 + 292 * draw} height={210} /></clipPath>
                        </defs>
                        {Y_TICKS.map((v) => (
                            <g key={v}>
                                <line x1={70} y1={valueY(v)} x2={350.5} y2={valueY(v)} stroke="#ECE6DD" />
                                <text x={61.5} y={valueY(v) + 3} fontSize={8.5} fill="#6E6A66" textAnchor="end">{chf(v)}</text>
                            </g>
                        ))}
                        {[1, 5, 9, 13, 17, 21, 25].map((yr) => (
                            <g key={yr}>
                                <line x1={YEAR_X(yr)} y1={valueY(Y_MAX)} x2={YEAR_X(yr)} y2={404} stroke="#ECE6DD" />
                                <text x={YEAR_X(yr)} y={419} fontSize={8.5} fill="#6E6A66" textAnchor="middle">{yr}</text>
                            </g>
                        ))}
                        <line x1={70} y1={404} x2={350.5} y2={404} stroke="#ECE6DD" />
                        <text x={61.5} y={valueY(START) + 3} fontSize={8.5} fontWeight={500} fill="#DE8117" textAnchor="end">{chf(START)}</text>
                        <g clipPath="url(#tw-draw)">
                            <line x1={YEAR_X(0)} y1={valueY(START)} x2={350.5} y2={valueY(START)} stroke="#DE8117" strokeWidth={1.5} strokeDasharray="4 3" />
                            {PROJ.map((c) => (
                                <g key={c.key}>
                                    <path d={line(c.f, 0, c.dotFrom)} fill="none" stroke={c.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                                    {c.dotFrom < 25 && <path d={line(c.f, c.dotFrom, 25)} fill="none" stroke={c.color} strokeWidth={2} strokeDasharray="0.1 4" strokeLinecap="round" />}
                                </g>
                            ))}
                        </g>
                        <line x1={YEAR_X(25)} y1={valueY(Y_MAX)} x2={YEAR_X(25)} y2={404} stroke="#DE8117" strokeWidth={1.5} opacity={boxOp} />

                        <g opacity={boxOp}>
                            <rect x={18.5} y={448.5} width={338} height={165} rx={6} fill="#FFF" stroke="#DCD3C6" />
                            <text x={34.5} y={479} fontSize={14.5} fontWeight={500} fill={INK}>25 years</text>
                            {LEGEND.map((r, i) => {
                                const cy = 503.5 + i * 28
                                return (
                                    <g key={r.label}>
                                        <line x1={34} y1={cy} x2={54} y2={cy} stroke={r.color} strokeWidth={r.dash ? 1.6 : 2.5} strokeDasharray={r.dash || undefined} strokeLinecap={r.dash ? "butt" : "round"} />
                                        <text x={62} y={cy + 4.5} fontSize={13} fill={INK}>{r.label}</text>
                                        <text x={270.5} y={cy + 4.5} fontSize={13} fill={INK} textAnchor="end">{r.amount}</text>
                                        <text x={340.5} y={cy + 4.5} fontSize={13} fill={INK} textAnchor="end">{r.pct}</text>
                                    </g>
                                )
                            })}
                        </g>
                        <text x={18} y={652} fontSize={14} fill="#6E6A66" opacity={boxOp}>The information displayed above is based on</text>
                    </g>

                    {/* Bottom card: "Select asset class" → target allocation slider */}
                    <rect x={8} y={667} width={359} height={56} rx={8} fill={BEIGE} />
                    <Donut cx={34} cy={695} ro={18} ri={10} value={v} accent={accent} gap={0.8} />
                    <text x={213.5} y={704.5} fontSize={15} fill={BROWN} textAnchor="middle" opacity={1 - sel}>Select asset class</text>
                    <g opacity={sel}>
                        <text x={68} y={687} fontSize={12} fill={BROWN}>{assetClass}</text>
                        <rect x={TRACK_X0} y={697.75} width={TRACK_X1 - TRACK_X0} height={3.5} rx={1.75} fill="#E8E3DE" />
                        <rect x={TRACK_X0} y={697.75} width={Math.max(0, thumbX - TRACK_X0)} height={3.5} rx={1.75} fill="#101928" />
                        <circle cx={thumbX} cy={699.5} r={10} fill={accent} />
                        <text x={331} y={704} fontSize={13} fill={INK}>{pct}</text>
                    </g>

                    {/* Tab bar */}
                    <rect x={0} y={727} width={375} height={85} fill="#FFF" />
                    <defs>
                        <filter id="tw-tint-ink"><feFlood floodColor={INK} /><feComposite in2="SourceAlpha" operator="in" /></filter>
                        <filter id="tw-tint-gray"><feFlood floodColor={MUTED} /><feComposite in2="SourceAlpha" operator="in" /></filter>
                    </defs>
                    {TAB_ICONS.map((ic, i) => {
                        const on = i === 0 ? 1 - perf : i === 2 ? perf : 0
                        return (
                            <g key={i}>
                                {on < 1 && <image href={ic.src} x={ic.x} y={ic.y} width={ic.w} height={ic.h} filter="url(#tw-tint-gray)" opacity={1 - on} />}
                                {on > 0 && <image href={ic.src} x={ic.x} y={ic.y} width={ic.w} height={ic.h} filter="url(#tw-tint-ink)" opacity={on} />}
                            </g>
                        )
                    })}
                    <circle cx={52} cy={742.5} r={3} fill="#DE8218" opacity={perf} />
                    {TABS.map((label, i) => {
                        const on = i === 0 ? 1 - perf : i === 2 ? perf : 0
                        return (
                            <g key={label}>
                                <text x={TAB_X[i]} y={776} fontSize={10} textAnchor="middle" fill={MUTED} opacity={1 - on}>{label}</text>
                                <text x={TAB_X[i]} y={776} fontSize={10} textAnchor="middle" fill={INK} opacity={on}>{label}</text>
                            </g>
                        )
                    })}
                    <rect x={121} y={798} width={134} height={5} rx={2.5} fill="#111" />

                    {/* Replay hint */}
                    {!isCanvas && previewAt < 0 && (
                        <g opacity={kf(t, [[TOTAL - 0.4, 0], [TOTAL, 1]])}>
                            <rect x={137.5} y={276} width={100} height={30} rx={15} fill="rgba(33,28,23,0.82)" />
                            <path d="M159 331 a6 6 0 1 1 1.8 4.3 M158.5 325.5 v5.2 h5.2" fill="none" stroke="#FFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -41)" />
                            <text x={172} y={295.5} fontSize={13} fontWeight={500} fill="#FFF">Replay</text>
                        </g>
                    )}

                    {/* Touch indicator */}
                    {showTouch && touchOp > 0.01 && (
                        <g opacity={touchOp}>
                            <circle cx={touchX} cy={touchY} r={17 - 3 * press} fill={"rgba(33,28,23," + (0.13 + 0.1 * press) + ")"} stroke="rgba(255,255,255,0.9)" strokeWidth={1.5} />
                        </g>
                    )}
                </g>
            </svg>
        </div>
    )
}
