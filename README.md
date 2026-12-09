# Gully Cricket — Har Ball Ka Hisaab

A mobile-first **Neubrutalist** cricket scorecard web app & offline-ready PWA built with **React, TypeScript, and Vite**. Designed for street, turf, and box cricket with one-tap scoring, custom gully rules, and live peer-to-peer score sharing via QR code.

Live App: [https://piyush-chandak.github.io/gully-cricket/](https://piyush-chandak.github.io/gully-cricket/)
Architecture & Live Sync Guide: [ARCHITECTURE.md](./ARCHITECTURE.md)

## Features

- **One-Tap Ball-by-Ball Scoring**: Score `0, 1, 2, 3, 4, 6`, `Wicket`, `Wide`, `No-Ball`, `Bye`, and `Leg Bye` with instant `Undo` (up to 50 steps) and a **Quick Ball Editor** by tapping any ball chip.
- **Custom Street & Box Cricket Rules**:
  - Custom overs (or unlimited) with live total-ball count
  - Configurable `Wide` & `No-Ball` run values
  - **Free Hit** on No-Ball, **Last Man Batting**, **Baby Over** (end over early when changing bowler), **Retire Hurt**, **1-Tip 1-Hand Out**, **Double-Run Last Over (2x)**, **Wall / Zone Bonus**, and **Super Over** tie-breakers
- **Live Score Broadcasting (PeerJS / WebRTC)**:
  - Create a live room with a scannable **QR Code** and join link (up to 5 viewers)
  - Real-time score, over, and celebration sync across host and viewer screens
  - Viewer **Ping & Signal** monitor, **Auto-Reconnect** with exponential backoff, **Host Offline** alert, and **Google Meet-style Live Cheer Reactions** (`Clap`, `Fire`, `Boom`, `Howzat`) with sound effects
- **Scorecard, Charts & Career Leaderboard**:
  - 2-innings target chase with **Target**, **Runs Needed**, and **Required Run Rate (RRR)**
  - Live **Partnership** tracker, **Over-by-Over** timeline, **Run Worm** chart, and tabular **WhatsApp** match summary export
  - **Career Leaderboard** with **Orange Cap**, **Purple Cap**, and **Gully MVP** rankings across saved matches
- **Squads, Coin Toss & Offline PWA**:
  - Squad roster management with **Common Player (Both Teams)** and **Random Split**
  - Animated **Digital Coin Toss** using `crypto.getRandomValues`
  - **Light / Dark** themes, **Screen Wake Lock**, 8-bit retro sound effects, haptic vibration on wickets/boundaries, and `localStorage` persistence
  - Installable on Android & iOS with Service Worker update prompts

## License

Built by [Piyush Chandak](https://piyush-chandak.github.io).
