# Rifq Platform — Design System & UI/UX Architecture (v1.6)

**Target Platforms:** Web Dashboard SPA (React.js + Tailwind CSS, RTL-first) & Mobile App (Flutter / React Native)  
**Design Philosophy:** *"Rifq" (Gentleness & Clarity)* — A serene, distraction-free, modern Islamic-academic visual language built for daily high-frequency teaching workflows, clear Quranic readability, inclusive multi-modal accessibility, and effortless parent/student tracking.  
**Compatibility:** Superset of v1.5 — preserves all brand foundations while introducing WCAG AAA Inclusive Accessibility, Interactive Quran Tap-to-Listen, Teacher Monitor Queue (Human-in-the-Loop), and Assignment Integrity UI specifications.

> **Production UX Copy Rule:** Never expose internal technical jargon (such as `JWT`, `HTTP 400/403/503`, raw error codes, `tabSwitchesCount`, `pasteEventCount`, `integrityFlag`, or `REVIEW_REQUIRED`) in end-user messages. Every error, timer notice, and status label must be rendered in calm, human-friendly Arabic or English prose.

---

## 1. Brand Identity & Color System

The palette pairs **Deep Emerald** (calmness, heritage, focus) with **Warm Amber Gold** (achievement, highlights) over crisp **Slate/Alabaster** surfaces to prevent eye strain during long memorization and grading sessions.

### 1.1 Brand Emblem & Accent Tokens

* **Official Emblem & Wordmarks:** All headers, splash screens, and authentication shells use the Minimalist Geometric Emblem (`docs/04_design_system/brand_assets/logo_icon/rifq_logo.svg` — Open Mushaf & 8-pointed Islamic Star in Deep Emerald `#105B43` / `#064E3B` and Warm Gold `#C8A255`) paired with the bilingual wordmarks (`brand_assets/wordmarks/`).

| Token Name | Hex | Tailwind Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| `brand-primary` | `#059669` | `emerald-600` | Primary CTAs, active navigation states, key progress indicators |
| `brand-primary-hover` | `#047857` | `emerald-700` | Hover/pressed state for primary buttons |
| `brand-primary-dark` | `#064E3B` | `emerald-900` | Sidebar accents, headers, Innovation Engine highlights |
| `brand-primary-soft` | `#ECFDF5` | `emerald-50` | Subtle tinted backgrounds, active pill fills |
| `brand-secondary` | `#D97706` | `amber-600` | Secondary accents, badges, Tajweed & streak highlights |
| `brand-secondary-soft` | `#FFFBEB` | `amber-50` | Draft banners, gentle callouts, Smart Insights cards |

### 1.2 Neutral Surface & Text Tokens (Light Mode Default)

| Token Name | Hex | Tailwind Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| `surface-canvas` | `#F8FAFC` | `slate-50` | Main application background |
| `surface-card` | `#FFFFFF` | `white` | Cards, modals, tables, drawers |
| `surface-subtle` | `#F1F5F9` | `slate-100` | Table headers, secondary inputs, disabled backgrounds |
| `border-default` | `#E2E8F0` | `slate-200` | Card borders, dividers, input outlines |
| `text-primary` | `#0F172A` | `slate-900` | Headings, primary data values |
| `text-secondary` | `#475569` | `slate-600` | Labels, metadata, timestamps |
| `text-muted` | `#94A3B8` | `slate-400` | Placeholders, disabled text, helper hints |

### 1.3 Semantic & Domain-Specific Status Tokens

Designed specifically for **Rifq's domain rules** (Attendance, Revision Plan Lifecycle, RPI Priority, Monitor Queue, Assignments, and Integrity Timers):

| Domain | Status / State | Text / Border Hex | Background Hex | Visual Cue |
| :--- | :--- | :--- | :--- | :--- |
| **Smart Revision (RPI)** | `CRITICAL` | `#DC2626` (`red-600`) | `#FEF2F2` (`red-50`) | High-urgency revision item |
| **Smart Revision (RPI)** | `MODERATE` | `#D97706` (`amber-600`) | `#FFFBEB` (`amber-50`) | Medium-priority revision item |
| **Smart Revision (RPI)** | `STABLE` | `#059669` (`emerald-600`) | `#ECFDF5` (`emerald-50`) | Well-retained portion |
| **Plan Lifecycle** | `DRAFT` | `#B45309` (`amber-700`) | `#FEF3C7` (`amber-100`) | Hidden from Student/Parent |
| **Plan Lifecycle** | `APPROVED` | `#2563EB` (`blue-600`) | `#DBEAFE` (`blue-100`) | Teacher verified |
| **Plan Lifecycle** | `ACTIVE` | `#059669` (`emerald-600`) | `#D1FAE5` (`emerald-100`) | Live & trackable |
| **Plan Lifecycle** | `COMPLETED` | `#7C3AED` (`violet-600`) | `#EDE9FE` (`violet-100`) | Final / Immutable |
| **Plan Lifecycle** | `CANCELLED` | `#64748B` (`slate-500`) | `#F1F5F9` (`slate-100`) | Strikethrough / Immutable |
| **Attendance** | `PRESENT` | `#059669` | `#ECFDF5` | Check icon |
| **Attendance** | `ABSENT` | `#DC2626` | `#FEF2F2` | Cross icon |
| **Attendance** | `LATE` | `#D97706` | `#FFFBEB` | Clock icon |
| **Attendance** | `EXCUSED` | `#2563EB` | `#EFF6FF` | Info icon |
| **Assignments** | `isLate: true` | `#DC2626` | `#FEF2F2` | Automatic Late Badge |
| **Monitor Queue Priority** | `Needs Attention` (High Error Rate) | `#DC2626` (`red-600`) | `#FEF2F2` (`red-50`) | Alert triangle icon |
| **Monitor Queue Priority** | `Pending Verification` (`PENDING_MONITOR`) | `#D97706` (`amber-600`) | `#FFFBEB` (`amber-50`) | Clock / shield icon |
| **Monitor Queue Priority** | `Integrity Review` (`REVIEW_REQUIRED`) | `#7C3AED` (`violet-600`) | `#F5F3FF` (`violet-50`) | Eye / flag icon |
| **Assessment Source** | `AI-Assisted` (`AI_ASSISTED`) | `#2563EB` (`blue-600`) | `#EFF6FF` (`blue-50`) | Sparkle / AI badge |
| **Assessment Source** | `Teacher Logged` (`TEACHER`) | `#059669` (`emerald-600`) | `#ECFDF5` (`emerald-50`) | Verified check badge |
| **Countdown Timer** | `Normal` (`> 20%` remaining) | `#059669` (`emerald-600`) | `#ECFDF5` (`emerald-50`) | Steady emerald clock bar |
| **Countdown Timer** | `Warning` (`<= 20%` remaining) | `#D97706` (`amber-600`) | `#FFFBEB` (`amber-50`) | Amber timer notice |
| **Countdown Timer** | `Critical` (`<= 5%` remaining) | `#DC2626` (`red-600`) | `#FEF2F2` (`red-50`) | Urgent red timer bar |

---

## 2. Typography & Arabic RTL Engineering

### 2.1 Font Stack

* **Primary Arabic & UI Font:** `IBM Plex Sans Arabic` *(Fallback: `Cairo`, `Tahoma`, `sans-serif`)* — Chosen for crisp geometric clarity in dense dashboards, tables, and mobile cards.
* **Quranic / Surah Text Font:** `Amiri Quran` / `Amiri` *(Fallback: `Scheherazade New`, `serif`)* — Used exclusively when displaying Surah names in headers or Ayah text previews. **Must use `line-height: 2.2` or higher** to prevent Arabic diacritics (Tashkeel) from clipping.
* **Numerals, Scores & Technical Data:** `Inter` with `font-variant-numeric: tabular-nums` so scores (`8.5 / 10`), Ayah ranges (`1–25`), RPI values (`42.6`), countdown timers (`14:52`), and dates align vertically in tables and headers.

### 2.2 Type Scale

| Role | Size (Web) | Weight | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `Display / Page Title` | `24px` (`1.5rem`) | `700` (Bold) | `1.35` | Main screen headings |
| `Section Heading` | `18px` (`1.125rem`) | `600` (SemiBold) | `1.4` | Card titles, modal headers |
| `Subheading / KPI Label` | `15px` (`0.9375rem`) | `600` (SemiBold) | `1.45` | Group names, student names |
| `Body Default` | `14px` (`0.875rem`) | `400` (Regular) | `1.6` | Table cells, descriptions, notes |
| `Caption / Metadata` | `12px` (`0.75rem`) | `500` (Medium) | `1.4` | Badges, timestamps, helper text |
| `KPI Metric Number` | `28px` (`1.75rem`) | `700` (Bold) | `1.2` | Dashboard stat counters (`tabular-nums`) |

### 2.3 Strict RTL Layout Rules (Tailwind & Mobile)

1. **Root Direction:** Set `<html dir="rtl" lang="ar">` by default; support dynamic toggle to `dir="ltr" lang="en"`.
2. **Logical Properties Only:** Never use physical directional classes (`ml-`, `mr-`, `pl-`, `pr-`, `text-left`, `text-right`). Always use logical equivalents:
   * `ms-*` (margin-inline-start), `me-*` (margin-inline-end)
   * `ps-*` (padding-inline-start), `pe-*` (padding-inline-end)
   * `text-start`, `text-end`, `rounded-s-*`, `rounded-e-*`, `border-s-*`, `border-e-*`
3. **Bi-Directional (BiDi) Isolation:** Emails, phone numbers (`+20100...`), Zoom/Google Meet URLs, and numeric timers must be wrapped with `dir="ltr"` and `inline-block` so punctuation and `+` signs do not invert.
4. **Icon Mirroring:** Directional icons (arrows, chevrons, back buttons, logout, pagination) must mirror horizontally in RTL (`rtl:rotate-180`). Non-directional icons (checkmarks, clocks, bells, Quran book, search, audio speaker) remain unmirrored.

---

## 3. Spacing, Layout Grid & Elevation

* **Base Grid:** `4px` micro-unit, `8px` layout rhythm (`p-4` / `16px` mobile card padding, `p-6` / `24px` desktop card padding, `gap-6` between dashboard widgets).
* **Border Radius:**
  * Buttons & Inputs: `8px` (`rounded-lg`)
  * Cards & Modals: `12px` (`rounded-xl`)
  * Status Badges & Pills: `9999px` (`rounded-full`)
* **Elevation:** Flat-first design using subtle `1px solid #E2E8F0` borders instead of heavy drop shadows. Use `shadow-sm` for cards and `shadow-lg` exclusively for floating dropdowns, popovers, and modals.
* **Responsive Shell:**
  * **Desktop Web (`>= 1024px`):** Fixed right-hand Sidebar (`260px` width in RTL) + Top Header (`64px` height: Branch Scope indicator, Notification Bell with `unreadCount` badge, Accessibility Quick Toggle, User Profile Menu) + Scrollable Main Content (`max-w-7xl mx-auto`).
  * **Mobile App / Mobile Web (`< 768px`):** Compact Top App Bar + Bottom Navigation Bar (max 4–5 primary tabs per role) + Floating Action Button (FAB) for Teacher's primary daily action (e.g., *Log Quran Progress*).

---

## 4. Inclusive Accessibility System (WCAG AAA & Multi-Modal Modes)

Bound directly to `accessibilityPreferences` (`PATCH /api/v1/students/me/accessibility`), enabling low-vision, blind/screen-reader, non-reader, and deaf/hard-of-hearing learners to navigate and recite independently.

### 4.1 High-Contrast Mode Tokens (`visualMode: "HIGH_CONTRAST"` — WCAG AAA)

When `visualMode === "HIGH_CONTRAST"`, the UI replaces soft slate surfaces and muted tints with crisp, high-luminance borders and AAA-compliant foreground pairs (`>= 7:1` for normal text, `>= 4.5:1` for large text and graphical controls).

| Token Name | Hex | Surface Pair | Contrast Ratio | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `hc-surface-canvas` | `#FFFFFF` | — | — | Pure white main canvas eliminating low-contrast gray wash |
| `hc-surface-card` | `#FFFFFF` | `#0F172A` border (`2px`) | `17.8:1` (border) | Cards, drawers, modals (high-visibility solid `2px` outlines) |
| `hc-text-primary` | `#000000` | `#FFFFFF` | `21.0:1` (AAA) | Headings, Quranic Uthmani script, primary data values |
| `hc-text-secondary` | `#1E293B` | `#FFFFFF` | `14.6:1` (AAA) | Labels, metadata, timestamps (replaces `slate-400`/`slate-600`) |
| `hc-brand-primary` | `#022C22` | `#FFFFFF` | `16.1:1` (AAA) | Primary CTAs (`#FFFFFF` text on `#022C22`), active tab indicators |
| `hc-brand-primary-hover` | `#064E3B` | `#FFFFFF` | `9.4:1` (AAA) | Hover/pressed state for high-contrast primary buttons |
| `hc-brand-secondary` | `#78350F` | `#FFFFFF` / `#FEFCE8` | `9.1:1` / `8.7:1` (AAA) | Burnished gold/amber accents, Tajweed cues, warning borders |
| `hc-status-error` | `#991B1B` | `#FFFFFF` / `#FEF2F2` | `8.3:1` / `7.5:1` (AAA) | Mistake highlights, critical timer, late badges (`2px` solid border) |
| `hc-status-info` | `#1E3A8A` | `#FFFFFF` / `#EFF6FF` | `10.4:1` / `9.4:1` (AAA) | AI-Assisted badges, guidance callouts |
| `hc-status-integrity` | `#4C1D95` | `#FFFFFF` / `#F5F3FF` | `11.9:1` / `11.1:1` (AAA) | Integrity review pills (`Monitor Queue` only) |
| `hc-ayah-active-bg` | `#FEF9C3` | `#000000` text | `19.6:1` (AAA) | Active Tap-to-Listen Ayah highlight + `3px solid #022C22` start border |
| `hc-focus-ring` | `#000000` | `#FFFFFF` (`2px` offset) | `21.0:1` (AAA) | High-visibility keyboard/assistive focus outline (`#FDE047` on dark) |

### 4.2 Scalable Quranic Typography (`Amiri` / `Amiri Quran`)

Tied directly to `accessibilityPreferences.fontSizeScale` (`1.0`, `1.25`, `1.5`, `2.0`). All presets enforce `line-height >= 2.2`, `overflow: visible`, zero positive `letter-spacing` (preserving Arabic ligature joins), and vertical block padding so upper/lower Tashkeel marks never clip.

| Preset (`fontSizeScale`) | Font Size | Line Height | Block Padding (per Ayah) | Target Use Case |
| :--- | :--- | :--- | :--- | :--- |
| `1.0x` (Default) | `24px` (`1.5rem`) | `2.2` | `6px` vertical | Standard reading & review |
| `1.25x` (Comfortable) | `30px` (`1.875rem`) | `2.3` | `8px` vertical | Reduced eye strain during long memorization |
| `1.5x` (Large) | `36px` (`2.25rem`) | `2.35` | `10px` vertical | Low-vision learners & tablet readability |
| `2.0x` (Extra Large) | `48px` (`3.0rem`) | `2.4` | `12px` vertical | Severe low-vision & single-ayah focus mode |

### 4.3 Touch Targets & Focus States

* **Minimum Touch Target (`48x48px`):** Every interactive control—buttons, Ayah tap zones, audio play/pause triggers, mistake steppers, checkboxes, and bottom-nav tabs—must have a minimum hit area of `48x48px` (`min-w-12 min-h-12` in Web Tailwind; `48dp x 48dp` on Flutter/React Native), with at least `8px` (`gap-2`) separation between adjacent controls.
* **High-Visibility Focus Rings:** All focusable elements must render a crisp `:focus-visible` outline (`outline: 3px solid` with `outline-offset: 2px`) using `#059669` in Standard mode and `#000000` (on light) / `#FDE047` (on dark) in High-Contrast mode.
* **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling waveform bounce, pulsing rings, and slide animations while keeping instant visual state transitions intact.

### 4.4 Screen Reader & Non-Reader Patterns (TalkBack / VoiceOver & Audio-First Mode)

* **Arabic `aria-label` Naming Convention:** Follow the deterministic formula **`[Action] + [Target] + [State / Context]`** so TalkBack and VoiceOver announce clear, natural Arabic without raw symbols or technical terms:

| Component / Control | `aria-label` / Screen Reader Announcement (Arabic) | Live Region / Role |
| :--- | :--- | :--- |
| **Ayah Tap-to-Listen** | `"استمع إلى الآية رقم ٣ من سورة الملك، قيد التشغيل"` *(or `"متوقفة"`)* | `role="button"`, `aria-pressed` |
| **Blind Recall Hint** | `"تلميح: استمع إلى الآية رقم ٣ دون إظهار النص"` | `role="button"` |
| **Live Audio Recorder** | `"بدء التسجيل الصوتي المباشر للتلاوة"` / `"إيقاف التسجيل، المدة دقيقتان و١٠ ثوانٍ"` | `aria-live="polite"` |
| **Timer Critical Notice** | `"تنبيه: تبقى أقل من دقيقة واحدة على انتهاء وقت المهمة"` | `role="status"`, `aria-live="assertive"` |
| **Monitor Approve CTA** | `"اعتماد تقييم الطالب عمر خالد في سورة الملك"` | `role="button"` |

* **Audio-First / Non-Reader Mode (`audioGuidance: true`, `tapToListenEnabled: true`, `screenReaderOptimized: true`):**
  * **Simplified Navigation:** Collapses dense tables into single-column, large icon-driven action tiles (`>= 64x64px` primary tiles with clear Arabic captions).
  * **Tap-to-Speak Control Feedback:** Tapping or focusing any navigation tile, Surah card, or Ayah control speaks its Arabic label aloud via native TTS / pre-recorded Arabic audio prompts before or alongside primary action execution.
  * **Guided Audio Cues:** Provides gentle spoken instructions on screen entry (e.g., *"أنت الآن في صفحة التلاوة، اضغط على الزر الأخضر لبدء التسجيل"*) while keeping every prompt visually mirrored on screen.

### 4.5 Deaf & Hard-of-Hearing Support (Visual-First Parity)

* **Zero Audio-Only Feedback:** Every state change, AI assessment result, countdown warning, and recording trigger must display a simultaneous visual cue (explicit icon + Arabic text badge + high-contrast border). Never rely solely on chimes, beeps, or spoken cues.
* **Mandatory Written Transcripts & Correction Cards:** Every AI-assisted recitation (`errorHighlights`, `hesitationFlags`) and Teacher Monitor review (`notes`, `score`, `tajweedScore`) renders as structured, readable Arabic text highlighting the exact Ayah, expected word, and Tajweed rule (e.g., *"إخفاء النون الساكنة في الآية ٢ — الكلمة: أَحْسَنُ"*).
* **Visual Recording Feedback:** Live microphone capture renders a real-time visual amplitude bar and elapsed `MM:SS` timer so deaf/hard-of-hearing students immediately verify active microphone input.

---

## 5. Core Component Inventory (v1.5 + v1.6)

### 5.1 Foundational UI Primitives
* **Buttons:** `Primary` (Emerald solid), `Secondary` (Slate outline), `Ghost` (Transparent hover), `Destructive` (Red solid — used for Account Deactivation or Plan Cancellation). All buttons must enforce `min-h-[48px] min-w-[48px]`, `isLoading` spinner states, `disabled` states, and high-visibility `:focus-visible` rings.
* **Form Controls:** Clear top-aligned labels, inline human-friendly validation errors (translated from backend validation responses without raw codes), and helper text.
* **Data Tables:** Sticky header, search/filter toolbar, server-side pagination bar (`20/page`), skeleton loading rows, and friendly Empty States with an actionable CTA.
* **Toasts & Banners:** Top-start non-blocking toast notifications for API success/error feedback, plus persistent inline banners for critical states (e.g., *Locked Account*, *Draft Revision Plan*, *Live Recording Required*).

### 5.2 Core Rifq Domain Components (Preserved from v1.5)

1. **Quran Ayah Logger (`QuranProgressForm`):**
   * Searchable Surah Dropdown (`1–114`, showing Arabic name + total Ayahs).
   * `Start Ayah` & `End Ayah` numeric inputs with real-time client-side bounds hint (`1` to `totalAyahs(surah)`).
   * Segmented Control for `NEW_MEMORIZATION` vs `REVISION`.
   * Quick-select Score (`1–10`), Tajweed Score (`1–10`), and Mistake Counter (`-` / `+` stepper with `48x48px` touch targets for fast mobile tapping during live recitation).
2. **Smart Revision Plan Card (`RevisionPlanWorkspace`):**
   * **Teacher View (Human-in-the-Loop):** Displays `DRAFT` warning banner (*"Hidden from student until approved"*), ordered `RevisionItem` list with `RPI Score`, priority pill (`CRITICAL` / `MODERATE` / `STABLE`), metrics breakdown tooltip, inline edit/remove buttons, and **"Approve & Activate Plan"** CTA.
   * **Student / Parent View:** Clean checklist of `ACTIVE` items only, progress bar (`completedItems / totalItems`), and completion toggle.
3. **Bulk Attendance Sheet (`AttendanceMatrix`):**
   * Lists all students in the active session's group with one-tap pill group (`PRESENT` | `ABSENT` | `LATE` | `EXCUSED`) + "Mark All Present" shortcut + optional note popover + **"Save Attendance"** submit button.
4. **Conditional Student Enrollment Form (`StudentEnrollmentWizard`):**
   * Dynamically evaluates `dateOfBirth`: `age < 18` shows **"Minor Student — Guardian Required"** badge and mandatory `parentIds[]` + `guardianContact`; `age >= 18` shows **"Independent Student (18+)"** badge and optional guardian fields; supports `1 Primary Group` + `N Secondary Track Groups`.
5. **Multi-Child Switcher (`ParentChildSelector`):**
   * Horizontal pill strip (`min-h-[48px]`) at the top of the Parent Dashboard allowing instant switching between linked children (`GET /parents/me/children`).
6. **Assignment Card & Submission Box:**
   * Displays target badge (*Whole Group* vs *Individual*), `assignmentType` icon (`RECITING`, `QUIZ`, `WRITTEN`, `READING`), countdown to `dueDate`, integrity/time badges (e.g., *"تسجيل صوتي مباشر"* / *"مؤقّت"*), and prominent red `LATE SUBMISSION` badge whenever `isLate === true`.

### 5.3 Interactive Quran & Tap-to-Listen Component (`QuranReader` / `RecitationView`) — NEW in v1.6

Powers Surah browsing, Inclusive Tap-to-Listen (`GET /api/v1/quran/surahs/:surahNumber`), and AI-Assisted Live Recitation (`POST /api/v1/recitations/ai-assess`).

#### Four Explicit Ayah Visual States

| State | Visual Styling (Standard / High-Contrast) | Interactive & Accessible Behavior |
| :--- | :--- | :--- |
| **1. Default** | Clean `Amiri Quran` Uthmani text (`line-height >= 2.2`, scalable `1.0x–2.0x`) + subtle ornamental Ayah marker (`﴿١﴾`). Standard: `#0F172A` on `#FFFFFF`. HC: `#000000` on `#FFFFFF` with crisp card outline. | Full Ayah row acts as a `>= 48px` tall tap zone when `tapToListenEnabled` is active. |
| **2. Active / Playing (Tap-to-Listen)** | Standard: Soft Emerald tint (`#ECFDF5`) + `3px` Amber Gold (`#D97706`) inline-start bar + animated speaker/wave icon. HC: `#FEF9C3` background + `3px` Deep Emerald (`#022C22`) start bar + `#000000` text. | Tapping an Ayah starts/pauses per-ayah audio playback (`audioUrl`), sets `aria-current="true"`, and announces `"قيد التشغيل"` to screen readers. |
| **3. Error / Post-Attempt Review** | Word-level soft crimson underline (`2px solid #DC2626`, HC `#991B1B`) for omissions/substitutions and warm amber underline (`2px solid #D97706`, HC `#78350F`) for Tajweed/hesitation flags. | Selecting a highlighted word/ayah opens an accessible written correction note (expected word, Tajweed/hesitation explanation, and a Tap-to-Listen button to hear correct pronunciation). |
| **4. Blind Recall Mode (Testing)** | Ayah text masked behind serene horizontal placeholder bars (`bg-slate-200/70` or dashed outline in HC) showing only the Ayah number (`﴿١﴾`). | Masked text carries `aria-hidden="true"` so screen readers do not leak answers. Displays **"تلميح: استمع للآية" (Hint / Listen to Ayah)** if permitted, and transitions automatically into **State 3** upon submission. |

#### Contextual Text Visibility Rules

| Context / Mode | API Parameter | Ayah Text Visibility | Tap-to-Listen | Error Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Learning Mode** | `context=LEARNING` / `mode=LEARNING` | Fully visible (`Amiri`) | Enabled per Ayah | Optional after practice |
| **Accessibility Mode** | `context=ACCESSIBILITY` | Fully visible at `fontSizeScale` (`1.0x–2.0x`) + High-Contrast if enabled | Always enabled + Audio Guidance | Shown with full written transcripts |
| **Error Review** | `context=ERROR_REVIEW` | Fully visible with flagged words underlined | Enabled on target & surrounding Ayahs | Always visible with written correction notes |
| **Blind Recall Mode** | `mode=RECALL` | Hidden / Masked during active recitation; revealed post-submission | Restricted to explicit Hint trigger (if enabled) | Revealed immediately after AI assessment |

### 5.4 Teacher Monitor Dashboard (`MonitorQueue` & `MonitorReviewDrawer`) — NEW in v1.6

Implements the Human-in-the-Loop oversight workflow backed by `GET /api/v1/monitor-queue` and `PATCH /api/v1/quran-progress/:id/verify`.

* **Queue List / Table (`MonitorQueue`):**
  * **Filter Tabs:** `All` | `AI Recitations` (`AI_RECITATION`) | `High Error Rate` (`HIGH_ERROR`) | `Integrity Review` (`INTEGRITY_FLAG`), strictly scoped to the teacher's branch and assigned groups.
  * **Columns / Card Rows:** Student Name & Group, Target (Surah & Ayah Range or Assignment Title), **Priority Status Badge** (`Needs Attention` / `Pending Verification` / `Integrity Review`), **Assessment Source Badge** (`AI-Assisted` vs. `Teacher Logged`), Provisional Score / Mistake Count, and Flagged Timestamp.
* **Inline Audio Review Drawer & Card (`MonitorAudioReviewCard`):**
  * **Compact Waveform Audio Player:** Play/pause (`48x48px`), playback speed selector (`0.75x`, `1.0x`, `1.25x`), and clickable timeline pins mapped directly to AI `hesitationFlags` (amber pins) and `errorHighlights` (crimson pins).
  * **AI Draft Summary Panel:** Displays `provisionalScore`, `mistakeCount`, and the itemized written list of flagged words/Tajweed errors.
  * **Human-in-the-Loop Action Bar:**
    * Primary one-click **Approve** CTA (`"اعتماد التقييم"` -> submits `PATCH /api/v1/quran-progress/:id/verify` as-is).
    * Secondary **Override Score & Notes** expandable form allowing the Teacher (`Monitor`) to adjust `score`, `tajweedScore`, `mistakeCount`, and written Arabic `notes` before confirming verification and triggering RPI recalculation.

### 5.5 Assignment Anti-Cheat & Integrity UI Components — NEW in v1.6

Supports `timeLimitMinutes`, `isLiveRecordingOnly`, `randomizeQuestions`, and advisory submission telemetry (`POST /api/v1/assignments` and `POST /api/v1/assignments/:id/submissions`).

* **Countdown Timer Bar (`AssignmentTimerBar`):**
  * Sticky, non-intrusive top bar inside the assignment workspace displaying a `tabular-nums` `MM:SS` countdown (`dir="ltr"`) and a smooth progress indicator.
  * **Progressive Visual States:**
    * `Normal` (`> 20%` remaining): Emerald surface (`#ECFDF5`), `#059669` text/icon.
    * `Warning` (`<= 20%` remaining): Amber surface (`#FFFBEB`), `#D97706` text/icon + calm banner (*"يرجى المراجعة، تبقى أقل من خُمس الوقت المتاح"*).
    * `Critical` (`<= 5%` remaining): Red surface (`#FEF2F2`), `#DC2626` text/icon + `aria-live="assertive"` screen-reader announcement.
* **Live In-App Audio Recorder (`LiveRecitationRecorder` — enforced when `isLiveRecordingOnly === true`):**
  * **Strict UI Constraint:** Explicitly omits any `<input type="file">`, gallery picker, or external file dropzone so only live microphone capture can be submitted.
  * **Four-Step State Flow:**
    1. *Microphone Permission Check:* Clear Arabic prompt requesting microphone access with troubleshooting guidance if denied.
    2. *Ready State:* Large `>= 64x64px` Emerald **"ابدأ التلاوة المباشرة"** button + calm rule pill.
    3. *Recording State:* Live amplitude waveform, crisp red indicator dot, `tabular-nums` elapsed timer, and prominent **"إيقاف التسجيل"** button (`48x48px+`).
    4. *Review & Submit State:* Play back captured take (with re-record option if time remains) and primary **"إرسال التلاوة"** button.
* **Human-Friendly Integrity Notices (Zero Technical Leakage):**

| Scenario | Prohibited Technical Jargon | Approved Arabic UI Copy (Calm & Clear) |
| :--- | :--- | :--- |
| **Timed Assignment Start** | `"timeLimitMinutes=15, timer started"` | `"مدة هذا الواجب ١٥ دقيقة، سيبدأ احتساب الوقت فور الضغط على ابدأ الآن."` |
| **Live Recording Rule** | `"isLiveRecordingOnly: true, 400 error"` | `"يتطلب هذا الواجب تسجيلاً صوتياً مباشراً عبر الميكروفون؛ لا يُسمح برفع ملفات مسجلة مسبقاً."` |
| **Time Expired** | `"ASSIGNMENT_TIME_EXPIRED (400)"` | `"انتهى الوقت المخصص لهذا الواجب، يمكنك التواصل مع معلمك لطلب إعادة التعيين."` |
| **Post-Submit Review** | `"integrityFlag: REVIEW_REQUIRED, tabSwitchesCount: 3"` | `"تم استلام تسليمك بنجاح، وسيقوم المعلم بمراجعته قريباً."` *(Only the Teacher sees the `Integrity Review` badge in Monitor Queue.)* |

---

## 6. Updated Information Architecture, Screen Map (5 Roles) & Figma Handoff Checklist

Every role receives a tailored navigation shell strictly matching the **Server-Side RBAC Matrix**.

### 6.1 Academy Admin (`ADMIN`)
*Global governance across all branches.*
1. **Executive Overview:** Cross-branch KPIs (Total Branches, Active Students, Teachers, Overall Attendance Rate).
2. **Branches Management:** Create/edit branches, assign Branch Managers, toggle `ACTIVE`/`INACTIVE`.
3. **Global Users Directory:** Manage Managers, Teachers, Students, and Parents; unlock/deactivate accounts.
4. **System Audits Log:** Filterable read-only timeline of sensitive actions (`SystemAudits`).
5. **Academy Settings:** Global configuration & profile.

### 6.2 Branch Manager (`MANAGER`)
*Strictly scoped to `user.branchId` (Branch badge always visible in header).*
1. **Branch Dashboard:** Branch KPIs (Active Groups, Today's Sessions, Attendance %, Low-Performance Alerts).
2. **Students & Enrollment:** Directory + Conditional Age-Based Enrollment Form + Multi-Track Group assignment.
3. **Teachers & Parents:** Branch staff directory and Guardian account linking.
4. **Multi-Track Groups:** Create/edit `QURAN`, `TAJWEED`, and `GENERAL` groups, schedules, and teacher assignments.
5. **Branch Reports & Audits:** Branch-scoped performance summaries and audit logs.

### 6.3 Teacher (`TEACHER`)
*Optimized for fast daily operational workflows & Human-in-the-Loop monitoring (Web & Mobile).*
1. **Today's Schedule (Home):** Upcoming sessions, quick "Start Session" button, active Online Class links, and Monitor Queue pending count widget.
2. **Monitor Queue & Audio Review Drawer *(NEW in v1.6)*:** Branch/group-scoped queue (`AI Recitations`, `High Error Rate`, `Integrity Review`) + `MonitorAudioReviewCard` drawer for one-click Approve or Score/Notes Override.
3. **My Groups & Sessions:** Roster view per group, session history, and Bulk Attendance Sheet.
4. **Daily Quran Logging:** Fast Ayah Logger form (displaying `Teacher Logged` badge) + immediate student stats feedback.
5. **Smart Revision Studio:** Generate RPI Draft plans per student, edit items, approve/activate, or cancel plans.
6. **Assignments & Grading *(Updated in v1.6)*:** Create dual-target assignments with integrity controls (`timeLimitMinutes`, `isLiveRecordingOnly`, `randomizeQuestions`), inspect `isLate` & `Integrity Review` badges, and grade submissions.
7. **Student Evaluations & Online Classes:** Record `REGULAR`/`FINAL` evaluations and post Zoom/Google Meet links.

### 6.4 Student (`STUDENT`)
*Clean, encouraging, WCAG AAA accessible learning companion (Minor `< 18` or Independent `>= 18`).*
1. **My Learning Home:** Active Revision Plan progress bar, next session/online class card, recent verified Quran score, and quick Accessibility Mode pill.
2. **AI Recitation & Tap-to-Listen View *(NEW in v1.6)*:** Interactive `QuranReader` / `RecitationView` supporting Tap-to-Listen (`LEARNING` / `ACCESSIBILITY`), Blind `RECALL` testing, AI live assessment feedback, and `ERROR_REVIEW` written correction cards.
3. **Accessibility Preferences Drawer *(NEW in v1.6)*:** Persistent slide-over drawer / mobile bottom sheet to toggle `High-Contrast Mode` (WCAG AAA), `Amiri` Font Scale (`1.0x`, `1.25x`, `1.5x`, `2.0x`), `Tap-to-Listen`, `Audio Guidance` (Audio-First / Non-Reader Mode), and `Screen Reader Optimization`.
4. **Active Revision Plan:** Step-by-step checklist of prioritized portions (`CRITICAL` → `STABLE`) with completion toggles.
5. **My Progress & Weakness Analytics:** Memorized Ayahs counter, Tajweed trend chart, `AI-Assisted` vs. `Verified` status badges, and "Surahs Needing Focus" visual breakdown.
6. **Anti-Cheat Assignment Submission Flow *(Updated in v1.6)*:** Pending/Submitted/Graded tabs + active workspace featuring `AssignmentTimerBar`, `LiveRecitationRecorder` (when live recording is required), randomized quiz view, and calm Arabic rule notices.
7. **Schedule & Notifications:** Weekly multi-track timetable, Zoom/Meet join buttons, and In-App notification center.

### 6.5 Parent (`PARENT`)
*Read-only monitoring & alerts for linked minor children.*
1. **Children Overview (Home):** Multi-Child Switcher + summary cards (Attendance %, Latest Verified Score, Active Revision Plan progress).
2. **Child Quran & Analytics View:** Read-only view of memorization history (clearly distinguishing `Verified` vs. `Pending Verification` AI practice), Tajweed scores, and weakness analytics.
3. **Attendance & Assignments Tracker:** Attendance calendar/log and assignment completion status (highlighting late or missing tasks without exposing internal telemetry).
4. **Evaluations & Smart Alerts:** Teacher periodic evaluations and In-App/FCM notification feed.

### 6.6 Figma Designer Priority Checklist (Parallel Execution Guide)

| Sprint | Screen / Component | Target Role(s) | Platforms | Key Figma Variants & States to Deliver | Backend API Dependency |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **Sprint 1** | **Design Tokens & Theme Library** | All | Web RTL & Mobile | Standard Light vs. High-Contrast (WCAG AAA) variables, `Amiri` `1.0x–2.0x` text styles, `48x48px` focus rings | `PATCH /students/me/accessibility` |
| **Sprint 1** | **Interactive `QuranReader` & `RecitationView`** | `STUDENT` | Mobile & Web RTL | 4 Ayah states (Default, Active Tap-to-Listen, Error Review, Blind Recall Masked) + `Audio-First` tile variant | `GET /quran/surahs/:surahNumber`, `POST /recitations/ai-assess` |
| **Sprint 1** | **Accessibility Preferences Drawer** | `STUDENT` | Web RTL Drawer & Mobile Sheet | High-Contrast switch, `1.0x–2.0x` live preview, Audio-First / Screen Reader toggles | `PATCH /students/me/accessibility` |
| **Sprint 1** | **Teacher `MonitorQueue` & `MonitorAudioReviewCard`** | `TEACHER` | Web RTL & Mobile | Queue table/cards, 3 Priority Badges, 2 Source Badges, Waveform player + Approve/Override drawer | `GET /monitor-queue`, `PATCH /quran-progress/:id/verify` |
| **Sprint 2** | **Anti-Cheat Assignment Flow** | `STUDENT`, `TEACHER` | Web RTL & Mobile | `AssignmentTimerBar` (Normal/Warning/Critical), `LiveRecitationRecorder` (no file picker), Teacher creation toggles | `POST /assignments`, `POST /assignments/:id/submissions` |
| **Sprint 2** | **Parent Portal & Analytics Verification Views** | `PARENT`, `STUDENT` | Mobile & Web RTL | `AI-Assisted` vs. `Teacher Verified` indicators, Deaf/HoH written feedback cards | `GET /parents/me/children`, `GET /students/:id/analytics` |

---

## 7. Tailwind CSS Theme & Accessibility Configuration Reference (v1.6)

### 7.1 `web/tailwind.config.js`

Ready-to-use token configuration extending v1.5 with High-Contrast WCAG AAA (`hc`), Monitor Queue (`monitor`), Countdown Timer (`timer`), scalable Quranic typography (`quran-100` to `quran-200`), and `48px` minimum touch targets:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', "Inter", "sans-serif"],
        quran: ['"Amiri Quran"', "Amiri", '"Scheherazade New"', "serif"],
        mono: ["Inter", "monospace"],
      },
      fontSize: {
        "quran-100": ["1.5rem", { lineHeight: "2.2" }],     // 24px (1.0x)
        "quran-125": ["1.875rem", { lineHeight: "2.3" }],   // 30px (1.25x)
        "quran-150": ["2.25rem", { lineHeight: "2.35" }],   // 36px (1.5x)
        "quran-200": ["3rem", { lineHeight: "2.4" }],       // 48px (2.0x)
      },
      colors: {
        rifq: {
          primary: "#059669",
          primaryHover: "#047857",
          primaryDark: "#064E3B",
          primarySoft: "#ECFDF5",
          secondary: "#D97706",
          secondarySoft: "#FFFBEB",
          canvas: "#F8FAFC",
          border: "#E2E8F0",
        },
        hc: {
          canvas: "#FFFFFF",
          card: "#FFFFFF",
          border: "#0F172A",
          textPrimary: "#000000",
          textSecondary: "#1E293B",
          primary: "#022C22",
          primaryHover: "#064E3B",
          secondary: "#78350F",
          secondarySoft: "#FEFCE8",
          error: "#991B1B",
          errorSoft: "#FEF2F2",
          info: "#1E3A8A",
          infoSoft: "#EFF6FF",
          integrity: "#4C1D95",
          integritySoft: "#F5F3FF",
          ayahActiveBg: "#FEF9C3",
          focusDark: "#000000",
          focusLight: "#FDE047",
        },
        rpi: {
          critical: "#DC2626",
          moderate: "#D97706",
          stable: "#059669",
        },
        monitor: {
          attentionText: "#DC2626",
          attentionBg: "#FEF2F2",
          pendingText: "#D97706",
          pendingBg: "#FFFBEB",
          integrityText: "#7C3AED",
          integrityBg: "#F5F3FF",
          aiText: "#2563EB",
          aiBg: "#EFF6FF",
          teacherText: "#059669",
          teacherBg: "#ECFDF5",
        },
        timer: {
          normalText: "#059669",
          normalBg: "#ECFDF5",
          warningText: "#D97706",
          warningBg: "#FFFBEB",
          criticalText: "#DC2626",
          criticalBg: "#FEF2F2",
        },
      },
      minWidth: {
        touch: "48px",
      },
      minHeight: {
        touch: "48px",
      },
      borderRadius: {
        card: "0.75rem", // 12px
      },
    },
  },
  plugins: [],
};
```

### 7.2 Global Accessibility CSS Utilities (`web/src/styles/accessibility.css`)

```css
:root {
  --rifq-surface-canvas: #F8FAFC;
  --rifq-surface-card: #FFFFFF;
  --rifq-border-default: #E2E8F0;
  --rifq-border-width: 1px;
  --rifq-text-primary: #0F172A;
  --rifq-text-secondary: #475569;
  --rifq-brand-primary: #059669;
  --rifq-ayah-active-bg: #ECFDF5;
  --rifq-ayah-active-border: #D97706;
  --rifq-focus-ring: #059669;
  --rifq-quran-scale: 1;
}

[data-visual-mode="HIGH_CONTRAST"] {
  --rifq-surface-canvas: #FFFFFF;
  --rifq-surface-card: #FFFFFF;
  --rifq-border-default: #0F172A;
  --rifq-border-width: 2px;
  --rifq-text-primary: #000000;
  --rifq-text-secondary: #1E293B;
  --rifq-brand-primary: #022C22;
  --rifq-ayah-active-bg: #FEF9C3;
  --rifq-ayah-active-border: #022C22;
  --rifq-focus-ring: #000000;
}

.rifq-quran-text {
  font-family: "Amiri Quran", Amiri, "Scheherazade New", serif;
  font-size: calc(1.5rem * var(--rifq-quran-scale));
  line-height: 2.3;
  letter-spacing: 0;
  padding-block: 0.5rem;
  overflow: visible;
}

.rifq-touch-target {
  min-width: 48px;
  min-height: 48px;
}

:where(button, a, input, select, textarea, [role="button"]):focus-visible {
  outline: 3px solid var(--rifq-focus-ring);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
