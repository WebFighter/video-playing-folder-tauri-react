# Glassmorphism UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign all UI components (except VideoPlayer) to use frosted glass effects with animated gradient orb backgrounds.

**Architecture:** Add CSS variables for glass parameters in `variables.css`, a background orbs component in Layout, then swap each component's solid backgrounds to glass styles referencing those variables. No logic changes — pure visual layer.

**Tech Stack:** Tailwind CSS v4 (arbitrary values + CSS variables), GSAP (orb animations), React

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/styles/variables.css` | Modify | Add `--glass-*` CSS variables for dark/light themes |
| `src/components/Layout/Layout.tsx` | Modify | Add `<BackgroundOrbs>` component + glass nav bar |
| `src/components/CourseCard/CourseCard.tsx` | Modify | Glass card shell, glow progress bar, glass menu |
| `src/pages/CourseLibrary/CourseLibrary.tsx` | Modify | Transparent container |
| `src/components/VideoTree/VideoTree.tsx` | Modify | Glass highlight for current/hover items |
| `src/components/BookmarkPanel/BookmarkPanel.tsx` | Modify | Glass bookmark cards |
| `src/pages/Player/Player.tsx` | Modify | Glass breadcrumb, sidebar, modal |
| `src/pages/Notes/Notes.tsx` | Modify | Glass filter tags, note cards |

---

### Task 1: Add glass CSS variables to variables.css

**Files:**
- Modify: `src/styles/variables.css`

- [ ] **Step 1: Add dark theme glass variables**

Append the following block inside the `:root, [data-theme="dark"]` selector, after the existing `--transition-slow` line:

```css
  /* Glass morphism */
  --glass-bg: rgba(30, 30, 46, 0.4);
  --glass-bg-deep: rgba(17, 17, 27, 0.55);
  --glass-border: rgba(137, 180, 250, 0.15);
  --glass-border-nav: rgba(137, 180, 250, 0.1);
  --glass-shadow: none;
  --glass-blur: blur(20px);
  --glass-blur-deep: blur(24px);
  --glass-progress-bg: rgba(255, 255, 255, 0.06);
  --glass-btn-bg: rgba(137, 180, 250, 0.12);
  --glass-modal-overlay: rgba(0, 0, 0, 0.6);
  --glass-modal-bg: rgba(30, 30, 46, 0.7);
  --glass-input-bg: rgba(17, 17, 27, 0.5);
  --glass-input-border: rgba(255, 255, 255, 0.08);
  --glass-highlight: rgba(137, 180, 250, 0.12);
```

- [ ] **Step 2: Add light theme glass variables**

Append the following block inside the `[data-theme="light"]` selector, after the existing `--shadow-lg` line:

```css
  /* Glass morphism */
  --glass-bg: rgba(220, 224, 232, 0.5);
  --glass-bg-deep: rgba(239, 241, 245, 0.7);
  --glass-border: rgba(114, 135, 253, 0.1);
  --glass-border-nav: rgba(114, 135, 253, 0.12);
  --glass-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  --glass-blur: blur(20px);
  --glass-blur-deep: blur(24px);
  --glass-progress-bg: rgba(76, 79, 105, 0.08);
  --glass-btn-bg: rgba(114, 135, 253, 0.1);
  --glass-modal-overlay: rgba(0, 0, 0, 0.4);
  --glass-modal-bg: rgba(220, 224, 232, 0.7);
  --glass-input-bg: rgba(239, 241, 245, 0.5);
  --glass-input-border: rgba(76, 79, 105, 0.1);
  --glass-highlight: rgba(114, 135, 253, 0.08);
```

- [ ] **Step 3: Commit**

```bash
git add src/styles/variables.css
git commit -m "feat: add glass morphism CSS variables for dark/light themes"
```

---

### Task 2: Add background orbs + glass nav to Layout

**Files:**
- Modify: `src/components/Layout/Layout.tsx`

- [ ] **Step 1: Add BackgroundOrbs component**

Add the following component above the `Layout` function component (after the `NAV_ITEMS` array and before `export default function Layout()`):

```tsx
const ORBS = [
  { color: "var(--color-lavender)", opacity: 0.2, size: 280, x: -40, y: -60, duration: 20 },
  { color: "var(--color-mauve)", opacity: 0.18, size: 300, x: -20, y: -40, duration: 25 },
  { color: "var(--color-green)", opacity: 0.12, size: 180, x: 80, y: 120, duration: 18 },
  { color: "var(--color-yellow)", opacity: 0.1, size: 140, x: 100, y: -80, duration: 22 },
  { color: "var(--color-red)", opacity: 0.08, size: 200, x: -30, y: 50, duration: 23 },
];

function BackgroundOrbs() {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const orbs = containerRef.current?.querySelectorAll("[data-orb]");
    if (!orbs) return;

    orbs.forEach((orb, i) => {
      const config = ORBS[i];
      gsap.to(orb, {
        x: config.x,
        y: config.y,
        duration: config.duration,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    });
  }, { scope: containerRef });

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden -z-0"
      aria-hidden="true"
    >
      {ORBS.map((orb, i) => (
        <div
          key={i}
          data-orb
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            background: `radial-gradient(circle, ${orb.color.startsWith("var(") ? "" : ""}${orb.color}33, transparent 70%)`,
            filter: "blur(40px)",
            opacity: orb.opacity,
            left: ["5%", "60%", "70%", "15%", "45%"][i],
            top: ["10%", "55%", "25%", "70%", "40%"][i],
          }}
        />
      ))}
    </div>
  );
}
```

Note: The `${orb.color}33` pattern won't work with CSS variables. We need a different approach — use `style` with computed opacity via a separate overlay approach. Replace the style block with:

```tsx
      {ORBS.map((orb, i) => (
        <div
          key={i}
          data-orb
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            background: `radial-gradient(circle, ${orb.color}, transparent 70%)`,
            filter: "blur(40px)",
            opacity: orb.opacity,
            left: ["5%", "60%", "70%", "15%", "45%"][i],
            top: ["10%", "55%", "25%", "70%", "40%"][i],
          }}
        />
      ))}
```

This works because Catppuccin color variables resolve to hex values which `radial-gradient` can use with the `opacity` CSS property controlling overall transparency.

- [ ] **Step 2: Add BackgroundOrbs to Layout and convert nav to glass**

Replace the entire return block of the `Layout` component with:

```tsx
  return (
    <div
      className="relative flex flex-col h-screen overflow-hidden bg-[var(--color-base)]"
      data-theme={theme}
    >
      <BackgroundOrbs />
      <header className="relative z-10 flex items-center px-4 h-12 bg-[var(--glass-bg-deep)] border-b border-[var(--glass-border-nav)] shrink-0 gap-4" style={{ backdropFilter: "var(--glass-blur-deep)", WebkitBackdropFilter: "var(--glass-blur-deep)" }}>
        <div
          className="flex items-center gap-2 cursor-pointer shrink-0"
          onClick={() => navigate("/")}
        >
          <span className="text-xl">🎬</span>
          <span className="text-base font-bold text-[var(--color-accent)]">
            周周出品
          </span>
        </div>
        <nav className="flex gap-1 flex-1">
          {navItems.map((item) => {
            const isActive =
              (item.path === "/" && location.pathname === "/") ||
              (item.path !== "/" && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.label}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] text-[13px] transition-[color,background,box-shadow] duration-[var(--transition-fast)] ${
                  isActive
                    ? "text-[var(--color-accent)] bg-[var(--glass-btn-bg)] border border-[var(--glass-border)]"
                    : "text-[var(--color-overlay1)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)] border border-transparent"
                }`}
                onClick={() => navigate(item.path)}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button
          className="flex items-center justify-center w-9 h-9 rounded-[10px] text-[var(--color-overlay1)] transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)] border border-transparent hover:border-[var(--glass-border)]"
          onClick={toggleTheme}
          title={`切换到${theme === "dark" ? "浅色" : "深色"}模式`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main className="relative z-1 flex-1 overflow-hidden" ref={mainRef}>
        <Outlet />
      </main>
    </div>
  );
```

- [ ] **Step 3: Verify dev server renders without errors**

Run: `pnpm tauri dev`

Expected: App loads, background shows 5 colored orbs (faint, blurred), nav bar is semi-transparent. No console errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/Layout/Layout.tsx
git commit -m "feat: add floating background orbs and glass nav bar to Layout"
```

---

### Task 3: Glass CourseCard

**Files:**
- Modify: `src/components/CourseCard/CourseCard.tsx`

- [ ] **Step 1: Replace card shell with glass styling**

Find the card container `div` (the one with `ref={cardRef}`) and replace its className:

Old:
```
"w-60 bg-[var(--color-crust)] rounded-[var(--radius-lg)] overflow-hidden border border-[var(--color-surface0)]"
```

New:
```
"w-60 bg-[var(--glass-bg)] rounded-[16px] overflow-hidden border border-[var(--glass-border)]"
```

Add `style` prop to the same div:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 2: Replace menu dropdown with glass styling**

Find the dropdown menu `div` (the one with `absolute top-full right-0`) and replace its className:

Old:
```
"absolute top-full right-0 bg-[var(--color-crust)] border border-[var(--color-surface0)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] min-w-[140px] z-100 overflow-hidden"
```

New:
```
"absolute top-full right-0 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-[12px] min-w-[140px] z-100 overflow-hidden"
```

Add `style` prop to the same div:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 3: Replace progress bar background**

Find the progress bar container div and replace its className:

Old:
```
"mt-2 h-[3px] bg-[var(--color-surface0)] rounded-sm overflow-hidden"
```

New:
```
"mt-2 h-[3px] bg-[var(--glass-progress-bg)] rounded-sm overflow-hidden"
```

- [ ] **Step 4: Add glow to progress bar fill**

Find the progress bar fill div (with `style={{ width: \`${progress}%\` }}`) and replace its className:

Old:
```
"h-full bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-green)] rounded-sm transition-[width] duration-[var(--transition-normal)]"
```

New:
```
"h-full bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-green)] rounded-sm transition-[width] duration-[var(--transition-normal)] shadow-[0_0_8px_rgba(137,180,250,0.3)]"
```

- [ ] **Step 5: Update GSAP hover to add border glow**

In the `useGSAP` block, update the `handleEnter` and `handleLeave` functions:

Old handleEnter:
```tsx
gsap.to(card, {
  scale: 1.03,
  boxShadow: "var(--shadow-lg)",
  duration: 0.2,
  ease: "power2.out",
});
```

New handleEnter:
```tsx
gsap.to(card, {
  scale: 1.03,
  boxShadow: "0 8px 32px rgba(137, 180, 250, 0.15)",
  borderColor: "rgba(137, 180, 250, 0.3)",
  duration: 0.2,
  ease: "power2.out",
});
```

Old handleLeave:
```tsx
gsap.to(card, {
  scale: 1,
  boxShadow: "none",
  duration: 0.2,
  ease: "power2.out",
});
```

New handleLeave:
```tsx
gsap.to(card, {
  scale: 1,
  boxShadow: "none",
  borderColor: "var(--glass-border)",
  duration: 0.2,
  ease: "power2.out",
});
```

- [ ] **Step 6: Update menu button hover styling**

Find the menu button (`MoreVertical` icon) and replace its className:

Old:
```
"text-[var(--color-overlay0)] p-0.5 rounded-[var(--radius-sm)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
```

New:
```
"text-[var(--color-overlay0)] p-0.5 rounded-[var(--radius-sm)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)]"
```

- [ ] **Step 7: Update rescan button hover styling**

Find the rescan menu button and replace its className:

Old:
```
"flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
```

New:
```
"flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-text)] hover:bg-[var(--glass-highlight)]"
```

- [ ] **Step 8: Update delete button hover styling**

Find the delete menu button and replace its className:

Old:
```
"flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-red)] hover:bg-[rgba(243,139,168,0.1)]"
```

New:
```
"flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--color-red)] hover:bg-[rgba(243,139,168,0.15)]"
```

- [ ] **Step 9: Update continue watching button styling**

Find the "继续观看" button and replace its className:

Old:
```
"flex items-center gap-1 text-[var(--color-yellow)] text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] hover:bg-[rgba(249,226,175,0.1)]"
```

New:
```
"flex items-center gap-1 text-[var(--color-yellow)] text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] hover:bg-[rgba(249,226,175,0.15)]"
```

- [ ] **Step 10: Commit**

```bash
git add src/components/CourseCard/CourseCard.tsx
git commit -m "feat: convert CourseCard to glass morphism style"
```

---

### Task 4: Transparent CourseLibrary container

**Files:**
- Modify: `src/pages/CourseLibrary/CourseLibrary.tsx`

- [ ] **Step 1: Update "add course" button to glass style**

Find the "添加新课程" button and replace its className:

Old:
```
"w-60 min-h-[220px] bg-[var(--color-crust)] border-2 border-dashed border-[var(--color-surface0)] rounded-[var(--radius-lg)] flex flex-col items-center justify-center gap-2 text-[var(--color-overlay0)] transition-[border-color,color] duration-[var(--transition-fast)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
```

New:
```
"w-60 min-h-[220px] bg-[var(--glass-bg)] border-2 border-dashed border-[var(--glass-border)] rounded-[16px] flex flex-col items-center justify-center gap-2 text-[var(--color-overlay0)] transition-[border-color,color] duration-[var(--transition-fast)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
```

Add `style` prop to the button:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/CourseLibrary/CourseLibrary.tsx
git commit -m "feat: convert CourseLibrary add button to glass style"
```

---

### Task 5: Glass VideoTree highlights

**Files:**
- Modify: `src/components/VideoTree/VideoTree.tsx`

- [ ] **Step 1: Update folder button hover**

Find the folder toggle button (the one with `ChevronDown`/`ChevronRight`) and replace its className:

Old:
```
"flex items-center gap-1 w-full py-1.5 px-2 text-[11px] text-[var(--color-overlay1)] font-semibold hover:bg-[var(--color-surface0)]"
```

New:
```
"flex items-center gap-1 w-full py-1.5 px-2 text-[11px] text-[var(--color-overlay1)] font-semibold hover:bg-[var(--glass-bg)]"
```

- [ ] **Step 2: Update current video highlight**

Find the video item button with the conditional `isCurrent` className and replace the entire className template:

Old:
```
`flex items-center gap-1.5 w-full py-[5px] px-2 pl-6 text-[11px] rounded-[var(--radius-sm)] transition-[background] duration-[var(--transition-fast)] ${
  isCurrent
    ? "bg-[var(--color-surface0)] border-l-[3px] border-l-[var(--color-yellow)] pl-[21px]"
    : "text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
}`
```

New:
```
`flex items-center gap-1.5 w-full py-[5px] px-2 pl-6 text-[11px] rounded-[8px] transition-[background,border-color] duration-[var(--transition-fast)] ${
  isCurrent
    ? "bg-[var(--glass-highlight)] border border-[var(--glass-border)] pl-[21px]"
    : "text-[var(--color-text)] hover:bg-[var(--glass-bg)]"
}`
```

- [ ] **Step 3: Commit**

```bash
git add src/components/VideoTree/VideoTree.tsx
git commit -m "feat: convert VideoTree highlights to glass style"
```

---

### Task 6: Glass BookmarkPanel

**Files:**
- Modify: `src/components/BookmarkPanel/BookmarkPanel.tsx`

- [ ] **Step 1: Update bookmark card styling**

Find the bookmark card div (with `key={bm.id}`) and replace its className:

Old:
```
"group bg-[var(--color-surface0)] rounded-[var(--radius-md)] p-2 border-l-[3px] border-l-[var(--color-accent)]"
```

New:
```
"group bg-[var(--glass-bg)] rounded-[10px] p-2 border-l-[3px] border-l-[var(--color-accent)] border border-[var(--glass-border)]"
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/BookmarkPanel/BookmarkPanel.tsx
git commit -m "feat: convert BookmarkPanel cards to glass style"
```

---

### Task 7: Glass Player page (breadcrumb, sidebar, modal)

**Files:**
- Modify: `src/pages/Player/Player.tsx`

- [ ] **Step 1: Update breadcrumb bar to glass**

Find the breadcrumb bar div and replace its className:

Old:
```
"flex items-center gap-2 px-4 py-2 bg-[var(--color-crust)] border-b border-[var(--color-surface0)] text-xs shrink-0"
```

New:
```
"relative z-10 flex items-center gap-2 px-4 py-2 bg-[var(--glass-bg-deep)] border-b border-[var(--glass-border-nav)] text-xs shrink-0"
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 2: Update sidebar to glass**

Find the sidebar container div (with the `relative bg-[var(--color-mantle)]` className) and replace its className:

Old:
```
`relative bg-[var(--color-mantle)] border-l border-[var(--color-surface0)] flex flex-col shrink-0 overflow-hidden transition-[width] duration-[var(--transition-normal)] ${
  sidebarOpen ? "w-[260px]" : "w-9"
}`
```

New:
```
`relative z-10 bg-[var(--glass-bg-deep)] border-l border-[var(--glass-border-nav)] flex flex-col shrink-0 overflow-hidden transition-[width] duration-[var(--transition-normal)] ${
  sidebarOpen ? "w-[260px]" : "w-9"
}`
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 3: Update sidebar tab header border**

Find the sidebar tab header div (with `flex border-b`) and replace its className:

Old:
```
"flex border-b border-[var(--color-surface0)]"
```

New:
```
"flex border-b border-[var(--glass-border-nav)]"
```

- [ ] **Step 4: Update sidebar toggle button**

Find the sidebar toggle button (with `PanelRightClose`/`PanelRightOpen`) and replace its className:

Old:
```
"absolute top-1/2 -left-[14px] -translate-y-1/2 w-7 h-7 bg-[var(--color-crust)] border border-[var(--color-surface0)] rounded-[var(--radius-md)] flex items-center justify-center text-[var(--color-overlay1)] z-10 transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface0)]"
```

New:
```
"absolute top-1/2 -left-[14px] -translate-y-1/2 w-7 h-7 bg-[var(--glass-bg-deep)] border border-[var(--glass-border)] rounded-[var(--radius-md)] flex items-center justify-center text-[var(--color-overlay1)] z-10 transition-[color,background] duration-[var(--transition-fast)] hover:text-[var(--color-text)] hover:bg-[var(--glass-bg)]"
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 5: Update modal overlay**

Find the modal overlay div (with `fixed inset-0 bg-black/60`) and replace its className:

Old:
```
"fixed inset-0 bg-black/60 flex items-center justify-center z-[1000]"
```

New:
```
"fixed inset-0 flex items-center justify-center z-[1000]"
```

Add `style` prop:
```tsx
style={{ backgroundColor: "var(--glass-modal-overlay)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
```

- [ ] **Step 6: Update modal content to glass**

Find the modal content div (with `ref={modalRef}`) and replace its className:

Old:
```
"bg-[var(--color-crust)] rounded-[var(--radius-lg)] p-5 w-[360px] max-w-[90%]"
```

New:
```
"bg-[var(--glass-modal-bg)] rounded-[16px] p-5 w-[360px] max-w-[90%] border border-[var(--glass-border)]"
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur-deep)", WebkitBackdropFilter: "var(--glass-blur-deep)" }}
```

- [ ] **Step 7: Update modal textarea to glass input**

Find the textarea element and replace its className:

Old:
```
"w-full px-3 py-2 bg-[var(--color-surface0)] border border-[var(--color-surface1)] rounded-[var(--radius-md)] text-[var(--color-text)] resize-y box-border focus:outline-none focus:border-[var(--color-accent)]"
```

New:
```
"w-full px-3 py-2 bg-[var(--glass-input-bg)] border border-[var(--glass-input-border)] rounded-[10px] text-[var(--color-text)] resize-y box-border focus:outline-none focus:border-[var(--color-accent)]"
```

- [ ] **Step 8: Update cancel button to glass**

Find the cancel button and replace its className:

Old:
```
"px-4 py-1.5 rounded-[var(--radius-md)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface0)]"
```

New:
```
"px-4 py-1.5 rounded-[10px] text-[var(--color-subtext0)] border border-[var(--glass-border)] hover:bg-[var(--glass-bg)]"
```

- [ ] **Step 9: Update confirm button to gradient accent**

Find the confirm button and replace its className:

Old:
```
"px-4 py-1.5 rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[var(--color-base)] font-semibold hover:bg-[var(--color-accent-hover)]"
```

New:
```
"px-4 py-1.5 rounded-[10px] bg-gradient-to-r from-[var(--color-accent)] to-[var(--color-accent-hover)] text-[var(--color-base)] font-semibold hover:opacity-90"
```

- [ ] **Step 10: Commit**

```bash
git add src/pages/Player/Player.tsx
git commit -m "feat: convert Player breadcrumb, sidebar, and modal to glass style"
```

---

### Task 8: Glass Notes page

**Files:**
- Modify: `src/pages/Notes/Notes.tsx`

- [ ] **Step 1: Update filter bar border**

Find the filter bar container div and replace its className:

Old:
```
"flex gap-1.5 px-4 py-3 border-b border-[var(--color-surface0)] flex-wrap shrink-0"
```

New:
```
"flex gap-1.5 px-4 py-3 border-b border-[var(--glass-border-nav)] flex-wrap shrink-0"
```

- [ ] **Step 2: Update active filter button**

Find the active state of the "全部课程" filter button (the one with `filter === "all"`) and replace its className:

Old:
```
"px-3.5 py-1 rounded-2xl text-xs transition-[background,color] duration-[var(--transition-fast)]"
```

New (keep the same outer class, only change the inner conditional):

Replace the full conditional className for both the "全部课程" and per-course filter buttons:

Old active:
```
"bg-[var(--color-accent)] text-[var(--color-base)] hover:bg-[var(--color-accent-hover)]"
```

New active:
```
"bg-[var(--glass-btn-bg)] text-[var(--color-accent)] border border-[var(--glass-border)]"
```

Old inactive:
```
"bg-[var(--color-surface0)] text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
```

New inactive:
```
"bg-[var(--glass-bg)] text-[var(--color-text)] border border-transparent hover:border-[var(--glass-border)]"
```

Apply this to both filter buttons (the "全部课程" and the per-course buttons).

- [ ] **Step 3: Update note card styling**

Find the note card div (with `key={item.bookmark.id}`) and replace its className:

Old:
```
"bg-[var(--color-crust)] rounded-[var(--radius-md)] p-3 border-l-[3px] border-l-[var(--color-accent)]"
```

New:
```
"bg-[var(--glass-bg)] rounded-[12px] p-3 border-l-[3px] border-l-[var(--color-accent)] border border-[var(--glass-border)]"
```

Add `style` prop:
```tsx
style={{ backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)" }}
```

- [ ] **Step 4: Commit**

```bash
git add src/pages/Notes/Notes.tsx
git commit -m "feat: convert Notes page filter tags and cards to glass style"
```

---

### Task 9: Final visual verification

- [ ] **Step 1: Start the app**

Run: `pnpm tauri dev`

- [ ] **Step 2: Verify dark theme**

Check all pages in dark theme:
- Course library: glass cards, orb background visible, glowing progress bars
- Player page: glass breadcrumb, glass sidebar, glass bookmark cards
- Notes page: glass filter buttons, glass note cards

- [ ] **Step 3: Verify light theme**

Click the theme toggle (☀️/🌙) and re-check all pages:
- Glass effects should be lighter, with subtle box-shadows
- Orbs should be slightly softer

- [ ] **Step 4: Fix any visual issues found**

Address any rendering problems (e.g., missing backdrop-filter, z-index conflicts).

- [ ] **Step 5: Final commit if fixes were needed**

```bash
git add -A
git commit -m "fix: glassmorphism visual polish"
```
