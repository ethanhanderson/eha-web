import type { CaseStudy, DeviceShot } from "./types.ts";

// Source: 08-Case-Studies/Case-Study-Worksheet-Ethan-Anderson.pdf (I7: no invented metrics).
// Screens are framed in Apple Design Resources bezels (git413-assets/MANIFEST.md). The feature row looks into
// these framed screens at a larger scale (FeatureView), so no screen is cropped or re-exported. Facts keep only
// what a reviewer cares about.

const SM_HOME: DeviceShot = {
  device: "macbook",
  src: "/shots/sunday-manager/sm-macbook-01-home.webp",
  width: 3860,
  height: 2540,
  alt: "Sunday Manager Music app on a MacBook Pro: the home screen with an empty upcoming set and the song library table with play counts and chord charts.",
  caption: "Home screen with the upcoming set and the song library.",
};
const SM_SET: DeviceShot = {
  device: "macbook",
  src: "/shots/sunday-manager/sm-macbook-02-set.webp",
  width: 3860,
  height: 2540,
  alt: "Sunday Manager set editor for Sunday, December 21, 2025: four Christmas songs in order, each with an arrangement and notes, beside set info and an at-a-glance summary.",
  caption: "A weekly set list, ordered by drag, with an arrangement for each song.",
};
const SM_SONG: DeviceShot = {
  device: "macbook",
  src: "/shots/sunday-manager/sm-macbook-03-song.webp",
  width: 3860,
  height: 2540,
  alt: "Sunday Manager song page for Joy To The World: lyrics split into labeled verses, with Lyrics, Chords, and Vocal tabs and a usage summary.",
  caption: "A song’s lyrics workspace, with chord and vocal charts one tab away.",
};
const CP_SHOW: DeviceShot = {
  device: "display",
  src: "/shots/church-presenter/cp-studio-display-01-show-view.webp",
  width: 3600,
  height: 2773,
  alt: "Church Presenter Show view on a display: a playlist of service items on the left, a grid of colored slide thumbnails with the live chorus outlined in green, and the audience output preview on the right.",
  caption: "The main presenting screen, with slide thumbnails and a live output preview.",
};
const CP_EDITOR: DeviceShot = {
  device: "display",
  src: "/shots/church-presenter/cp-studio-display-02-slide-editor.webp",
  width: 3600,
  height: 2773,
  alt: "Church Presenter slide editor on a display, editing verse 1 of the song Rooted in Your Love with layers and an inspector panel.",
  caption: "The Figma-style slide editor, with layers and an inspector.",
};
const PGT_LIVE: DeviceShot = {
  device: "iphone",
  src: "/shots/pickleball/pgt-iphone-06-live-scoring.webp",
  width: 1350,
  height: 2760,
  alt: "Pickleball app on iPhone during a live doubles game: a running timer, the score 5 to 4, and large buttons to log faults and points.",
  caption: "Live scoring with the game clock, the serving team, and one-tap rally outcomes.",
};
const PGT_GAMES: DeviceShot = {
  device: "iphone",
  src: "/shots/pickleball/pgt-iphone-01-games-catalog.webp",
  width: 1350,
  height: 2760,
  alt: "Pickleball app Games tab with quick-start game presets and a live game bar showing 5 to 4.",
  caption: "Game presets, with the live game pinned above the tab bar.",
};
const PGT_STATS: DeviceShot = {
  device: "iphone",
  src: "/shots/pickleball/pgt-iphone-08-statistics.webp",
  width: 1350,
  height: 2760,
  alt: "Pickleball app Statistics tab with win rate, serve win percentage, trends, and streaks.",
  caption: "Statistics modeled on fitness apps: win rate, serving, trends, and streaks.",
};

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
      "I hosted the suite on Vercel, tested every feature, and refined the design to my standard. The agents worked from design inspiration and human-written design skills and handled the repetitive checks against performance and quality targets.",
    ],
    results: [
      "Music managed the song library, chord and vocal charts with transposing, weekly set lists, file import, exports, and set reminders. Services handled service plans, templates, and volunteer scheduling, and volunteers could accept or decline assignments. Messaging gave members an inbox with groups and email replies, and Directory managed member profiles, households, and access to each app.",
      "The music app went live. The Sunday Manager repository is private, and its first app, Music, is public on GitHub. It was a self-directed project with no client deadline or budget.",
    ],
    facts: [{ value: "4", label: "Connected apps" }],
    links: [
      {
        label: "Music app on GitHub",
        href: "https://github.com/ethanhanderson/ncbf-music-manager",
      },
    ],
    cover: SM_HOME,
    features: [
      {
        shot: SM_HOME,
        zoom: 1.35,
        x: 0,
        y: 0,
        alt: "The top-left corner of the MacBook: the macOS menu bar, the Sunday Manager sidebar with recent sets and songs, and the Home screen with the upcoming set and the song library.",
        caption: "Top left: sidebar, home screen, and library",
      },
      {
        shot: SM_SET,
        zoom: 1.35,
        x: 0.259,
        y: 0,
        alt: "The top-right corner of the MacBook: the menu bar clock above the set’s info, its at-a-glance checks, and the setlist editor.",
        caption: "Top right: set info and at-a-glance checks",
      },
      {
        shot: SM_HOME,
        zoom: 1.35,
        x: 0.259,
        y: 0.296,
        alt: "The bottom-right corner of the MacBook: the song library table with themes, times played, chord charts, and the last-played date for each song.",
        caption: "Bottom right: song library with play counts",
      },
      {
        shot: SM_SET,
        zoom: 1.35,
        x: 0,
        y: 0.296,
        alt: "The bottom-left corner of the MacBook: the sidebar beside the setlist editor, where each song has a drag handle, an arrangement, and notes.",
        caption: "Bottom left: setlist editor",
      },
      {
        shot: SM_SONG,
        zoom: 1.1,
        x: 0.045,
        y: 0,
        alt: "The top edge of the MacBook with the camera notch: the Joy To The World song page with Lyrics, Chords, and Vocal tabs above color-coded verses.",
        caption: "Top edge: lyrics, chords, and vocal charts",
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
    stack: ["C#", "WinUI 3", "Windows App SDK"],
    objective:
      "The goal was to build a native presentation app for Windows and Mac that put song lyrics, media, and stage displays on screen during live church services, with a slide editor modeled on modern design tools. I created it as a faster alternative to ProPresenter, a presentation app that many churches use, and to extend my skills from web development into native desktop apps.",
    process: [
      "The specs used ProPresenter’s documented features as the reference. Before the agents built any features, I defined the architecture: content, cues, shows, live state, output, and control.",
      "The agents began the app in Tauri and then moved it to a native Windows app. They kept its live presentation logic separate from the Windows interface so a Mac version could reuse it. I modeled the slide editor on Figma, with layers, an inspector panel, and direct control over fills, strokes, and effects.",
      "The agents handled the repetitive work: the test suite, latency benchmarks, and a script that built and launched the packaged app before each review.",
    ],
    results: [
      "The working app ran the main parts of a live service. It showed each song or message’s slides in order, sent the live slide to a second screen for the audience, played videos and images, and ran countdown timers. It applied consistent styles and transitions and saved each presentation in its own file format.",
      "The Figma-style slide editor remained in active development.",
    ],
    facts: [{ value: ".NET 10", label: "Runtime" }],
    links: [
      { label: "Code on GitHub", href: "https://github.com/ethanhanderson/church-presenter" },
    ],
    cover: CP_SHOW,
    features: [
      {
        shot: CP_SHOW,
        zoom: 1.416,
        x: 0,
        y: 0,
        alt: "The top-left corner of the display: the toolbar, libraries and playlists, and the pre-service countdown slides.",
        caption: "Top left: playlists and pre-service slides",
      },
      {
        shot: CP_SHOW,
        zoom: 1.416,
        x: 0.293,
        y: 0,
        alt: "The top-right corner of the display: the audience preview of the live lyrics above the output controls.",
        caption: "Top right: live output preview and controls",
      },
      {
        shot: CP_EDITOR,
        zoom: 1.416,
        x: 0,
        y: 0.2,
        alt: "The bottom-left corner of the display: the slide editor’s section list beside the canvas with the verse lyrics, above the Windows taskbar.",
        caption: "Bottom left: slide editor with the song’s sections",
      },
      {
        shot: CP_SHOW,
        zoom: 1.416,
        x: 0.293,
        y: 0.2,
        alt: "The bottom-right corner of the display: song slides colored by section, the transition bar, and the taskbar clock.",
        caption: "Bottom right: song slides and output controls",
      },
      {
        shot: CP_EDITOR,
        zoom: 1.416,
        x: 0.147,
        y: 0,
        alt: "The top edge of the display: the slide editor canvas with the verse lyrics in large type, beside the inspector.",
        caption: "Top edge: slide canvas and inspector",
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
      "The key decision concerned how the phone and watch stayed in agreement during a live game: the devices exchanged small score updates plus full snapshots, and a timer-drift fix kept the game clock identical on both.",
      "The agents built a shared core for game rules, scoring, and sync, with separate iPhone and Apple Watch layers on top. I borrowed the design from Apple’s own apps, with live scores on the lock screen, a watch session that stayed open like a workout, and stats screens modeled on fitness apps.",
      "I tested every feature in real games, while the agents ran unit tests on serving rules, sync, and timer drift, plus automated UI tests on both devices.",
    ],
    results: [
      "Either device kept score live, and the app set up games from saved presets, tracked players, saved game history, ran group play and tournament brackets, and showed stats.",
      "I did not release it on the App Store.",
    ],
    facts: [{ value: "2", label: "Devices in sync" }],
    links: [
      { label: "Code on GitHub", href: "https://github.com/ethanhanderson/PickleballGameTracker" },
    ],
    cover: PGT_LIVE,
    features: [
      {
        shot: PGT_LIVE,
        zoom: 0.819,
        x: -0.1105,
        y: 0,
        alt: "The top of the iPhone: the Dynamic Island above the game clock, both teams’ scores, and the first rally buttons.",
        caption: "Top: live score and game clock",
      },
      {
        shot: PGT_LIVE,
        zoom: 0.819,
        x: -0.1105,
        y: 0.253,
        alt: "The bottom of the iPhone: rally outcome buttons for faults, out of bounds, kitchen, net, and double bounce, above Pause Game.",
        caption: "Bottom: one-tap rally outcomes",
      },
      {
        shot: PGT_GAMES,
        zoom: 0.819,
        x: -0.1105,
        y: 0,
        alt: "The top of the iPhone: the Games tab with its Quick Start presets.",
        caption: "Top: game presets",
      },
      {
        shot: PGT_GAMES,
        zoom: 0.819,
        x: -0.1105,
        y: 0.253,
        alt: "The bottom of the iPhone: more presets and the live game pinned above the tab bar, showing 5 to 4.",
        caption: "Bottom: live game above the tab bar",
      },
      {
        shot: PGT_STATS,
        zoom: 0.819,
        x: -0.1105,
        y: 0,
        alt: "The top of the iPhone: the Statistics tab with win rate, serving, trends, and streaks.",
        caption: "Top: statistics",
      },
    ],
    accent: "cyan",
  },
];
