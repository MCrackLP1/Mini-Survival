# 🎬 Scene Transition System

## Übersicht

Ich habe ein professionelles Übergangssystem zwischen den Szenen implementiert, das dem Spiel ein AAA-Game-Feeling verleiht!

## ✨ Neue Features

### 1. **SceneTransition System** (`src/ui/SceneTransition.ts`)

Ein komplettes Übergangssystem mit mehreren Animationsstilen:

#### Transitions-Typen:
- **Fade** - Sanftes Ein- und Ausblenden
- **Slide** - Seitliches Gleiten mit Bounce-Effekt
- **Wipe** - Kreisförmige Wisch-Animation
- **Zoom** - Dramatischer Zoom-Effekt

#### Loading Animations:
- ⭕ **Spinning Loader** - Rotierender Ladekreis
- 📊 **Progress Bar** - Animierte Fortschrittsanzeige mit Gradient
- ✨ **Particle Effects** - Schwebende Partikel im Hintergrund
- 📡 **Scanline** - Sci-Fi Scanline-Effekt
- 💡 **Random Tips** - Zufällige Spieltipps während des Ladens

### 2. **Implementierte Übergänge**

#### 🎮 Hauptmenü → Charakterauswahl
```typescript
await sceneTransition.loadingTransition('Charaktere werden geladen', () => {
  // Charakterauswahl wird geladen
}, 1.5);
```
- **Dauer:** 1.5 Sekunden
- **Stil:** Wipe-Animation
- **Loading:** Ja, mit "Charaktere werden geladen"

#### ⚔️ Charakterauswahl → Spiel Start
```typescript
await sceneTransition.dramaticTransition(() => {
  charSelect.destroy();
});
```
- **Dauer:** 2.5 Sekunden
- **Stil:** Dramatischer Zoom
- **Loading:** Ja, mit "Bereite dich vor"
- **Extra:** Partikel-Burst-Effekt bei Charakterauswahl

#### 🎯 Challenge-Auswahl → Spiel
```typescript
await sceneTransition.loadingTransition('Spiel wird vorbereitet', () => {
  resetGame();
}, 1.0);
```
- **Dauer:** 1.0 Sekunden
- **Loading:** Ja, mit "Spiel wird vorbereitet"

#### 💀 Game Over → Hauptmenü
```typescript
sceneTransition.loadingTransition('Zurück zum Menü', () => {
  audioManager.playMenuMusic();
  ui.showMenu();
}, 1.2);
```
- **Dauer:** 1.2 Sekunden
- **Loading:** Ja, mit "Zurück zum Menü"

#### 🌳 Skill Tree → Hauptmenü
```typescript
await sceneTransition.quickFade(() => {
  audioManager.playMenuMusic();
  ui.showMenu();
});
```
- **Dauer:** 0.6 Sekunden
- **Stil:** Schnelles Fade (ohne Loading Screen)

### 3. **Charakterauswahl Verbesserungen**

#### Neue Animationen:
- ✨ **Card Entry Animation** - Karten erscheinen nacheinander mit Verzögerung
- 🌟 **Selection Pulse** - Ausgewählte Karte pulsiert sanft
- 💥 **Selection Burst** - Partikel-Explosion bei Auswahl
- 🎭 **Exit Animation** - Sanftes Ausblenden der gesamten Szene

### 4. **Visuelle Effekte**

#### Loading Screen Elemente:
```
┌─────────────────────────────────────┐
│                                     │
│         ⭕ Spinner Animation        │
│                                     │
│      Lädt...                       │
│                                     │
│      ━━━━━━━━━━━━━━━━━━           │
│      Progress Bar                   │
│                                     │
│   💡 Nutze Dash, um Gegnern        │
│      auszuweichen!                 │
│                                     │
│      ✨ Floating Particles ✨      │
│                                     │
└─────────────────────────────────────┘
```

#### Spieltipps während des Ladens:
- 💡 Nutze Dash, um Gegnern auszuweichen!
- 💡 Sammle XP für Level-Ups und Upgrades!
- 💡 Boss-Wellen erscheinen alle 5 Wellen!
- 💡 Kombiniere Upgrades für mächtige Synergien!
- 💡 Die Minimap zeigt Gegner und Items an!
- 💡 Verschiedene Waffen haben unterschiedliche Stärken!
- 💡 Perfekte Wellen gewähren Bonus-Belohnungen!
- 💡 Der Skill Tree bietet permanente Upgrades!

## 🎨 CSS Animations

### Keyframe Animationen:
- `fadeIn` / `fadeOut` - Opacity Übergänge
- `slideIn` / `slideOut` - Transform Sliding
- `wipeIn` / `wipeOut` - Clip-Path Kreise
- `zoomIn` / `zoomOut` - Scale Transformationen
- `spin` - Rotierender Loader
- `pulse` - Pulsierender Text
- `dots` - Animierte Ladepunkte
- `progressBar` - Fortschrittsbalken-Animation
- `particleFloat` - Schwebende Partikel
- `scanline` - Sci-Fi Scanline
- `burstParticle` - Partikel-Explosion

## 🔧 Technische Details

### API Methods:

```typescript
// Vollständiger Übergang mit allen Optionen
await sceneTransition.transition({
  duration: 2.0,
  style: 'fade' | 'slide' | 'wipe' | 'zoom',
  color: '#000000',
  showLoading: true,
  loadingText: 'Lädt...',
  onHalfway: () => {
    // Szenen-Wechsel hier
  }
});

// Schneller Fade (ohne Loading)
await sceneTransition.quickFade(() => {
  // Szenen-Wechsel
});

// Loading Transition
await sceneTransition.loadingTransition(
  'Loading Text',
  () => { /* Szenen-Wechsel */ },
  2.0 // Duration
);

// Dramatischer Übergang
await sceneTransition.dramaticTransition(() => {
  // Szenen-Wechsel
});
```

### Singleton Pattern:
```typescript
const sceneTransition = SceneTransition.getInstance();
```

## 🚀 Performance

- **Keine zusätzlichen Assets** - Alles mit CSS und DOM
- **Hardware-beschleunigt** - Transform und Opacity Animationen
- **Lazy Creation** - Container werden nur bei Bedarf erstellt
- **Automatisches Cleanup** - Keine Memory Leaks
- **Smooth 60 FPS** - CSS Keyframe Animationen

## 🎯 User Experience

### Vorteile:
1. **Professionelles Gefühl** - Wie in echten AAA-Games
2. **Keine harten Cuts** - Alles fließt sanft ineinander
3. **Feedback** - Spieler sehen, dass etwas passiert
4. **Immersion** - Spieltipps während des Ladens
5. **Polish** - Visuelle Effekte erhöhen die Qualität

### Timing:
- Kurze Übergänge (0.6s) für schnelle Aktionen
- Mittlere Übergänge (1.0-1.5s) für Szenen-Wechsel
- Lange Übergänge (2.5s) für dramatische Momente

## 🎬 Szenen-Flow

```
Hauptmenü
    ↓ (1.5s Wipe + Loading)
Charakterauswahl
    ↓ (2.5s Zoom + Loading + Partikel)
Challenge Auswahl
    ↓ (1.0s Wipe + Loading)
Spiel Start
    ↓ (während Gameplay)
Game Over
    ↓ (1.2s Wipe + Loading)
Hauptmenü
```

## 🌟 Highlights

1. **Kein Placebo** - Echte Animationen, nicht nur Warten
2. **Visuelles Feedback** - Immer klar, was passiert
3. **Partikel-Effekte** - Extra Juice bei Auswahl
4. **Responsive** - Funktioniert auf allen Bildschirmgrößen
5. **Erweiterbar** - Leicht neue Transition-Styles hinzufügen

## 📝 Code-Qualität

- ✅ TypeScript mit vollständigen Types
- ✅ Singleton Pattern für globalen Zugriff
- ✅ Async/Await für sauberen Flow
- ✅ Promise-basiert für einfache Integration
- ✅ Keine Linter-Fehler
- ✅ Kommentiert und dokumentiert

---

**Status:** ✅ Vollständig implementiert und funktionsfähig!


