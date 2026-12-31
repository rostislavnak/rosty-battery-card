# Rosty Battery Card

A neon BMS dashboard card for Home Assistant, with a large needle gauge, animated charging/discharging states, a four-tile metric grid, and customizable severity bands.

## Installation

1. In Home Assistant, open **Settings → Marketplace**.
2. Select **Add from link**.
3. Enter `rostislavnak/rosty-battery-card` and add it as a **Dashboard** repository if asked.
4. Open the repository in Marketplace and select **Install**.
5. Add a **Manual** card to your dashboard and use the YAML below.

## Configuration

The card supports the ChartDeck-style needle configuration. The first item in `entities` is used as the SOC sensor; the `soc` option remains supported for backwards compatibility.

```yaml
type: custom:rosty-battery-card
name: BMS 280 Ah
style: needle
entities:
  - sensor.esp32_c5_bms_280_soc
min: 0
max: 100
severity:
  - from: 0
    color: red
    label: Low
  - from: 20
    color: amber
    label: Medium
  - from: 50
    color: green
    label: High
show_status: true
```

Each `severity` entry starts a color band at `from`; that band ends at the next entry's `from`, and the last band ends at `max`. Entries are sorted by `from`, so the order in YAML does not matter. Supported named colors include red, amber, orange, yellow, green, lime, blue, cyan, purple, pink, white, grey and gray; six-digit hex colors are also accepted. The optional `label` is shown in the status badge when `show_status: true`.

You can also use `soc:` instead of `entities:`:

```yaml
soc: sensor.battery_280_soc
min: 0
max: 100
```

Optional battery metrics can be added to the same card:

```yaml
voltage: sensor.akumuliatori_zagalna_napruga
current: sensor.akumuliatori_zagalnii_strum
power: sensor.akumuliatori_zagalna_potuzhnist
capacity: sensor.akumuliatori_zalishkova_emnist
```

`power` and `capacity` are optional. If `power` is omitted, the card calculates power as voltage × current. `capacity` displays remaining battery capacity (for example, in Ah). Units are read from each sensor's `unit_of_measurement` attribute; otherwise V, A, W and Ah are used.

To customize the appearance, add any of these optional values:

```yaml
low_color: "#f05b70"
normal_color: "#f5c542"
full_color: "#55c98a"
background_color: "#171719"
panel_color: "#25252a"
track_color: "#34343c"
text_color: "#ffffff"
muted_color: "#a8a8b0"
neon_glow_enabled: true
neon_glow: 8
tick_interval: 5
label_interval: 10
show_ticks: true
show_labels: true
flow_animation_enabled: true
charging_direction: positive
current_threshold: 0.5
charging_color: "#39ed76"
discharging_color: "#12b8ff"
```

The visual editor provides searchable Home Assistant sensor pickers for SOC, voltage, current, power and capacity. The editor keeps its controls in place during Home Assistant state updates, so typing, choosing colors and searching for entities are not interrupted. It also provides color pickers, minimum/maximum scale fields, a severity JSON editor, a neon glow on/off switch, and scale controls. For the severity editor, paste a JSON array (not YAML); the same bands can also be written as a YAML `severity:` list in the card configuration. When `severity` is not provided, the legacy low/normal/full colors are used as three default bands (0–30%, 30–70%, 70–100%). Neon glow is enabled by default; set `neon_glow_enabled: false` to disable it, or adjust `neon_glow` from 0 to 20 px. Tick and number-label spacing can be configured independently. When a current sensor is configured, the card automatically detects charging or discharging: by default positive current means charging and negative current means discharging. During charging, a green light pulse travels along the gauge, the status badge breathes, and a green energy trace animates below the metrics. During discharging, the same effect uses cyan-blue and travels in the reverse direction. Set `charging_direction: negative` if your BMS reports charging current as a negative value. `current_threshold` (default 0.5 A) prevents animation flicker near zero; `flow_animation_enabled: false` disables the effect.

## Options

| Option | Required | Description |
| --- | --- | --- |
| `name` | No | Card heading |
| `style` | No | Gauge style; currently `needle` |
| `entities` | No | Entity list; the first item is used as SOC (or use `soc`) |
| `min` / `max` | No | Gauge scale limits (defaults 0 and 100) |
| `severity` | No | Array of `from`, `color`, and optional `label` entries defining color bands |
| `soc` | Yes | SOC sensor (0–100%) |
| `voltage` | No | Battery voltage sensor |
| `current` | No | Battery current sensor |
| `power` | No | Power sensor; calculated from voltage × current when omitted |
| `capacity` | No | Remaining capacity sensor, for example Ah |
| `low_color` | No | Red zone color (0–30% SOC) (hex, e.g. `#f05b70`) |
| `normal_color` | No | Yellow zone color (30–70% SOC) |
| `full_color` | No | Green zone color (70–100% SOC) |
| `background_color` | No | Main card background color |
| `panel_color` | No | Background color of voltage/current/power panels |
| `track_color` | No | Unfilled gauge arc color |
| `text_color` | No | Main text color |
| `muted_color` | No | Labels and secondary text color |
| `needle_color` | No | Current-SOC pointer color |
| `tick_color` | No | Gauge tick-mark color |
| `neon_glow_enabled` | No | Enable or disable neon glow (default true) |
| `neon_glow` | No | Glow intensity in pixels (default 8, range 0–20) |
| `tick_interval` | No | Tick spacing in percentage points (default 5, range 1–50) |
| `label_interval` | No | Number-label spacing in percentage points (default 10, range 5–50) |
| `show_ticks` | No | Show or hide gauge tick marks (default true) |
| `show_labels` | No | Show or hide gauge numbers (default true) |
| `flow_animation_enabled` | No | Enable or disable automatic charging/discharging animation (default true) |
| `charging_direction` | No | `positive` or `negative`, depending on the sign used by the BMS for charging current |
| `current_threshold` | No | Current threshold in amperes before animation changes state (default 0.5 A) |
| `charging_color` | No | Animated charging color (default green) |
| `discharging_color` | No | Animated discharging color (default cyan-blue) |
| `show_status` | No | Show a small status label |

## Neon BMS dashboard layout (v1.7.5)

In v1.7.5, fixed a runtime initialization error in the animation phase values that could prevent the card preview from rendering. The phase values are now initialized before the battery icon and status badge use them.

In v1.7.4, the battery icon in the header pulses and changes color by flow state (green while charging, cyan-blue while discharging). The speedometer itself never takes on the charging/discharging accent color: its endpoint markers remain fixed to the first and last severity-zone colors. The status badge and bottom energy waveform continue animating.

The card follows the supplied neon dashboard reference as a **single adaptive card**. The layout includes a battery icon and state badge in the header, a large needle gauge, four metric tiles in a 2×2 grid (voltage, current, power and remaining capacity), and an animated energy waveform. In v1.7.3, the moving light pulse has been removed from the speedometer arc; only static neon accents remain at the two arc endpoints, while the status badge and bottom waveform keep their animations.

The dashboard metric tiles use responsive typography and compact spacing so voltage, current, power and capacity values fit more reliably on narrower cards without ellipsis truncation.

The card automatically switches its visual state:
- **Charging:** green status badge, green accents on current and power, a moving green light pulse along the gauge, and a green animated waveform.
- **Discharging:** cyan-blue status badge, cyan-blue accents on current and power, a reverse-moving blue light pulse along the gauge, and a blue animated waveform.
- **Idle:** no moving pulse or waveform; the SOC gauge and metric tiles remain visible.

The SOC scale and severity zones do not change when the flow state changes. The card needs a configured `current` sensor to detect the direction. By default positive current means charging and negative current means discharging; set `charging_direction: negative` for BMS devices that use the opposite sign. The `current_threshold` option avoids flicker around zero. Animation phase is kept continuous when Home Assistant refreshes entity states, and reduced-motion accessibility preferences are respected.

For two batteries, add two separate cards to the same dashboard view and set each card's `name` and entity IDs to the corresponding BMS.

The card is frontend-only. It reads Home Assistant entities and does not communicate with the BMS directly.
