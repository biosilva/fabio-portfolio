// The animation components were first written as Framer code components.
// This tiny shim replaces the bits of the `framer` package they used,
// so they run as plain React on the static site.
export const RenderTarget = {
    canvas: "CANVAS",
    preview: "PREVIEW",
    current: () => "PREVIEW",
}
