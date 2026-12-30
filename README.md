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
```

The visual editor also provides color pickers for these settings. All three gauge zones remain visible at all times: low from 0–15%, normal from 15–95%, and full from 95–100%. The needle points to the current SOC. Tick marks appear every 5%, with labels at 0%, 15%, 50%, 95% and 100%.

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
| `low_color` | No | Arc color at or below 15% SOC (hex, e.g. `#f05b70`) |
| `normal_color` | No | Arc color between 15% and 95% SOC |
| `full_color` | No | Arc color at or above 95% SOC |
| `background_color` | No | Main card background color |
| `panel_color` | No | Background color of voltage/current/power panels |
| `track_color` | No | Unfilled gauge arc color |
| `text_color` | No | Main text color |
| `muted_color` | No | Labels and secondary text color |
| `needle_color` | No | Current-SOC pointer color |
| `tick_color` | No | Gauge tick-mark color |
| `show_status` | No | Show a small status label |

The card is frontend-only. It reads Home Assistant entities and does not communicate with the BMS directly.
