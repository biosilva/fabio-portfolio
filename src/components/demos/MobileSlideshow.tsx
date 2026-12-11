import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"

type Img = { src: string; srcSet?: string; alt?: string } | undefined

interface Props {
    source: "images" | "split" | "regions"
    images: Img[]
    image: Img
    regions: string[]
    columns: number
    sliceRatio: number
    imageHeight: number
    loop: boolean
    fill: string
    border: string
    accent: string
    padding: number
    label: string
    caption: string
    captions: string[]
    captionColor: string
    style?: React.CSSProperties
}

function useNatural(src?: string) {
    const [size, setSize] = useState<{ w: number; h: number } | null>(null)
    useEffect(() => {
        if (!src) return
        const i = new Image()
        i.onload = () => setSize({ w: i.naturalWidth, h: i.naturalHeight })
        i.src = src
    }, [src])
    return size
}

function Chevron({ dir }: { dir: 1 | -1 }) {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d={dir > 0 ? "M7 4l5 5-5 5" : "M11 4L6 9l5 5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

const defaults: Partial<Props> = {
    source: "images", images: [], regions: [], columns: 3, sliceRatio: 0.4618, imageHeight: 460, loop: false,
    fill: "var(--background)", border: "var(--line)", accent: "#FFFFFF", padding: 20, label: "Screens", caption: "", captions: [], captionColor: "var(--text-secondary)",
}

/**
 * Slideshow for several images, made for phone layouts. Prev/next arrows, dots and swipe.
 * Source can be separate images, or one wide image split into equal screens (e.g. 3 phones side by side),
 * or crop regions of one image.
 */
export default function MobileSlideshow(p: Partial<Props>) {
    const props = { ...defaults, ...p } as Props
    const { source, images, image, regions, columns, sliceRatio, imageHeight, loop, fill, border, accent, padding, label, caption, captions, captionColor, style } = props
    const [index, setIndex] = useState(0)
    const nat = useNatural(source !== "images" ? image?.src : undefined)
    const boxes = (regions || []).map((r) => (r || "").split(/[ ,]+/).map(Number)).filter((b) => b.length === 4 && b.every((n) => !isNaN(n)))
    const start = useRef<{ x: number; y: number } | null>(null)
    const uid = React.useId().replace(/:/g, "")

    const list = source === "split" ? Array.from({ length: Math.max(1, columns) }, () => image)
        : source === "regions" ? boxes.map(() => image)
        : (images || []).filter(Boolean)
    const count = list.length
    const i = Math.min(index, Math.max(0, count - 1))
    const go = (d: number) => {
        if (count < 2) return
        let n = i + d
        if (loop) n = (n + count) % count
        setIndex(Math.max(0, Math.min(count - 1, n)))
    }
    const capText = (captions && captions[i]) || caption
    const canPrev = loop ? count > 1 : i > 0
    const canNext = loop ? count > 1 : i < count - 1

    const renderSlide = (img: Img, k: number) => {
        if (!img) return <div style={{ width: "60%", height: imageHeight, background: "rgba(255,255,255,0.06)" }} />
        if (source === "regions") {
            const b = boxes[k]
            if (!nat || !b) return <div style={{ height: imageHeight }} />
            return (
                <svg viewBox={b.join(" ")} width="100%" height={imageHeight} preserveAspectRatio="xMidYMid meet" role="img"
                    aria-label={(img.alt || label) + ", part " + (k + 1) + " of " + boxes.length} style={{ display: "block", userSelect: "none" }}>
                    <defs><clipPath id={"ms" + uid + "r" + k}><rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} /></clipPath></defs>
                    <image href={img.src} x={0} y={0} width={nat.w} height={nat.h} clipPath={"url(#ms" + uid + "r" + k + ")"} />
                </svg>
            )
        }
        if (source === "split") {
            if (!nat) return <div style={{ height: imageHeight }} />
            const n = Math.max(1, columns)
            const sliceW = nat.h * sliceRatio
            const gap = n > 1 ? (nat.w - n * sliceW) / (n - 1) : 0
            const scale = imageHeight / nat.h
            return (
                <div role="img" aria-label={(img.alt || label) + ", screen " + (k + 1) + " of " + n}
                    style={{ width: sliceW * scale, height: imageHeight, overflow: "hidden", position: "relative", flexShrink: 0 }}>
                    <img src={img.src} alt="" draggable={false}
                        style={{ position: "absolute", top: 0, left: -k * (sliceW + gap) * scale, height: imageHeight, width: nat.w * scale, maxWidth: "none", userSelect: "none" }} />
                </div>
            )
        }
        return <img src={img.src} srcSet={img.srcSet} alt={img.alt || label + ", image " + (k + 1)} draggable={false}
            style={{ height: imageHeight, maxWidth: "100%", objectFit: "contain", display: "block", userSelect: "none" }} />
    }

    const btn = (d: 1 | -1, enabled: boolean) => (
        <button type="button" onClick={() => go(d)} disabled={!enabled} aria-label={d > 0 ? "Next image" : "Previous image"}
            style={{ width: 44, height: 44, borderRadius: 22, border: "1px solid " + border, background: "transparent", color: accent,
                display: "flex", alignItems: "center", justifyContent: "center", padding: 0, cursor: enabled ? "pointer" : "default",
                opacity: enabled ? 1 : 0.3, transition: "opacity 0.2s", WebkitTapHighlightColor: "transparent" }}>
            <Chevron dir={d} />
        </button>
    )

    return (
        <div role="region" aria-roledescription="carousel" aria-label={label}
            onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1) }}
            style={{ ...style, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", border: "1px solid " + border, background: fill, overflow: "hidden", boxSizing: "border-box" }}>
            <div
                onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY } }}
                onPointerUp={(e) => {
                    const s = start.current; start.current = null
                    if (!s) return
                    const dx = e.clientX - s.x, dy = e.clientY - s.y
                    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
                }}
                style={{ overflow: "hidden", paddingTop: padding, touchAction: "pan-y" }}>
                <motion.div animate={{ x: -i * 100 + "%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }} style={{ display: "flex" }}>
                    {list.map((img, k) => (
                        <div key={k} aria-hidden={k !== i} style={{ flex: "0 0 100%", display: "flex", justifyContent: "center", alignItems: "center", height: imageHeight, padding: "0 " + padding + "px", boxSizing: "border-box" }}>
                            {renderSlide(img, k)}
                        </div>
                    ))}
                </motion.div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px " + padding + "px " + padding + "px" }}>
                {btn(-1, canPrev)}
                <div style={{ display: "flex", gap: 8 }} aria-live="polite" aria-label={"Image " + (i + 1) + " of " + count}>
                    {list.map((_, k) => (
                        <button key={k} type="button" onClick={() => setIndex(k)} aria-label={"Show image " + (k + 1)} aria-current={k === i}
                            style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, border: "none", padding: 0, background: accent, opacity: k === i ? 1 : 0.35, transition: "all 0.25s", cursor: "pointer" }} />
                    ))}
                </div>
                {btn(1, canNext)}
            </div>
            </div>
            {capText ? (
                <p className="caption" style={{ margin: 0, maxWidth: 640, color: captionColor }} aria-live="polite">{capText}</p>
            ) : null}
        </div>
    )
}
