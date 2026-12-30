# Rosty Battery Card

A compact dark Home Assistant dashboard card with a speedometer-style state-of-charge gauge, three permanently visible color zones, a moving needle, scale ticks, voltage, current, power and optional remaining capacity.

## Installation

1. In Home Assistant, open **Settings → Marketplace**.
2. Select **Add from link**.
3. Enter `rostislavnak/rosty-battery-card` and add it as a **Dashboard** repository if asked.
4. Open the repository in Marketplace and select **Install**.
5. Add a **Manual** card to your dashboard and use the YAML below.

## Configuration

```yaml
type: custom:rosty-battery-card
name: Акумулятор 280 Ah
soc: sensor.battery_280_soc
voltage: sensor.battery_280_voltage
current: sensor.battery_280_current
power: sensor.battery_280_power
capacity: sensor.battery_280_remaining_capacity
```

`power` and `capacity` are optional. If `power` is omitted, the card calculates power as voltage × current. `capacity` displays the remaining battery capacity (for example, in Ah). Units are read from each sensor's `unit_of_measurement` attribute; otherwise V, A, W and Ah are used. SOC must be a numeric percentage from 0 to 100.

To customize the appearance, add any of these optional hex color values:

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
```

The visual editor also provides color pickers, an on/off switch for neon glow, and scale controls. Neon glow is enabled by default; set `neon_glow_enabled: false` to disable the effect, or adjust `neon_glow` from 0 to 20 px. All three gauge zones remain visible at all times: red from 0–30%, yellow from 30–70%, and green from 70–100%. The needle points to the current SOC. You can set the tick interval and number-label interval independently (tick interval 1–50%, label interval 5–50%), and show or hide ticks and labels separately. When labels are enabled, zone boundaries and endpoints (0%, 30%, 70%, 100%) are always included.

Add a second card for another battery by changing the name and entity IDs, for example:

```yaml
type: custom:rosty-battery-card
name: Акумулятор 314 Ah
soc: sensor.battery_314_soc
voltage: sensor.battery_314_voltage
current: sensor.battery_314_current
power: sensor.battery_314_power
```

## Options

| Option | Required | Description |
| --- | --- | --- |
| `name` | No | Card heading |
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
| `show_status` | No | Show a small status label |

The card is frontend-only. It reads Home Assistant entities and does not communicate with the BMS directly.
