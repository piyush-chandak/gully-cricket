# Gully Cricket — Live Sync Architecture & Performance Guide

This document explains how **Gully Cricket** shares live scores between the **Host** (scorer) and **Viewers** without a custom backend, how **STUN** and **TURN** work, why slowness can happen on mobile networks, and how to make it faster.

---

## 1. High-Level Architecture

Gully Cricket uses **PeerJS (WebRTC DataChannels)** for peer-to-peer (P2P) communication directly between the Host's phone and each Viewer's phone (up to `MAX_VIEWERS = 5`).

```
  [Viewer Phone]                                         [Host Phone (Scorer)]
        |                                                         |
        |--- 1. Connect to PeerJS Signaling (0.peerjs.com) ------>|
        |<-- 2. Exchange SDP + STUN Public IP/Port (ICE) -------->|
        |                                                         |
        |=== 3. Direct WebRTC DataChannel (JSON over SCTP) ======|
        |--- JOIN { name } -------------------------------------->|
        |<-- SYNC_STATE { match, viewers, hostName, celeb } ------|
        |<-- SYNC_STATE (on every run / wicket / over / edit) ----|
        |--- PING { ts } ---------------------------------------->|
        |<-- PONG { ts } -----------------------------------------|
        |--- REACT { reaction, from } --------------------------->|
        |<-- REACT_BROADCAST { id, reaction, from } --------------|
```

### What Happens During a Match
1. **Signaling (Handshake Only)**:
   - When the Host taps **Live -> Create Live Match Room**, `useLivePeer.ts` creates a `Peer` with a generated ID (`gully-xxxxxx`) on PeerJS's cloud signaling server (`0.peerjs.com`).
   - When a Viewer scans the QR code (`/#/watch/gully-xxxxxx`), their browser connects to `0.peerjs.com` only to exchange connection metadata (SDP + ICE candidates). Once connected, **score data does not pass through `0.peerjs.com`**.
2. **Direct P2P DataChannel**:
   - After the handshake, the Host and Viewer communicate directly over a WebRTC `DataConnection` (`reliable: true`, `serialization: 'json'`).
   - Every score action in `useMatchController.ts` triggers `syncRef.current(nextMatch, celebration)` immediately, which calls `broadcastToViewers` to send `SYNC_STATE` to all open viewer connections.
3. **Host Disconnect & Auto-Reconnect**:
   - Viewers send `LEAVE` on button click or `pagehide`/`beforeunload`.
   - The Host also monitors `iceConnectionState` (`disconnected`, `failed`, `closed`) to prune dropped viewers.
   - If a Viewer's network switches (Wi-Fi <-> 4G/5G), `useLivePeer.ts` retries with exponential backoff (`1s -> 2s -> 4s -> 8s`, up to 4 attempts).

---

## 2. How STUN and TURN Work

Mobile phones sit behind routers and telecom firewalls (NAT). Two phones usually do not know their public IP addresses, so WebRTC uses **ICE** with **STUN** and **TURN**:

### STUN (Session Traversal Utilities for NAT) — *Currently Enabled*
- **What it does**: A STUN server (`stun:stun.l.google.com:19302` and `stun1.l.google.com:19302`) acts like a mirror. Your phone asks *"What is my public IP and port?"*, STUN replies, and your phone shares that address with the other player.
- **Cost**: **Free** (Google hosts public STUN servers with no bandwidth relaying).
- **Limitation**: STUN only helps establish a direct connection. If a strict mobile carrier (Symmetric NAT on 4G/5G) or a public Wi-Fi router with **AP Isolation** blocks direct incoming packets, STUN alone cannot punch through.

### TURN (Traversal Using Relays around NAT) — *Not Currently Enabled*
- **What it does**: When a direct P2P path fails, a TURN server acts as a **relay** in the middle: `Host -> TURN Server -> Viewer`.
- **Cost**: **Paid / Metered** because all live traffic flows through the TURN server's bandwidth.
- **When you need it**: Whenever two players are on strict cellular networks (Symmetric NAT) or restrictive corporate/public Wi-Fi where STUN fails or times out.


---

## 3. Tips, Tricks & Troubleshooting (On the Ground)

### Quick Tips for Best Performance
- **Phone Hotspot Trick (Zero TURN Needed)**: If two phones on separate 4G/5G mobile data networks fail to connect (due to strict carrier Symmetric NAT), turn on a **Mobile Hotspot** on one phone and connect all other players to it. Same local network = instant connection with `<20ms` ping!
- **Enable "Keep Screen Awake" (Host)**: Open **Match Controls (⚙️)** and turn on **Keep Screen Awake** so the Host's phone doesn't lock mid-over and pause WebRTC sockets.
- **Stay Within 5 Viewers**: The `MAX_VIEWERS = 5` cap prevents the Host's mobile upload link and battery from getting overloaded.
- **Use HTTPS on Mobile**: GitHub Pages (`https://...`) works out of the box. If testing locally from laptop to phone, `http://192.168.x.x:5173` is treated as insecure by mobile browsers—use an HTTPS tunnel or test on `localhost`.

### Common Issues & Fixes

| Issue | Why It Happens | How to Fix |
| :--- | :--- | :--- |
| **Viewer stuck on "Connecting..." / Timeout** | Both phones are on strict 4G/5G Symmetric NAT without a TURN server or testing over `http://192.168.x.x`. | Connect both phones to the **same Wi-Fi or Phone Hotspot**, use **HTTPS** or configure a TURN server in `.env`. |
| **Room Not Found (`peer-unavailable`)** | Host closed the browser tab, refreshed the page or stopped the broadcast. | Host should tap **Live -> Create Live Match Room** again and share the new QR code. |
| **Room Is Full** | 5 viewers are already connected to the Host. | Ask an inactive viewer to tap **Leave** so another player can join. |
| **Host Offline Banner Appears** | Host's phone lost internet or switched towers. | Scoring still saves locally; once internet returns, the Host auto-reconnects and Viewers can tap **Refresh**. |
| **Viewer Shows Old UI / Cached Version** | Service Worker cached an older build. | Tap **Reload** on the `"New app update available!"` banner at the top of the screen. |
