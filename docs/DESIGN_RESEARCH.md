# Design research for the Ntact redesign

Research only, gathered on 3 December 2026 to feed a board of six to eight design directions. Nothing in the app has been changed for it.

**Fixed inputs.** Navy `#14213D`, gold `#ECB424` and white stay. Two directions have already been rejected: all-navy with translucent blue panels ("very vibe coded") and white minimalist with hairlines and no cards ("too minimalist"). A flat editorial direction with a serif was also turned down earlier (see `docs/DESIGN.md`). Ntact is a research prototype: it never claims to be diagnostic, validated or proven, and camera angles are estimates.

**How this was gathered.** By web search and by reading the pages linked. Where a site blocked automated reading, the source is an archived snapshot, and that is said beside it. Typefaces named for health brands come from the font files their live sites load, unless marked otherwise.

Contents

1. [Award-winning web and app design, 2022 to 2026](#1-award-winning-web-and-app-design-2022-to-2026)
2. [What makes a UI look "vibe coded"](#2-what-makes-a-ui-look-vibe-coded)
3. [Health and medtech products that look premium](#3-health-and-medtech-products-that-look-premium)
4. [Fonts: free, self-hostable pairings](#4-fonts-free-self-hostable-pairings)
5. [Hand therapy language and coaching](#5-hand-therapy-language-and-coaching)
6. [Rules for Ntact](#6-rules-for-ntact)

---

## 1. Award-winning web and app design, 2022 to 2026

### Awwwards: Site of the Year and Developer Site of the Year

Awwwards' jury scores design 40%, usability 30%, creativity 20% and content 10% ([evaluation](https://awwwards.com/about-evaluation)).

| Year | Award | Winner (studio) | What it did |
| --- | --- | --- | --- |
| 2022 | Site of the Year | [KPR](https://www.awwwards.com/sites/kpr) (Resn) | An illustrated story world explored by scrolling and click-and-hold, in essentially one colour ([hall of fame 2022](https://www.awwwards.com/annual-awards/hall-of-fame/2022)) |
| 2022 | Developer SOTY | [Persepolis Reimagined](https://www.awwwards.com/sites/persepolis-reimagined) (Monks, for the Getty) | A WebGL reconstruction of the ancient city, with a WebGL menu; Vue and GSAP |
| 2023 | Site of the Year and Developer SOTY | [Lusion v3](https://awwwards.com/sites/lusion-v3) (Lusion) | A 3D studio portfolio with a reactive cursor and scroll animation, in one vivid blue on off-white ([hall of fame 2023](https://www.awwwards.com/annual-awards/hall-of-fame/2023)) |
| 2024 | Site of the Year and Developer SOTY | [Igloo Inc](https://www.awwwards.com/sites/igloo-inc) (abeto with Bureaux) | A 3D infinite-scroll launch site in grey and slate ([hall of fame 2024](https://www.awwwards.com/annual-awards/hall-of-fame/2024)) |
| 2025 | Site of the Year (and Users' Choice) | [Lando Norris](https://www.awwwards.com/sites/lando-norris) (OFF+BRAND) | A WebGL and GSAP driver site built on Webflow, in lime `#D2FF00` on near-black ([hall of fame 2025](https://www.awwwards.com/annual-awards/hall-of-fame/2025)) |
| 2025 | Developer SOTY | [Messenger](https://www.awwwards.com/sites/messenger) (abeto) | A Three.js "small planet" delivery game with characters, tagged as using WebSockets |
| 2026 | — | Not announced yet | The 2026 hall of fame page did not exist on 3 December 2026 |

### CSS Design Awards: Website of the Year

CSSDA's judges score UI, UX and innovation ([WOTY gallery](https://www.cssdesignawards.com/woty-award-winners)).

| Year | Winner (studio) | What it did |
| --- | --- | --- |
| 2022 | Coastal World (Merci-Michel) | A 3D archipelago presenting Coastal Community Bank's fintech partners ([CSSDA 2022](https://www.cssdesignawards.com/blog/2022-website-of-the-year-winners/378/), [Awwwards write-up](https://www.awwwards.com/coastal-world-by-merci-michel-wins-site-of-the-month-august-2022.html)) |
| 2023 | Lusion v3 (Lusion) | As above; also Best Agency Site ([CSSDA 2023](https://www.cssdesignawards.com/blog/2023-website-of-the-year-winners/394/)) |
| 2024 | Buttermax (CSSDA credits Buttermax, Awwwards credits Active Theory) | A 3D agency portfolio with a reactive cursor and a single yellow accent ([CSSDA 2024](https://www.cssdesignawards.com/blog/2024-website-of-the-year-winners/414/), [Awwwards](https://www.awwwards.com/sites/buttermax)) |
| 2025 | Dropbox Brand (Daybreak Studio) | Dropbox's real brand guidelines, made interactive: scroll-driven easing demos, type you can push around, an icon "slot machine"; also Best UX ([CSSDA 2025](https://www.cssdesignawards.com/blog/2025-website-of-the-year-winners/430/), [Awwwards](https://www.awwwards.com/sites/dropbox-brand)) |

### The FWA: FWA of the Year

| Year | Winner | What it did |
| --- | --- | --- |
| 2022 | Getty Villa: Persepolis Reimagined (Monks), also People's Choice | The WebGL reconstruction above ([FWA 2022](https://legacy.thefwa.com/news/fwa-of-the-year-2022-peoples-choice-award-winners-announced)) |
| 2023 | Lusion v3 (People's Choice: Loewe x Howl's Moving Castle) | As above ([FWA 2023](https://legacy.thefwa.com/news/fwa-of-the-year-2023-peoples-choice-award-winners-announced)) |
| 2024 | Food for Fish (Kris Temmerman) (People's Choice: Hatom, Immersive Garden) | A WebGPU graphics experiment by a freelance programmer ([FWA 2024](https://legacy.thefwa.com/news/fwa-of-the-year-2024-peoples-choice-award-winners-announced)) |
| 2025 | Bruno's Portfolio (Bruno Simon), also People's Choice | A portfolio you drive around as an explorable 3D world; announced 15 January 2026 ([FWA 2025](https://legacy.thefwa.com/news/fwa-of-the-year-2025-peoples-choice-award-winners-announced)) |

### The Webby Awards: visual design and health

The Webby winner pages describe almost nothing about the work, so a line is given only where it is clear from the entry itself. Format: Webby winner / People's Voice winner.

- **Websites, Best Visual Design: Aesthetic** ([gallery](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-visual-design-aesthetic); add `?years=3` for 2023)
  - 2023: Moooi Paper Play (Build in Amsterdam) / Doja Cat website (RCA Records)
  - 2024: Sculpting Harmony, the Getty's Frank Gehry microsite (Resn) / A Light in the Woods (Bear Machine Music)
  - 2025: Immersive Garden, the studio's own site / LMI: The Vincent van Gogh Experience (OddCommon)
  - 2026: Igloo Inc (Bureaux) / The Renaissance Edition (Shopify)
- **Websites, Best Visual Design: Function** ([gallery](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-visual-design-function))
  - 2023: Maserati.com redesign (Deloitte Digital) / Cowboy e-bikes (BASIC/DEPT®)
  - 2024: Cowboy (in-house) / Gucci (BASIC/DEPT®)
  - 2025: Bézier (Build in Amsterdam) / Apple's iMac page (Apple)
  - 2026: FOLLOW.ART (Vide Infra) / Affinity Studio (Canva)
- **Websites, Health and Wellness** ([gallery](https://winners.webbyawards.com/winners/websites-and-mobile-sites/general-desktop-mobile-sites/health-wellness))
  - 2023: AbortionFinder.org (Power to Decide), a provider search service; won both
  - 2024: Charley (Accenture Song) / Growing as We Grieve (Sesame Workshop)
  - 2025: See the Eye (Edelman) / 855-HOW-TO-QUIT-(OPIOIDS) (Serviceplan)
  - 2026: Make New Zealand The Best Place In The World To Have Herpes (ED.) / Vibrant Wellness (Noomo Agency)
- **Apps, Health, Wellness and Fitness** (partial; the other slots were not confirmed)
  - 2023 People's Voice: [Apple Fitness+](https://winners.webbyawards.com/2023/apps-dapps-and-software/general-apps/health-wellness-fitness/248829/apple-fitness), Apple's guided workout service
  - 2024 People's Voice: [BetterMe: Mental Health](https://winners.webbyawards.com/2024/apps-software/general-apps/health-wellness-fitness/291802/betterme-mental-health)
  - 2025 Webby: [Know Your Lemons Breast Health App](https://winners.webbyawards.com/2025/apps-software/general-apps/health-wellness-fitness/331623/know-your-lemons-breast-health-app), a breast self-check education app (Know Your Lemons Foundation)

### Apple Design Awards: the app winners that matter here

The full lists, games included, are on Apple's pages: [2022](https://developer.apple.com/design/awards/2022/), [2023](https://developer.apple.com/design/awards/2023/), [2024](https://developer.apple.com/design/awards/2024/), [2025](https://developer.apple.com/design/awards/2025/), [2026](https://developer.apple.com/design/awards/).

| Year | Category | App | What it does |
| --- | --- | --- | --- |
| 2022 | Visuals and Graphics | Halide Mark II | A professional camera app with a dense but calm instrument-style interface |
| 2022 | Interaction | Slopes | A ski and snowboard tracker built around maps and session data |
| 2022 | Delight and Fun | (Not Boring) Habits | A habit tracker in which plain check-ins get tactile 3D and sound |
| 2022 | Finalists (health) | Headspace, Waterllama | — |
| 2023 | Social Impact | Headspace | Meditation and mental health, with illustration and clear navigation |
| 2023 | Visuals and Graphics | Any Distance | An activity tracker that turns workouts into shareable charts and rotating 3D route maps |
| 2023 | Interaction | Flighty | A flight tracker that shows a lot of live data on very few screens |
| 2023 | Finalists (health) | Gentler Streak, Rise | — |
| 2024 | Social Impact | Gentler Streak | A fitness tracker that frames rest as part of training and treats physical and mental state together |
| 2024 | Delight and Fun | Bears Gratitude | A gratitude journal with illustrated characters |
| 2024 | Finalists (health) | How We Feel, Ahead, Meditate, SmartGym | — |
| 2025 | Delight and Fun | CapWords | Turns photos of everyday objects into audio flash cards ([Apple Newsroom](https://www.apple.com/newsroom/2025/06/apple-unveils-winners-and-finalists-of-the-2025-apple-design-awards/)) |
| 2025 | Finalists (health) | Train Fitness (with wheelchair and limb-difference modes), Evolve, Opal | — |
| 2026 | Visuals and Graphics | Tide Guide | A tide app, recognised for its use of Liquid Glass |
| 2026 | Finalists (health) | The Outsiders: Athlete Tracker (Gentler Stories); Harvee (heart-rate variability and sleep turned into recovery advice, on the device) | — |

### What the winners share, stated as rules

The award pages describe colour, motion and interaction but **name no typefaces and describe no grids**, so the type and layout rules in this document come from sections 3 and 4, not from the awards.

- **One idea, carried all the way through.** KPR is one story world, Messenger one small planet, and Dropbox Brand turns the guidelines themselves into the site. *For Ntact:* the tracked hand is the idea. It should be the hero of every screen that explains a movement, not one card among several.
- **Two colours and a neutral.** Awwwards lists one or two colours for each winner: Lusion blue on off-white, Lando lime on near-black, Igloo grey and slate, Dropbox blue on near-black, KPR and Buttermax a single colour each (linked above). *For Ntact:* navy and white do the work, and gold is the only accent.
- **Motion that is the content.** Motion is the highest developer score on every winner (Lusion 10, Igloo 9.6, KPR 9.6, Messenger 9.0, on their Awwwards pages). Dropbox's easing demos win because the motion *is* what the guidelines teach. *For Ntact:* animate the movement (start, move, hold, return) and the estimate (the dial filling), and nothing else.
- **Show the real thing.** The Dropbox site is the real guidelines, Persepolis is the real city rebuilt, and Halide's interface is the real camera. *For Ntact:* show the live landmarks, the real dials and the real clinician table, not an illustration of "AI".
- **Do not copy their accessibility.** Accessibility is the lowest score on the same pages (KPR 6.0, Igloo 6.6, Lando 7.0). A health product has to do better than the award winners here.
- **Apple's health winners are calm and personal, not spectacular.** Headspace, Gentler Streak and Bears Gratitude won on warmth, clarity and kindness to the user ([2023](https://developer.apple.com/design/awards/2023/), [2024](https://developer.apple.com/design/awards/2024/)). That is the right benchmark for the patient app; Flighty and Halide are the right benchmark for dense data on the clinician side.
- **One signature detail, done perfectly.** Reactive cursors (Lusion, Buttermax), click-and-hold (KPR), the icon slot machine (Dropbox). *For Ntact:* the "how the joint was seen" mark (a solid arc for in view, dotted for depth-inferred, none for not seen) is already that detail and deserves to be drawn beautifully everywhere it appears.

---

## 2. What makes a UI look "vibe coded"

Sources are designers' and developers' posts from 2024 to 2026. Many of the most detailed lists come from people selling "anti-slop" tools (Impeccable, Utsubo, 21st.dev, CodeMySpec, Refero), so treat them as interested parties. Reddit could not be read for this.

### The tells

| # | Tell | Who names it |
| --- | --- | --- |
| 1 | Purple or indigo, especially a purple-to-blue gradient on white. Commonly blamed on Tailwind UI's `bg-indigo-500` | [Anthropic cookbook](https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics), [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills), [dev.to](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p) |
| 2 | Inter, Roboto or the system stack, one family for everything. Anthropic adds that models drift to Space Grotesk as the "different" choice | [Anthropic cookbook](https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics), [Kosta](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [HN](https://news.ycombinator.com/item?id=49290499) |
| 3 | Gradient text in headlines (disputed: the trend predates AI) | [Impeccable](https://impeccable.style/slop), [ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list), [Lemmy](https://lemmy.world/post/54921131) |
| 4 | Glassmorphism, a backdrop blur on every panel | [Impeccable](https://impeccable.style/slop), [CodeMySpec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same) |
| 5 | Three identical feature cards, each with an icon in a rounded square above the heading | [Impeccable](https://github.com/pbakaus/impeccable), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [HN](https://news.ycombinator.com/item?id=45622944) |
| 6 | Emoji as icons (sparkles, rockets) | [Fountain Institute](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated) |
| 7 | Hero copy that could belong to anyone: empower, unlock, transform, seamless | [CodeMySpec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same), [21st.dev](https://21st.dev/blog/website-not-look-ai-generated) |
| 8 | Everything centred and stacked, two buttons under the headline, a glow behind | [dev.to](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh), [ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list) |
| 9 | The same large radius and the same soft, wide, low-opacity shadow on every box (`rounded-2xl shadow-lg`) | [prg.sh](https://prg.sh/ramblings/Why-Your-AI-Keeps-Building-the-Same-Purple-Gradient-Website), [dev.to](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh), [HN](https://news.ycombinator.com/item?id=49290499) |
| 10 | Pills and chips everywhere: a badge above the headline, a small label above every heading | [HN](https://news.ycombinator.com/item?id=45622944), [CodeMySpec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same), [Impeccable](https://impeccable.style/slop) |
| 11 | Invented proof: round stats ("10,000+"), invented testimonials, invented logo clouds, a giant number as the hero | [dev.to](https://dev.to/agent_paaru/i-deleted-1462-lines-from-my-landing-page-heres-what-was-in-them-15m0), [Impeccable](https://impeccable.style/slop) |
| 12 | Dark by default with neon accents, aurora glows or a radial halo | [Fountain Institute](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated), [Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md) |
| 13 | A uniform bento grid (varied cell sizes are fine) | [Lemmy](https://lemmy.world/post/54921131), [YC Design Review mirror](https://rosetta.to/u/ycombinator/design-experts-review-vibe-coded-websites?t=0) |
| 14 | The shadcn and Tailwind defaults left as they ship | [HN](https://news.ycombinator.com/item?id=45622944), [dev.to](https://dev.to/olehvolos/users-can-tell-when-your-ui-was-ai-generated-and-they-dont-like-it-33kn) |
| 15 | Everything at the same weight: the stock section order (hero, features, proof, pricing, FAQ), even spacing, a flat type hierarchy | [CodeMySpec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same), [Kosta](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c) |
| 16 | Motion with no purpose: fade-up on every element, bouncy easing, cursor followers | [ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list), [YC mirror](https://rosetta.to/u/ycombinator/design-experts-review-vibe-coded-websites?t=0) |
| 17 | Synthetic imagery: 3D or gradient blobs, plastic illustration, crude hand-drawn SVG | [Built In](https://builtin.com/articles/ai-design-slop-era), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026) |
| 18 | No real content: no screenshots, names, numbers or dates | [21st.dev](https://21st.dev/blog/website-not-look-ai-generated), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026) |
| 19 | A coloured stripe down one side of a card | [Fountain Institute](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated), [Substack](https://robotsonpayroll.substack.com/p/how-to-avoid-that-vibe-coded-look) |
| 20 | Cards inside cards; status dots and pulsing dots everywhere | [Fountain Institute](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated), [Impeccable](https://github.com/pbakaus/impeccable) |
| 21 | **"AI beige" (new in 2026):** a cream ground, an italic serif headline with one italic accent word, earth tones. This is where models land once told to avoid purple | [Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md), [Impeccable](https://impeccable.style) |
| 22 | Small, dense text (11 to 12 px body) and missing empty, error and loading states | [Kosta](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [prg.sh](https://prg.sh/ramblings/Why-Your-AI-Keeps-Building-the-Same-Purple-Gradient-Website) |
| 23 | Copy tics: forced "not X, but Y" contrasts; em dashes (disputed as a tell) | [Impeccable](https://impeccable.style/slop), [Optimizely](https://www.optimizely.com/field-notes/articles/in-defense-of-the-em-dash-and-everything-else-on-this-ai-tell-trial) |
| 24 | Lucide icons: a weak signal, named only as part of the default stack | [dev.to](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh) |

On the YC Design Review, Raphael Schaad (founder of Cron) said purple gradients are now so common that they no longer mean anything ([transcript mirror](https://rosetta.to/u/ycombinator/design-experts-review-vibe-coded-websites?t=0)).

### The remedies people recommend

- **Decide the system once and write it down:** exact hex values with a meaning for each, the fonts, a radius scale and the shadow depths ([CodeMySpec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same), [Substack](https://robotsonpayroll.substack.com/p/how-to-avoid-that-vibe-coded-look)).
- **Distinctive type with strong contrast in size and weight;** one dominant colour and a sharp accent ([Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills), [Kosta](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)).
- **Break uniformity on purpose:** an off-centre layout, containers and gaps of different sizes ([Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [21st.dev](https://21st.dev/blog/website-not-look-ai-generated)).
- **Real proof only:** real screens, real names, specific numbers; delete anything invented ([21st.dev](https://21st.dev/blog/website-not-look-ai-generated), [dev.to](https://dev.to/agent_paaru/i-deleted-1462-lines-from-my-landing-page-heres-what-was-in-them-15m0)).
- **One orchestrated moment of motion** instead of effects everywhere ([Anthropic cookbook](https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics)).
- **Test for genericness:** cover the logo and ask whether a competitor could use the copy unchanged ([21st.dev](https://21st.dev/blog/website-not-look-ai-generated)). Lint against the defaults, for example fail the build on `bg-indigo-*` or `rounded-2xl` ([dev.to](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh)).

### Tells the current app has

An audit of `src/index.css` and `src/features/present/PresentPage.tsx` (with counts across `src/` where useful), on 3 December 2026.

| Tell | Where it shows | Weight |
| --- | --- | --- |
| Frosted glass on almost every surface (#4) | `.glass`, `.glass-bar` and `.glass-dark` in `index.css`. On `/present`, the fact cards, the diagram card, both section panels, the section nav, every round bar button and the footer are glass. About 25 `glass` and 8 `glass-dark` uses across `src/`, and the `white` and `glass` button variants in `components/ui.tsx` are glass too | High |
| Coloured light blobs behind everything (#12, light version) | `.ground`, `.ground-wide` and `.ground-home` lay two or three radial gradients of gold and blue over `#f4f6fa` so the glass has something to blur. `.ground-patient` still carries mint-green blobs (`rgb(196 241 201)`) from an earlier direction | High |
| One big radius and one soft shadow on every box (#9) | Cards at 22 to 26 px, buttons 15 to 20 px, nav and chips `rounded-full` (76 uses). Every glass surface gets `--shadow-card` plus an inset white highlight. The radius tokens are all 16 px, but screens override them by hand (6, 9, 10, 12, 14, 16, 18, 22 and 24 px are all in use) | High |
| Rows of three equal cards (#5) | `/present` section 1: three fact cards (`@2xl:grid-cols-3`), then the three seen-states in another three-column row. Section 3: three assessment cards (`sm:grid-cols-3`) | Medium |
| Numbers in tinted discs (#5, #15) | The seven pipeline steps each sit in a `size-7 rounded-full bg-teal-50 text-teal-600` disc, a stock "how it works" pattern. The section-nav numbers repeat it | Medium |
| Pill tags and pill toggles (#10) | The camera-view tag on each assessment card (`rounded-full bg-teal-50 px-2.5 py-1 text-[12px] font-bold`), the pill-shaped section nav, the "Source: camera" pill. (The shared `Pill` component is already plain text with a dot, which is right) | Medium |
| No type scale (#15) | One page uses 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17 and 19 px, plus three `clamp()` headlines. Half-pixel steps read as tuned by eye, not designed | Medium |
| One popular geometric sans for everything (#2) | Manrope for display, body, labels and figures; the `.serif` class no longer means a serif. Headlines are bold and tight-tracked (`.display`: weight 650, −0.025 em), the commonest generated headline treatment. Mono is the system stack | Medium |
| Colours beyond the brand | Blue `#2E4A7D` for step numbers and tags, plus violet, sky, sand and green families, and avatar discs in six tints. The brand is navy, gold and white | Medium |
| A gradient on the primary button | `.btn-primary` is `linear-gradient(180deg, #1c2c50, #14213d)`: subtle, but part of the "every surface is lit" language | Low |
| Two icon sets (#24) | `lucide-react` (10 files) and Phosphor (10 files) side by side | Low |
| Token names that lie | `mint` holds the gold, `teal` holds blue, `wine` holds red. Invisible to users, but it is why colour drifts between passes | Low (code) |

What the app already does well, and should keep:

- **Real, specific copy.** "Estimating finger-joint movement from an ordinary camera." and a card titled "What is not claimed" are the opposite of generic hero copy (#7, #18).
- **A drawn hand built from the tracking model,** not stock imagery (#17), with a visual grammar for data quality: solid, dotted, none.
- **Honest labelling** of fictional, illustrative and synthetic data (#11), `tabular-nums` on figures, visible focus rings, and `prefers-reduced-motion` honoured.

**A warning for the board.** Fixing the glass by going cream with an italic serif accent word lands on tell #21. Going white with hairlines is the direction already rejected as too minimalist. The way out is substance: solid navy areas, a real type scale, the hand drawn large, and real data. That keeps the depth that blur and blobs were faking.

---

## 3. Health and medtech products that look premium

| Product | Type | Colour | Imagery and copy |
| --- | --- | --- | --- |
| [Oura](https://ouraring.com) | AkkuratLL grotesk with PP Editorial New (light and italic) for display | Warm beige and stone grounds (`#EDE9E4`, `#E7E0D9`), not tech blue ([2020 guidelines](https://static.ouraring.com/pdfs/Oura_BrandGuidelines_v1.pdf)) | The ring on real hands; app screens. In [Instrument's app redesign](https://instrument.com/work/oura-app), colour carries meaning and data has three depths: a glance, a day, a trend. A members' statistic states its sample size, says it is self-reported and carries a wellness disclaimer |
| [Whoop](https://www.whoop.com) | Proxima Nova for words, DIN Pro for numbers, all-caps headlines tracked +10% ([brand guidelines](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20%26%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf)) | Black and white brand; colour reserved for data (teal `#00F19F`; red, amber and green for recovery) | Pairs scientific credibility with athletes |
| Withings | Aeonik ([Dec 2025 snapshot](https://web.archive.org/web/20251231132436/https://www.withings.com/us/en/); the live site blocks reading) | Near-monochrome white and grey, small pink and violet accents | Validation claimed device by device, and clinicians named by speciality |
| [Function Health](https://www.functionhealth.com) | FT Base with Financier Display Light Italic | Cream (`#FEF9EF`), charcoal `#2A2B2F`, terracotta `#B05A36`; no clinical blue | Real member portraits, a map of lab locations, a results chart. Authority comes from named doctors, the Quest lab partnership and specific counts of tests and locations |
| [Flo](https://flo.health) | Roboto and Inter only, the most generic set-up here | White, teal `#0E7270`, pink `#FF5A7D` | Trust is carried by words, not design: medical review by named experts, Anonymous Mode, a privacy portal, a page for clinicians |
| [Headspace](https://www.headspace.com) | Custom Headspace Apercu (Colophon) and Apercu Mono; 2024 rebrand in-house with Italic Studio ([It's Nice That](https://itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424)) | Orange kept, palette widened, contrast tuned for accessibility; explicitly a move away from the blues and greys of mental healthcare | Characters that now show stress and sadness as well as joy; a typeface chosen to move between playful and clinical |
| Sword Health | Figtree ([Dec 2025 snapshot](https://web.archive.org/web/20251231150121/https://swordhealth.com/); not confirmed live) | Coral `#FF8283` and blue `#5993EA` on ink `#1F222C`, warm off-whites; 2022 rebrand "softened" the apps ([release](https://rss.globenewswire.com/news-release/2022/06/30/2472119/0/en/SWORD-HEALTH-LAUNCHES-A-NEW-BRAND-THAT-EMBODIES-ITS-VISION-TO-FREE-THE-WORLD-FROM-PAIN.html)) | Human clinicians plus AI as the message. Sword bought Kaia in January 2026 ([Fierce Healthcare](https://www.fiercehealthcare.com/ai-and-machine-learning/sword-health-buys-kaia-health-285m-deal-expand-its-footprint-us-germany)) |
| [Hinge Health](https://www.hingehealth.com) | Brown LL with DM Sans | "Evergreen" primary ([brand post](https://www.hingehealth.com/resources/articles/meet-the-new-hinge-health-brand/)) on cream `#FDFAF5`, deep green, a lime accent | Real members exercising at home; outcome claims footnoted to a named study; the [app redesign post](https://www.hingehealth.com/resources/articles/where-quality-care-meets-intentional-design-reimagining-the-hinge-health-app/) frames trust as the currency of healthcare |
| [Kaia Health](https://kaiahealth.com) | Custom Kaia Grotesk with Space Grotesk | **Navy `#0F2D5A` with an amber `#F3B241` accent: the nearest palette to Ntact's** | Icons and illustration, no people; trial counts, in-house physiotherapists, CE, ISO 13485 and HITRUST marks |
| [Apple Health](https://www.apple.com/health/) | SF Pro Display and Text | — | Privacy and research given their own sections. The [HealthKit HIG](https://developer.apple.com/design/human-interface-guidelines/healthkit) says to ask for data only when needed, explain why in a few sentences, and never use Activity rings as decoration or recolour them |
| [Eight Sleep](https://www.eightsleep.com) | Neue Montreal with IBM Plex Mono | Dark, moody; the app uses a dark-toned palette ([Anagrama](https://www.anagrama.com/project/eight)) | — |
| [Levels](https://www.levels.com) | TT Hoves with GT Sectra Fine | — | Labels its own statistics as not a clinical trial; says data is not sold |
| Neko Health | Bespoke typeface, a dot-cloud motif for the body scan, calm pastel imagery ([Bedow](https://bedow.se/work/neko-health)); 2024 site loaded IBM Plex Sans and Mono ([snapshot](https://web.archive.org/web/2024/https://www.nekohealth.com/)) | Pastels | — |
| NHS | Frutiger with an Arial fallback ([typography](https://service-manual.nhs.uk/design-system/styles/typography)) | NHS blue `#005EB8`, text `#212B32` ([colour](https://service-manual.nhs.uk/design-system/styles/colour)) | Deliberate plainness as the trust signal |

### Patterns that read as trustworthy, not generic

1. **A workhorse grotesk plus one face with character,** usually a serif for display or a mono for numbers: Oura, Function, Levels, Eight Sleep, Neko, Whoop. Flo, on Roboto and Inter, is the generic outlier.
2. **One neutral ground, one accent, colour that means something.** Whoop's colour exists only for data; Apple fixes the ring colours; Withings is near-monochrome. For Ntact: gold marks one thing only.
3. **Warm neutrals rather than clinical white:** Oura, Function, Hinge, Sword, and Headspace's stated move away from blue and grey. (Mind tell #21: warm ground yes, italic accent-word headline no.)
4. **Numbers set as type,** often in their own numeric or mono face: Whoop (DIN), Eight Sleep and Neko (Plex Mono), Headspace (Apercu Mono).
5. **Evidence that shows its source and its limits:** Hinge footnotes its study, Oura gives a sample size and says "self-reported", Levels says "not a clinical trial", Withings claims validation per device. Ntact's "What is not claimed" belongs to this family.
6. **Named people and institutions instead of stock photography:** Function's doctors and lab partner, Hinge's real members, real products in real hands (Oura).
7. **Privacy as a feature, in plain words:** Apple, Flo, Levels, Kaia. Ntact can say plainly that video stays on the device.
8. **Short, plain, second-person copy with no hype:** Oura, Levels, Hinge and, most of all, the NHS.

**Note on Kaia.** Kaia is navy with an amber accent and uses Space Grotesk, the font Anthropic names as the models' default "alternative". Ntact's navy and gold sit close to it, so Ntact's type and imagery have to do the distinguishing.

---

## 4. Fonts: free, self-hostable pairings

**Baseline today:** Manrope Variable (SIL OFL 1.1, [Google Fonts](https://fonts.google.com/specimen/Manrope)), bundled through `@fontsource-variable/manrope`. `package.json` also already lists Plus Jakarta Sans, Source Sans 3 and Source Serif 4, but only Manrope is imported (`src/main.tsx`).

**What to check in each:** the licence allows bundling in a public web app; it is on npm via Fontsource; it has **tabular figures**, so that joint angles line up and do not jitter as they change.

**History to respect:** a flat editorial direction with a serif was rejected earlier. A serif can return for headings, but in a layout with depth and colour, not on a flat white page.

| # | Headings | Text and UI | Figures | Character | Licence | npm (Fontsource) | Caution |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Source Serif 4 (optical sizes 8 to 60) | Source Sans 3 | Source Code Pro, or Source Sans' own tabular figures | A medical-journal register; matched serif and sans; tabular figures by default | OFL 1.1, Reserved Font Name "Source" ([serif](https://github.com/adobe-fonts/source-serif/blob/release/LICENSE.md), [sans](https://github.com/adobe-fonts/source-sans/blob/release/LICENSE.md)) | `@fontsource-variable/source-serif-4`, `@fontsource-variable/source-sans-3`, `@fontsource-variable/source-code-pro` | Widely used, so it needs careful setting. Already installed |
| 2 | Newsreader (optical sizes 6 to 72) | Hanken Grotesk | Both have tabular figures by default | Refined serif headlines over a calm grotesk | OFL 1.1 ([Newsreader](https://github.com/productiontype/Newsreader/blob/master/OFL.txt), [Hanken](https://github.com/marcologous/hanken-grotesk/blob/master/OFL.txt)) | `@fontsource-variable/newsreader`, `@fontsource-variable/hanken-grotesk` | Hanken has no proportional figures, so numbers in running text look a little gappy |
| 3 | Instrument Serif | Instrument Sans (width 75 to 100) | Geist Mono | Editorial, high-end consumer health | OFL 1.1 ([serif](https://github.com/Instrument/instrument-serif/blob/main/OFL.txt), [sans](https://github.com/Instrument/instrument-sans/blob/master/OFL.txt), [Geist](https://github.com/vercel/geist-font/blob/main/LICENSE.txt)) | `@fontsource/instrument-serif` (static), `@fontsource-variable/instrument-sans`, `@fontsource-variable/geist-mono` | The serif has one weight and no tabular figures: large headings only, never numbers. Its italic is the "AI beige" accent-word cliché (tell #21) |
| 4 | IBM Plex Sans (variable width and weight) | IBM Plex Sans | IBM Plex Mono; Plex Serif for occasional accents | Engineered and institutional; reads like an honest instrument | OFL 1.1, Reserved Font Name "Plex" ([licence](https://github.com/IBM/plex/blob/master/LICENSE.txt)) | `@fontsource-variable/ibm-plex-sans`, `@fontsource/ibm-plex-mono`, `@fontsource/ibm-plex-serif` | Strongly associated with IBM |
| 5 | Geist | Geist | Geist Mono | Swiss-precise and neutral; the mono makes excellent large readouts | OFL 1.1 ([licence](https://github.com/vercel/geist-font/blob/main/LICENSE.txt)) | `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` | Proportional digits by default (set `tabular-nums`). Everywhere in developer tools, so it reads "tech" more than "care" |
| 6 | Literata (optical sizes 7 to 72) | Atkinson Hyperlegible Next | Atkinson Hyperlegible Mono | The strongest accessibility story: Braille Institute designed Atkinson for low-vision readers; Literata adds warmth | OFL 1.1 ([Next](https://github.com/googlefonts/atkinson-hyperlegible-next/blob/main/OFL.txt), [Mono](https://github.com/googlefonts/atkinson-hyperlegible-next-mono/blob/main/OFL.txt), [Literata](https://github.com/googlefonts/literata/blob/main/OFL.txt)) | `@fontsource-variable/atkinson-hyperlegible-next`, `@fontsource-variable/atkinson-hyperlegible-mono`, `@fontsource-variable/literata` | Use the OFL builds, not the Braille Institute download, which has its own EULA ([Braille Institute](https://www.brailleinstitute.org/freefont/)). Tabular figures are not the default |
| 7 | Fraunces (soft axis about 50, "wonk" off) | Public Sans | Public Sans' tabular figures | A soft, warm display serif over a sans made for US government services | Fraunces OFL 1.1 ([licence](https://github.com/undercasetype/Fraunces/blob/master/OFL.txt)); Public Sans OFL 1.1 with CC0 changes ([licence](https://github.com/uswds/public-sans/blob/develop/LICENSE.md)) | `@fontsource-variable/fraunces`, `@fontsource-variable/public-sans` | Fraunces has no tabular figures (never use it for angles) and turns kitsch at heavy weights |
| 8 | Erode (Fontshare) | Satoshi (Fontshare) | Satoshi's tabular figures | High-contrast open serif over a modernist grotesk; the most "premium start-up" option | ITF Free Font License v2.0 ([licence](https://www.fontshare.com/licenses/itf-ffl), [Satoshi](https://www.fontshare.com/fonts/satoshi), [Erode](https://www.fontshare.com/fonts/erode)) | None, and the licence forbids publishing a package of them | See the licence note below. Erode has no tabular figures |

Also checked: **Mona Sans** (OFL with a Reserved Font Name; width 75 to 125; tabular figures available; good for wide headings), **Funnel Sans** and **Host Grotesk** (tabular figures by default), **Bricolage Grotesque** (too playful), **Albert Sans** and **DM Sans** (no tabular figures). General Sans, Switzer and Supreme are Fontshare faces without tabular figures.

### What the licences allow

- **SIL OFL 1.1** ([OFL](https://openfontlicense.org)): bundling and redistribution with the app are allowed if the copyright and licence notice travel with the files; the fonts cannot be sold on their own. For fonts with a Reserved Font Name (Source, Plex, Mona Sans), use Fontsource's prebuilt files as they are rather than re-subsetting under the same name ([OFL FAQ](https://openfontlicense.org/ofl-faq/)).
- **Fontshare's ITF Free Font License, v2.0** ([licence](https://www.fontshare.com/licenses/itf-ffl), read on 3 December 2026):
  - *Allowed:* commercial use at any scale, and self-hosting on your own servers for your own sites and apps via `@font-face`.
  - *Not allowed:* modifying the files (including subsetting, converting or renaming); distributing them through a repository, a public server, a font library or a package; passing them to contractors; offering them as a choice to third-party users.
  - *In practice:* serving the WOFF2 files exactly as supplied from the app is fine, but committing them to a **public** Git repository or an npm package counts as distribution. A Fontshare pairing needs the files kept out of a public repo and any subsetting step switched off. The licence has changed between versions, so keep a dated copy.

**Shortlist for the board:** pairings 2, 4 and 6 give three clearly different voices (refined editorial, honest instrument, accessible and warm) with no licence complications and tabular figures for the angles.

---

## 5. Hand therapy language and coaching

### Terms

UK leaflets say **"range of movement"** rather than "range of motion" ([UH Sussex](https://www.uhsussex.nhs.uk/resources/range-of-movement-hand-exercises/), [RUH Bath](https://www.ruh.nhs.uk/patients/patient_information/HTH021_Hand_Exercises.pdf)). A **hand therapist** is a registered occupational therapist or physiotherapist who specialises in the hand ([BAHT](https://www.hand-therapy.co.uk/patients/what_is_hand_therapy.aspx)); BAHT's credential is Accredited Hand Therapist, AHT ([BAHT](https://hand-therapy.co.uk/health_professionals/baht_accreditation/becoming_an_accredited_hand_therapist.aspx)).

| Term | What it means | Source |
| --- | --- | --- |
| ROM; active and passive (AROM, PROM) | How far a joint moves. Active is moved by the person's own muscles; passive is moved by someone or something else, and is usually larger | [Physiopedia](https://www.physio-pedia.com/Assessing_Range_of_Motion) |
| MCP, PIP, DIP; IP and CMC (thumb) | The knuckle, the middle joint and the end joint of a finger; the thumb has one IP joint and a CMC joint at its base. Leaflets use the plain words | [Sherwood Forest](https://sfh-tr.nhs.uk/media/vqpej21i/pil202607-07-htfe-hand-therapy-finger-exercises.pdf), [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/) |
| Goniometry | Measuring a joint's angle with a protractor-like tool, for fingers usually placed over the back of the joint. ASHT recommends dorsal placement; evidence for its reliability is limited | [ASHT](https://asht.org/node/398), [van Kooij 2017](https://pubmed.ncbi.nlm.nih.gov/28389132/) |
| Total active motion (TAM); total passive motion (TPM) | For one finger, the MCP, PIP and DIP flexion added up, minus any extension deficits (the ASSH method), often given as a percentage of the other hand. TPM is the same with the joints moved passively. **260° is the top of the "excellent" band (220 to 260°) in the classic grading table, not a population normal** | [handsurgeryresource](https://handsurgeryresource.net/total-active-rom), [TPM](https://www.handsurgeryresource.net/total-passive-rom), [Eaton](https://eatonhand.com/clf/clf217.htm) |
| Composite flexion, full fist | All three finger joints bending together into a fist, each as far as it goes | [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/) |
| Hook fist | Knuckles straight, the middle and end joints bent; also "intrinsic minus", or "cat's claw" for children | [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/), [Royal Berkshire](https://royalberkshire.nhs.uk/media/qnrpa53n/finger-exercises-for-children_oct24.pdf) |
| Straight fist | Knuckles and middle joints bent, fingertips straight; some trusts say "flat fist" or "half fist" | [Plymouth](https://www.plymouthhospitals.nhs.uk/display-pil/pil-active-tendon-gliding-exercises-5881), [East Kent](https://leaflets.ekhuft.nhs.uk/tendon-glide-exercises/html), [Sherwood Forest](https://sfh-tr.nhs.uk/media/vqpej21i/pil202607-07-htfe-hand-therapy-finger-exercises.pdf) |
| Tabletop | Bent only at the knuckles, fingers straight: the "intrinsic plus" position; also "roof top", or "quacking duck" for children | [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/), [Sherwood Forest](https://sfh-tr.nhs.uk/media/vqpej21i/pil202607-07-htfe-hand-therapy-finger-exercises.pdf), [Royal Berkshire](https://royalberkshire.nhs.uk/media/qnrpa53n/finger-exercises-for-children_oct24.pdf) |
| Tendon gliding exercises | A set sequence of hand positions (straight, hook, full fist, straight fist, tabletop) so the tendons glide; NHS versions hold each about five seconds | [Wehbé 1987](https://pubmed.ncbi.nlm.nih.gov/3318478/), [East Kent](https://leaflets.ekhuft.nhs.uk/tendon-glide-exercises/html) |
| Pulp-to-palm distance (PPD) | In a fist, the distance in centimetres from the fingertip pad to the distal palmar crease; 0 means it touches. It agrees only moderately with goniometry | [MacDermid 2001](https://pubmed.ncbi.nlm.nih.gov/11560424/) |
| Kapandji opposition score | **1 to 10**: the thumb tip reaches ten landmarks in turn, from the side of the index finger's first segment (1) to the distal palmar crease (10) | [Kapandji 1986](https://pubmed.ncbi.nlm.nih.gov/3963909/), [summary](https://en.wikipedia.org/wiki/Kapandji_score) |
| Extension lag; flexion contracture | A lag: the finger straightens fully when helped but not on its own. A contracture: it will not straighten fully even when helped. Recorded as active and passive extension deficits | [Nordenskjöld 2018](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6206839/) |
| Blocking exercises | The other hand holds the finger just below one joint so that only that joint bends | [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/), [Sherwood Forest](https://sfh-tr.nhs.uk/media/vqpej21i/pil202607-07-htfe-hand-therapy-finger-exercises.pdf) |
| Stiffness, swelling (oedema), desensitisation, sensory relearning (re-education) | The everyday words in UK leaflets; the last two matter for Ntact's sensation side | [CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/), [Guy's and St Thomas'](https://guysandstthomas.nhs.uk/health-information/sensory-relearning-improve-feeling-your-hand) |

**What this means for Ntact's screens**

- **Names vary between trusts** (tabletop, roof top; straight fist, flat fist, half fist), so every movement needs its drawing, never a name alone.
- **Patients get the plain words** (knuckle, middle joint, end joint). Clinicians get MCP, PIP and DIP.
- **TAM is a goniometer measure.** If the app ever adds up its camera estimates, call the result an estimate of the joint total from the camera, never "TAM", and never show 260° as a normal.

### How good guidance is phrased (paraphrased from the sources)

- **Never force; stay within limits.** UH Sussex: "Do not force the movement. Work within your limits." ([UH Sussex](https://www.uhsussex.nhs.uk/resources/finger-exercises/))
- **A stretch, not pain.** Go to a gentle stretch and stay inside your pain limit ([QVH](https://www.qvh.nhs.uk/download/patient-information-leaflets/basic-finger-exercises)); take it only to the point of a stretch, hold briefly, avoid sharp pain ([Sherwood Forest](https://sfh-tr.nhs.uk/media/vqpej21i/pil202607-07-htfe-hand-therapy-finger-exercises.pdf)); mild discomfort, not pain ([RUH Bath](https://www.ruh.nhs.uk/patients/patient_information/HTH021_Hand_Exercises.pdf)).
- **Slow and gentle.** The exercises may feel uncomfortable but should not hurt; always move slowly ([East Kent](https://leaflets.ekhuft.nhs.uk/tendon-glide-exercises/html)).
- **What to do if it hurts.** Tightness is normal; if there is sharp pain, ease off or stop for a couple of days ([CUH](https://www.cuh.nhs.uk/patient-information/hand-therapy-active-finger-exercises/)). Pain lasting more than about half an hour afterwards may mean too much was done ([UH Sussex](https://www.uhsussex.nhs.uk/resources/range-of-movement-hand-exercises/)).
- **Pacing.** Start comfortably, build slowly, avoid "boom and bust" ([Moving Medicine](https://everybody.movingmedicine.ac.uk/symptom/musculoskeletal-pain/)); overdoing it and resting too much both feed a vicious cycle ([ESCAPE-pain](https://oruk.org/wp-content/uploads/2021/11/ESCAPE-pain-Participant-Infographic-October-2021.pdf)).
- **Apps.** Hinge Health's UK manual says to move at your own pace, stop if pain starts or worsens, and that the app does not diagnose ([Hinge Health](https://www.hingehealth.com/gb/en/user-manual/)). Its "comfortable but challenging" stretch wording does **not** fit Ntact's rules. Ascenti Reach and Kaia both tell users to stop on pain ([Ascenti](https://ascenti.co.uk/reach/instructions-for-use), [Kaia](https://kaiahealth.com/legal/instructions-for-use); both read from search extracts only).
- **No "no pain, no gain".** The CSP's myth-busting material says pain myths breed fear ([CSP](https://casestudies.csp.org.uk/system/files/myth_busters_leaflet_-_final.pdf)). No public pain wording was found for Sword, PhysiApp or Flok.

### Cue lines for Ntact

Calm, second person, British spelling. The app speaks about the camera, not as "I". No claims about progress.

| Moment | Cue |
| --- | --- |
| Set-up | Rest your forearm on the table and keep your wrist straight. |
| Set-up | Hold your hand about an arm's length from the camera, palm towards it. |
| Start | Start with your fingers as straight as is comfortable. |
| Composite fist | Bend all your fingers into a fist, as far as is comfortable. |
| Hook fist | Keep your knuckles straight and curl the end joints into a hook. |
| Tabletop | Bend only at your knuckles and keep your fingers straight, like a tabletop. |
| Opposition | Touch your thumb to each fingertip in turn, slowly. |
| Pace | Move slowly. There is no need to go further than feels comfortable. |
| Hold | Hold it there gently for a count of five. |
| Pain | A mild stretch is fine. If you feel sharp pain, stop and rest. |
| Release | Now slowly straighten your fingers and let your hand relax. |
| Tracking | The camera can't see your fingertips. Move your hand a little further away. |
| Tracking | Your hand has moved out of view. Bring it back to the middle. |
| Light | It's a bit dark. Try facing a window or switching on a lamp. |
| Finish | That's the set finished. Rest your hand for a moment. |
| Finish | If anything felt sore or unusual, mention it to your hand therapist. |

| Use | Avoid |
| --- | --- |
| as far as is comfortable; gently; slowly; rest; a mild stretch is fine | push; force; a bit further; through the pain; no pain, no gain |
| that's the set finished; recorded | you're improving; better than last time; recovery score; normal range |
| the camera can't see…; try… | error; failed; invalid; you did it wrong |
| estimate; how it was seen | measured; accurate; clinically proven; diagnosis |

---

## 6. Rules for Ntact

1. **Navy and white carry the interface; gold marks one thing per screen:** the assessed digit, the hold, or the primary action on navy. Retire the blue, violet, sky and sand families except as named data states.
2. **Gold is never text or a thin line on white.** It is about 1.9:1 against white. Gold on navy (about 8.5:1) and navy on gold (the same) are fine; navy on white is about 16:1.
3. **Glass only where something moves behind it,** such as bars over the camera picture. Static cards on a static ground are solid.
4. **No coloured light blobs on the ground.** Depth comes from solid navy areas, a clear type scale and the hand at size, not blur over gradients. Do not answer this by going white and empty (rejected as too minimalist), or cream with an italic accent word (the 2026 "AI beige" tell).
5. **A radius scale of three values,** for example 6 px for chips and inputs, 12 px for containers, full for round controls only. Not every group needs a container: use rules, columns and space as well.
6. **A type scale of six or seven whole-pixel steps,** with no half-pixel sizes, and a real jump between headline and body.
7. **Two typefaces at most, plus figures:** a heading face with character and a workhorse text face (shortlist: pairings 2, 4 and 6 in section 4). Joint angles always use tabular figures, in a face that has them.
8. **No rows of three equal cards and no numbers in tinted discs.** Show a sequence as a strip of drawings or a timeline, and let one item lead.
9. **Pills only for a state that changes or a data source** (live or paused; camera, illustrative or synthetic). Static labels are plain text.
10. **One icon set (Phosphor) and no emoji.** Drop `lucide-react`.
11. **The hand is the hero image:** drawn from the tracking model, large, in the `HandIllustration` style. No stock photographs, no 3D blobs, no generated imagery.
12. **Motion explains a movement or a change of state:** start, move, hold, return, a dial filling, a screen arriving. Nothing fades up on scroll, nothing bounces, and reduced motion gets still frames side by side.
13. **Every figure says where it came from and what it is not.** Keep the camera, illustrative and synthetic marks; no invented statistics, testimonials or normal ranges; never call a camera total "TAM".
14. **Patient words on the patient side, clinical words on the clinician side:** knuckle, middle joint and end joint, against MCP, PIP and DIP. Every named movement carries its drawing.
15. **Coaching is calm:** "as far as is comfortable", "slowly", "rest". Never "push", "force", "through the pain" or "you're improving". Tracking problems are the camera's fault, never the user's.
16. **Accessibility beats the award winners:** text contrast at least 4.5:1, 44 px touch targets, visible focus, status never by colour alone. Winners score lowest here; a health product cannot.
17. **One signature detail, done perfectly everywhere:** the "how the joint was seen" mark (solid, dotted, none), drawn identically on the hand, the dials and every table.
