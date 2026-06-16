# RoutineFlow Frontend

Eine React TypeScript Anwendung zur Organisation von Routinen, Zielen und To-Do's.

## Features

- **Dashboard**: Übersicht über anstehende Aufgaben und Fortschritte
- **Routinen**: Tägliche, wöchentliche oder benutzerdefinierte Routinen verwalten
- **Ziele**: Ziele mit Fortschrittsverfolgung erstellen und bearbeiten
- **To-Do's**: Aufgaben mit Prioritäten und Fälligkeitsdaten verwalten
- **Benutzerauthentifizierung**: Login und Registrierung

## Tech Stack

- React 18
- TypeScript
- React Router v6
- Axios für API-Aufrufe
- Vite als Build-Tool

## Installation

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```

2. Umgebungsvariable konfigurieren:
   ```bash
   cp .env.example .env
   ```
   Passe die `VITE_API_BASE_URL` in der `.env` Datei an deine Backend-URL an.

3. Entwicklungsserver starten:
   ```bash
   npm run dev
   ```

4. Für Production Build:
   ```bash
   npm run build
   ```

## Projektstruktur

```
src/
├── components/          # Wiederverwendbare Komponenten
│   ├── Layout.tsx       # Hauptlayout mit Navigation
│   └── Layout.css
├── pages/               # Seitenkomponenten
│   ├── Dashboard.tsx    # Startseite
│   ├── Routines.tsx     # Routinen-Verwaltung
│   ├── Goals.tsx        # Ziele-Verwaltung
│   ├── Todos.tsx        # To-Do-Verwaltung
│   └── Login.tsx        # Login/Registrierung
├── services/            # API-Services
│   └── api.ts           # Axios-Konfiguration und API-Endpoints
├── hooks/               # Custom Hooks
│   └── useAuth.ts       # Authentifizierungs-Hook
├── types/               # TypeScript-Typen
│   └── index.ts         # Alle Interface-Definitionen
├── App.tsx              # Hauptkomponente mit Routing
├── App.css
├── main.tsx             # Einstiegspunkt
└── index.css            # Globale Styles
```

## Backend-Anbindung

Die API-Services sind in `src/services/api.ts` definiert. Das Backend wird unter folgenden Endpoints erwartet:

### Auth
- `POST /auth/login` - Benutzer anmelden
- `POST /auth/register` - Benutzer registrieren
- `GET /auth/me` - Aktuelle Benutzerdaten

### Routinen
- `GET /routines` - Alle Routinen abrufen
- `GET /routines/:id` - Einzelne Routine abrufen
- `POST /routines` - Neue Routine erstellen
- `PUT /routines/:id` - Routine aktualisieren
- `DELETE /routines/:id` - Routine löschen

### Ziele
- `GET /goals` - Alle Ziele abrufen
- `GET /goals/:id` - Einzelnes Ziel abrufen
- `POST /goals` - Neues Ziel erstellen
- `PUT /goals/:id` - Ziel aktualisieren
- `PATCH /goals/:id/progress` - Fortschritt aktualisieren
- `DELETE /goals/:id` - Ziel löschen

### To-Do's
- `GET /todos` - Alle To-Do's abrufen
- `GET /todos/:id` - Einzelnes To-Do abrufen
- `POST /todos` - Neues To-Do erstellen
- `PUT /todos/:id` - To-Do aktualisieren
- `PATCH /todos/:id/toggle` - Abschluss-Status umschalten
- `DELETE /todos/:id` - To-Do löschen

### Benachrichtigungen
- `GET /notifications` - Alle Benachrichtigungen
- `PATCH /notifications/:id/read` - Als gelesen markieren
- `PATCH /notifications/read-all` - Alle als gelesen markieren

## Datenmodelle

Alle Typen sind in `src/types/index.ts` definiert:

- **User**: Benutzerdaten
- **Routine**: Routinen mit Häufigkeit und Uhrzeit
- **Goal**: Ziele mit Fortschrittsverfolgung (0-100%)
- **Todo**: Aufgaben mit Priorität und Fälligkeitsdatum
- **Notification**: Systembenachrichtigungen

## Entwicklung

Das Projekt verwendet Vite für schnelles Development. Der Dev-Server läuft standardmäßig auf `http://localhost:5173`.

### Code-Qualität

- TypeScript für Typsicherheit
- ESLint und Prettier können bei Bedarf konfiguriert werden

## Lizenz

Privatprojekt - RoutineFlow
