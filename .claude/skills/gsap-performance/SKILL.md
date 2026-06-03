---
name: gsap-performance
description: Official GSAP skill for performance — prefer transforms, avoid layout thrashing, will-change, batching. Use when optimizing GSAP animations, reducing jank, or when the user asks about animation performance, FPS, or smooth 60fps.
license: MIT
---
# GSAP Performance
## When to Use This Skill
Apply when optimizing GSAP animations for smooth 60fps, reducing layout/paint cost, or when the user asks about performance, jank, or best practices for fast animations.
**Related skills:** Build animations with **gsap-core** (transforms, autoAlpha) and **gsap-timeline**; for ScrollTrigger performance see **gsap-scrolltrigger**.

## Prefer Transform and Opacity
Animating **transform** (`x`, `y`, `scaleX`, `scaleY`, `rotation`, `rotationX`, `rotationY`, `skewX`, `skewY`) and **opacity** keeps work on the compositor and avoids layout and most paint.
- ✅ Prefer: **x**, **y**, **scale**, **rotation**, **opacity**.
- ❌ Avoid when possible: **width**, **height**, **top**, **left**, **margin**, **padding** (they trigger layout and can cause jank).

## will-change
Use **will-change** in CSS on elements that will animate:
```css
will-change: transform;
```

## Batch Reads and Writes
GSAP batches updates internally. When mixing GSAP with direct DOM reads/writes, avoid interleaving reads and writes that cause repeated layout thrashing.

## Many Elements (Stagger, Lists)
- Use **stagger** instead of many separate tweens with manual delays.
- For long lists, consider **virtualization** or animating only visible items.
- Reuse timelines where possible; avoid creating new timelines every frame.

## Frequently updated properties (e.g. mouse followers)
Prefer **gsap.quickTo()** for properties that are updated often:
```javascript
let xTo = gsap.quickTo("#id", "x", { duration: 0.4, ease: "power3" }),
    yTo = gsap.quickTo("#id", "y", { duration: 0.4, ease: "power3" });
document.querySelector("#container").addEventListener("mousemove", (e) => {
  xTo(e.pageX);
  yTo(e.pageY);
});
```

## ScrollTrigger and Performance
- **pin: true** promotes the pinned element; pin only what's needed.
- **scrub** with a small value (e.g. `scrub: 1`) can reduce work during scroll.
- Call **ScrollTrigger.refresh()** only when layout actually changes.

## Best practices
- ✅ Animate **transform** and **opacity**; use **will-change** only on elements that animate.
- ✅ Use **stagger** instead of many separate tweens with manual delays.
- ✅ Use **gsap.quickTo()** for frequently updated properties.
- ✅ Clean up or kill off-screen animations.

## Do Not
- ❌ Animate **width**/ **height**/ **top**/ **left** for movement when **x**/ **y**/ **scale** can achieve the same look.
- ❌ Set **will-change** or **force3D** on every element "just in case".
- ❌ Create hundreds of overlapping tweens or ScrollTriggers without testing on low-end devices.
- ❌ Ignore cleanup; stray tweens and ScrollTriggers keep running and can hurt performance.
