# NoteAI — Animated Video + Dark Premium UI + PPT Style Picker
**Date:** 2026-03-05
**Status:** Approved

---

## Overview

Three interconnected upgrades:
1. **Animated Video Creator** — Canvas-based animated slideshow player with TTS narration and `.webm` download
2. **Dark Premium UI** — Full app-wide dark theme overhaul (deep space navy + neon indigo)
3. **PPT Style Picker** — 5 pre-built slide themes selectable before PPT generation

---

## Feature 1: Animated Video Creator

### Architecture
- **No new API route needed** — reuses `/api/notebooks/[id]/ppt` to get slide content
- New component: `src/components/AnimatedVideoPlayer.tsx`
- New page: `src/app/(dashboard)/notebooks/[id]/video/page.tsx`
- New toolbar button: `🎬 Create Video` in `NotebookChat.tsx`

### Canvas Animation Sequence (per slide)
```
[0.0s] Background gradient renders (navy → deep purple)
[0.3s] Slide number badge fades in (top-left corner)
[0.4s] Title: typewriter effect (letter by letter, ~40ms each)
[0.9s] Divider line draws left→right with indigo glow
[1.1s] Bullet 1 flies in from left
[1.3s] Bullet 2 flies in from left (staggered +200ms each)
[...continues for all bullets]
[configurable hold] Pause on slide
[auto] Wipe transition (left-slide) to next slide
```

### Canvas Drawing Specs
```
Canvas size:      1280 × 720 (720p)
Background:       Linear gradient #0F0F23 → #1A0A2E
Title font:       bold 42px system-ui (white #F1F5F9)
Bullet font:      24px system-ui (light gray #CBD5E1)
Accent line:      4px, indigo #6366F1, with glow shadow
Slide number:     16px, #6366F1 pill badge
Bullet dots:      8px circles, violet #8B5CF6
Transition:       horizontal slide wipe (canvas pixel shift)
```

### TTS Narration
- Uses `window.speechSynthesis` (browser built-in, free)
- Language auto-detect: Hindi notes → `hi-IN`, English → `en-US`
- Reads slide title + all bullets per slide
- Toggle ON/OFF button

### Controls UI
```
[▶ Play] [⏸ Pause]  [← Prev]  [1/8]  [Next →]
[🔊 Narration]  [⚡ Speed: 5s | 8s | 12s]  [⛶ Fullscreen]
[🔴 Record Video]  →  on stop: [⬇ Download .webm]
```

### Video Recording
```javascript
const stream = canvasEl.captureStream(25)
const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
recorder.ondataavailable → chunks.push(e.data)
recorder.onstop → Blob(['video/webm']) → URL.createObjectURL → download
```

---

## Feature 2: Dark Premium UI

### Design Tokens
```css
--bg-base:       #0F0F23   /* main app background */
--bg-surface:    #1A1A35   /* card/panel backgrounds */
--bg-elevated:   #252545   /* hover, elevated cards */
--border:        rgba(99,102,241,0.15)  /* subtle indigo glow border */
--text-primary:  #F1F5F9   /* near-white */
--text-muted:    #94A3B8   /* slate gray */
--accent:        #6366F1   /* indigo */
--accent-2:      #8B5CF6   /* violet */
--success:       #10B981   /* emerald */
```

### Files to Update

#### `src/app/globals.css`
- Body background → `--bg-base`
- Scrollbar → dark with indigo thumb
- Selection color → indigo highlight

#### `src/components/Sidebar.tsx`
- Background: `#0F0F23`
- Notebook cards: `#1A1A35` with `rgba(99,102,241,0.15)` border
- Active state: indigo→violet left border + `#252545` bg
- Text: `#F1F5F9` / `#94A3B8`
- "New Notebook" button: indigo gradient

#### `src/components/NotebookChat.tsx`
- Header: `#0F0F23` with bottom border `rgba(99,102,241,0.2)`
- Feature toolbar: each button has unique gradient (see below)
- Chat area bg: `#111132`
- User bubble: indigo gradient (`#4F46E5 → #7C3AED`)
- AI bubble: `#1A1A35` glass with `rgba(99,102,241,0.15)` border
- Input area: `#1A1A35` bg, `#6366F1` focus ring

#### Feature Toolbar Button Colors (individual gradients)
```
📊 PPT         #3B82F6 → #6366F1  (blue → indigo)
🧠 Mind Map    #10B981 → #059669  (emerald → green)
✍️ Handwriting #F59E0B → #EF4444  (amber → red)
📝 PYQ Solver  #EC4899 → #8B5CF6  (pink → violet)
🎬 Video       #8B5CF6 → #6366F1  (violet → indigo)
```
All buttons: white text, `text-xs font-semibold`, rounded-xl, px-3 py-1.5

#### All Feature Pages (ppt, mindmap, ocr, pyq, video)
- Page bg: `#0F0F23`
- Card bg: `#1A1A35` with subtle border
- Headings: white
- Inputs: `#252545` bg, `#6366F1` focus ring, white text
- Buttons: gradient with glow on hover (`box-shadow: 0 0 20px rgba(99,102,241,0.4)`)
- Labels: `#94A3B8`

---

## Feature 3: PPT Style Picker

### 5 Themes
```
ID           Name           Slide Bg         Title     Accent
──────────────────────────────────────────────────────────────
dark-pro     Dark Pro       #1E1B4B navy     white     #6366F1
clean-white  Clean White    #FFFFFF          #1F2937   #6366F1
nature       Nature         #064E3B forest   white     #10B981
gradient     Gradient Mesh  purple→pink grad white     #F472B6
editorial    Editorial      #F9FAFB          #111827   #DC2626
```

### UI Change: PPT Page
- Pehle "Generate" button pe: **Theme Carousel** (horizontal scroll of 5 thumbnail cards)
- Each card: 80×50px mini preview drawn on `<canvas>` + theme name label
- Selected card: indigo glow border
- Selected theme ID passes as `style` param to `/api/notebooks/[id]/ppt`

### API Change: PPT Route
- Add `style` param to POST body (default: `'dark-pro'`)
- `drawSlideWithStyle(prs, slide, style)` helper function for different pptxgenjs styling

---

## New Files Summary

| File | Purpose |
|------|---------|
| `src/components/AnimatedVideoPlayer.tsx` | Canvas player + recording |
| `src/app/(dashboard)/notebooks/[id]/video/page.tsx` | Video generation page |
| `src/components/PPTStylePicker.tsx` | Theme carousel component |

## Modified Files Summary

| File | Change |
|------|--------|
| `src/app/globals.css` | Dark theme base styles |
| `src/components/Sidebar.tsx` | Full dark premium restyle |
| `src/components/NotebookChat.tsx` | Dark header, toolbar gradients, chat bubbles, +Video button |
| `src/app/(dashboard)/notebooks/[id]/ppt/page.tsx` | Add style picker |
| `src/app/api/notebooks/[id]/ppt/route.ts` | Accept + apply style param |
| `src/app/(dashboard)/notebooks/[id]/mindmap/page.tsx` | Dark UI |
| `src/app/(dashboard)/notebooks/[id]/ocr/page.tsx` | Dark UI |
| `src/app/(dashboard)/notebooks/[id]/pyq/page.tsx` | Dark UI |
| `src/components/PPTPreview.tsx` | Dark UI |
| `src/components/MindMapViewer.tsx` | Dark UI |
| `src/components/OCRUploader.tsx` | Dark UI |
| `src/components/PYQSolver.tsx` | Dark UI |
