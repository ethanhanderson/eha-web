import type { CaseStudy } from "./types.ts";

// Source: 08-Case-Studies/Case-Study-Worksheet-Ethan-Anderson.pdf (I7: no invented metrics).
// Shots are framed in Apple Design Resources bezels (git413-assets/MANIFEST.md).
export const caseStudies: readonly CaseStudy[] = [
  {
    id: "sunday-manager",
    name: "Sunday Manager",
    title: "Sunday Manager: Four Connected Web Apps That Run a Church’s Sunday Service",
    summary: "Four connected web apps that run a church’s Sunday service on one sign-in.",
    year: "2026",
    platform: "Web",
    role: "Product, design, and development",
    status: "Live",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "shadcn/ui", "Supabase", "Vercel"],
    objective:
      "The goal was to build a set of connected web apps that church staff and volunteers used to run Sunday services: planning worship sets and song charts, scheduling volunteers and teaching, messaging members, and managing access. I created it to give my church its own Sunday service tools in one place.",
    process: [
      "The AI agents turned the product idea into agent-first specs, then built from those specs and updated them as development progressed. The agents built the music app first.",
      "In February 2026 I moved it into a shared monorepo, where the agents added Services, Messaging, and Directory apps that shared one sign-in, design system, and database, with each app owning its own data.",
      "The agents built the suite with Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, and Supabase, and I hosted it on Vercel. I tested every feature and refined the design to my standard. The agents worked from design inspiration and human-written design skills and handled the repetitive checks against performance and quality targets.",
    ],
    results: [
      "I delivered Sunday Manager as four connected web apps with a shared sign-in. Music managed the song library, chord and vocal charts with transposing, weekly set lists, file import, exports, and set reminders. Services handled service plans, templates, and volunteer scheduling, and volunteers could accept or decline assignments. Messaging gave members an inbox with groups and email replies, and Directory managed member profiles, households, and access to each app.",
      "The music app went live on Vercel. The Sunday Manager repository is private, and its first app, Music, is public on GitHub. I completed it as a self-directed project with no client deadline or budget.",
    ],
    facts: [
      { value: "4", label: "Connected apps" },
      { value: "1", label: "Shared sign-in" },
      { value: "59", label: "Commits" },
    ],
    links: [
      {
        label: "Music app on GitHub",
        href: "https://github.com/ethanhanderson/ncbf-music-manager",
      },
    ],
    shots: [
      {
        device: "macbook",
        src: "/shots/sunday-manager/sm-macbook-01-home.webp",
        width: 2732,
        height: 1798,
        alt: "Sunday Manager Music app on a MacBook Pro: the home screen with an empty upcoming set and the song library table with play counts and chord charts.",
        caption: "Home screen with the upcoming set and the song library.",
      },
      {
        device: "macbook",
        src: "/shots/sunday-manager/sm-macbook-02-set.webp",
        width: 2732,
        height: 1798,
        alt: "Sunday Manager set editor for Sunday, December 21, 2025: four Christmas songs in order, each with an arrangement and notes, beside set info and an at-a-glance summary.",
        caption: "A weekly set list, ordered by drag, with an arrangement for each song.",
      },
      {
        device: "macbook",
        src: "/shots/sunday-manager/sm-macbook-03-song.webp",
        width: 2732,
        height: 1798,
        alt: "Sunday Manager song page for Joy To The World: lyrics split into labeled verses, with Lyrics, Chords, and Vocal tabs and a usage summary.",
        caption: "A song’s lyrics workspace, with chord and vocal charts one tab away.",
      },
      {
        device: "ipad",
        src: "/shots/sunday-manager/sm-ipad-mockup.webp",
        width: 1000,
        height: 1491,
        alt: "Sunday Manager on an iPad held on a lap, showing the song library.",
        caption: "The song library on iPad during planning.",
      },
    ],
    accent: "cobalt",
  },
  {
    id: "church-presenter",
    name: "Church Presenter",
    title: "Church Presenter: A Native Windows App That Puts Live Church Services on Screen",
    summary:
      "A native presentation app that puts lyrics, media, and stage displays on screen during live services.",
    year: "2026",
    platform: "Windows",
    role: "Architecture, design, and development",
    status: "In development",
    stack: ["C#", ".NET 10", "WinUI 3", "Windows App SDK"],
    objective:
      "The goal was to build a native presentation app for Windows and Mac that put song lyrics, media, and stage displays on screen during live church services, with a slide editor modeled on modern design tools. I created it as a faster alternative to ProPresenter, a presentation app that many churches use, and to extend my skills from web development into native desktop apps.",
    process: [
      "The AI agents turned the product idea into agent-first specs, using ProPresenter’s documented features as the reference and updating the specs as development progressed. Before the agents built any features, I defined the architecture as six systems covering content, cues, shows, live state, output, and control.",
      "The agents began the app in Tauri and then moved it to a native WinUI 3 app on .NET 10 in C#. They kept its live presentation logic separate from the Windows interface so a Mac version could reuse it. I modeled the slide editor on Figma, with layers, an inspector panel, and direct control over fills, strokes, and effects.",
      "I tested every feature and refined the design to my standard. The agents worked from design inspiration and human-written design skills and handled the repetitive work: about 70 test files, latency benchmarks, and a script that built and launched the packaged app before each review.",
    ],
    results: [
      "I delivered Church Presenter as a working Windows app that ran the main parts of a live service. It showed each song or message’s slides in order, sent the live slide to a second screen for the audience, played videos and images, and ran countdown timers. It applied consistent styles and transitions and saved each presentation in its own file format.",
      "The Figma-style slide editor remained in active development. The code is public on GitHub. I completed it as a self-directed project with no client deadline or budget.",
    ],
    facts: [
      { value: "6", label: "Core systems" },
      { value: "~70", label: "Test files" },
      { value: ".NET 10", label: "Runtime" },
    ],
    links: [
      { label: "Code on GitHub", href: "https://github.com/ethanhanderson/church-presenter" },
    ],
    shots: [
      {
        device: "display",
        src: "/shots/church-presenter/cp-studio-display-01-show-view.webp",
        width: 2732,
        height: 2105,
        alt: "Church Presenter Show view on a display: a playlist of service items on the left, a grid of colored slide thumbnails with the live chorus outlined in green, and the audience output preview on the right.",
        caption: "The main presenting screen, with slide thumbnails and a live output preview.",
      },
      {
        device: "display",
        src: "/shots/church-presenter/cp-studio-display-02-slide-editor.webp",
        width: 2732,
        height: 2105,
        alt: "Church Presenter slide editor on a display, editing verse 1 of the song Rooted in Your Love with layers and an inspector panel.",
        caption: "The Figma-style slide editor, with layers and an inspector.",
      },
      {
        device: "display",
        src: "/shots/church-presenter/cp-studio-display-03-audience-output.webp",
        width: 2732,
        height: 2105,
        alt: "Church Presenter full-screen audience output showing song lyrics on a dark background.",
        caption: "The audience output that the second screen shows.",
      },
    ],
    accent: "violet",
  },
  {
    id: "pickleball",
    name: "Pickleball Scorekeeper",
    title: "Pickleball Score-Keeping App: One Live Score on iPhone and Apple Watch",
    summary: "One live score and serving order, kept in sync between iPhone and Apple Watch.",
    year: "2025",
    platform: "iOS · watchOS",
    role: "Design and development",
    status: "Prototype",
    stack: ["Swift", "SwiftUI", "SwiftData", "WatchConnectivity", "HealthKit", "XCTest"],
    objective:
      "The goal was to build an iPhone and Apple Watch app that kept score and serving order from either device, with the two staying in sync in real time and each game saved for later review. I created it because players easily lose track of the called score in pickleball mid-game, and as my first step from web development into native Apple apps.",
    process: [
      "The AI agents turned the product idea into agent-first specs, then built from those specs and updated them as development progressed. The key decision concerned how the phone and watch stayed in agreement during a live game: the devices exchanged small score updates plus full snapshots, and a timer-drift fix kept the game clock identical on both.",
      "The agents built a shared core for game rules, scoring, and sync, with separate iPhone and Apple Watch layers on top, in Swift and SwiftUI with on-device storage in SwiftData. I borrowed the design from Apple’s own apps, with live scores on the lock screen, a watch session that stayed open like a workout, and stats screens modeled on fitness apps.",
      "I tested every feature in real games and refined the design to my standard, while the agents ran unit tests on serving rules, sync, and timer drift, plus automated UI tests on both devices.",
    ],
    results: [
      "I delivered the app as a working prototype for iPhone and Apple Watch. It kept score live from either device with real-time sync, set up games from saved presets, tracked players, saved game history, ran group play and tournament brackets, and showed stats.",
      "I completed it as a self-directed project with no client deadline or budget, and I did not release it on the App Store. The code is public on GitHub.",
    ],
    facts: [
      { value: "2", label: "Devices in sync" },
      { value: "67", label: "Commits" },
      { value: "5", label: "Core test suites" },
    ],
    links: [
      { label: "Code on GitHub", href: "https://github.com/ethanhanderson/PickleballGameTracker" },
    ],
    shots: [
      {
        device: "iphone",
        src: "/shots/pickleball/pgt-iphone-06-live-scoring.webp",
        width: 783,
        height: 1600,
        alt: "Pickleball app on iPhone during a live doubles game: a running timer, the score 5 to 4, and large buttons to log faults and points.",
        caption: "Live scoring with the game clock, the serving team, and one-tap rally outcomes.",
      },
      {
        device: "iphone",
        src: "/shots/pickleball/pgt-iphone-01-games-catalog.webp",
        width: 783,
        height: 1600,
        alt: "Pickleball app Games tab with quick-start game presets and a live game bar showing 5 to 4.",
        caption: "Game presets, with the live game pinned above the tab bar.",
      },
      {
        device: "iphone",
        src: "/shots/pickleball/pgt-iphone-08-statistics.webp",
        width: 783,
        height: 1600,
        alt: "Pickleball app Statistics tab with win rate, serve win percentage, trends, and streaks.",
        caption: "Statistics modeled on fitness apps: win rate, serving, trends, and streaks.",
      },
    ],
    accent: "cyan",
  },
];
