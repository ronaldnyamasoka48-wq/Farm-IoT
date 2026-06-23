# FarmIT Zimbabwe

Smart farm management system with **offline LoRa mesh** support.

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    FarmIT Zimbabwe                            │
├─────────────────────┬───────────────────┬────────────────────┤
│  Web Dashboard      │  Mobile App       │  LoRa IoT Mesh     │
│  (Vite + React)     │  (Expo RN)        │  (433 MHz)         │
│                     │                   │                    │
│  Two modes:         │  farmit-app/      │  ┌──────────────┐  │
│  ┌──────────────┐   │                   │  │ ESP32 Gateway │  │
│  │ Online       │   │                   │  │ WiFi AP       │  │
│  │ XAMPP+MySQL  │   │                   │  │ Serves SPA    │  │
│  │ api/ folder  │   │                   │  │ REST API      │  │
│  └──────────────┘   │                   │  └──────┬───────┘  │
│  ┌──────────────┐   │                   │    LoRa │ 433 MHz   │
│  │ Offline/LoRa │   │                   │  ┌──────┴───────┐  │
│  │ ESP32 hosts  │   │                   │  │ Field Nodes  │  │
│  │ SPA + API    │   │                   │  │ (TX only)    │  │
│  └──────────────┘   │                   │  └──────────────┘  │
└─────────────────────┴───────────────────┴────────────────────┘
```

## Quick Start — Web Dashboard

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173
```

Point the backend to XAMPP by editing `src/lib/data.js`:

```js
export const API_BASE = 'http://localhost/FarmIT/api';
```

Requires [XAMPP](https://www.apachefriends.org/) with Apache + MySQL running, API in `api/` folder under XAMPP's `htdocs/FarmIT/`.

---

## Offline / LoRa Gateway Mode

Use an **ESP32** as both the LoRa receiver AND web server — no XAMPP, no internet needed.

### Hardware

| Component | Qty | Notes |
|-----------|-----|-------|
| ESP32 Dev Board | 1 | ESP32-WROOM-32 or similar |
| LoRa module | 1 | SX1278 433 MHz (e.g. RA-02) |
| SX1278 LoRa Module | Per node | For field sensor transmitters |
| 5V power supply | 1 | For the gateway |

### Gateway Wiring (ESP32 + SX1278)

| LoRa Pin | ESP32 Pin |
|----------|-----------|
| SCK  | GPIO 18 |
| MISO | GPIO 13 |
| MOSI | GPIO 23 |
| CS   | GPIO 5  |
| RST  | GPIO 14 |
| DIO0 | GPIO 26 |

### Flash the Gateway

1. Install [PlatformIO](https://platformio.org/) or Arduino IDE
2. Open `esp32-gateway/` in PlatformIO
3. Upload filesystem image (SPIFFS):
   ```bash
   pio run --target uploadfs
   ```
4. Upload firmware:
   ```bash
   pio run --target upload
   ```
5. Connect to WiFi AP `FarmIT-ZW` (password: `farmit2024`)
6. Open `http://192.168.4.1` — the dashboard loads directly from the ESP32

### Data Flow

```
Field Node (LoRa TX) ──[433 MHz]──> ESP32 Gateway
                                       ├─ Parses sensor readings
                                       ├─ Stores in memory
                                       └─ Serves REST API

Browser ──WiFi──> ESP32:80
  ├─ GET / → index.html (SPIFFS)
  ├─ GET /assets/* → JS/CSS (SPIFFS)
  └─ GET /api/nodes → JSON sensor data
```

---

## ESP32 Field Node (Transmitter)

See included Arduino sketch or create your own LoRa TX node sending:

```
T:28.4,H:72.0,S:35,R:1024
```

Format: `T`emperature, `H`umidity, `S`oil moisture %, `R`ain raw ADC.

### Transmitter Pin Map

| Component | ESP32 Pin |
|-----------|-----------|
| DHT22     | GPIO 4    |
| Soil Moisture | GPIO 32 (ADC1) |
| Rain Sensor   | GPIO 35 (ADC1) |
| Pump Relay    | GPIO 27 |
| Buzzer        | GPIO 25 |
| LCD I2C SDA   | GPIO 21 |
| LCD I2C SCL   | GPIO 22 |
| LoRa SCK/MISO/MOSI/CS/RST/DIO0 | 18/13/23/5/14/26 |

---

## Project Structure

```
FarmIT/
├── src/                # React web dashboard
│   ├── App.jsx         # Root app + offline mode
│   ├── components/
│   │   ├── AdminView.jsx   # Full admin dashboard
│   │   ├── FarmMap.jsx     # Interactive SVG map
│   │   └── LoginScreen.jsx
│   └── lib/
│       ├── api.js      # REST API client
│       ├── data.js     # Config + demo data
│       └── utils.js    # Helpers
├── api/                # XAMPP PHP backend
│   ├── index.php       # REST router + handlers
│   ├── db.php          # MySQL schema + connection
│   └── .htaccess       # Apache rewrites
├── farmit-app/         # Expo React Native mobile app
│   └── app/index.js
├── esp32-gateway/      # ESP32 LoRa + web server firmware
│   ├── gateway.ino     # Main firmware
│   ├── platformio.ini  # PlatformIO config
│   └── data/           # SPIFFS web assets (built SPA)
└── backup_dissertation/
