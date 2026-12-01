[Back to the main page](index.md)

# Multisensors (8-in-1 12-in-1 and humidity sensors)
HDL have a wide range of different units with several different sensors in them. Rather then adding individual drivers for them in Homey, they are added as a multisensor.

## Capabilities
As you can see in [hdl_devicelist.js](https://github.com/alydersen/hdl-smartbus-homey/blob/v3/hdl/hdl_devicelist.js), multisensors have a main capability, most often "alarm_motion". When you add a new multisensor, only this main capability are added, and others are added when signals containing their state is received. The potential capabilites are:
- alarm_motion
- dry_contact_1
- dry_contact_2
- dry_contact_3
- dry_contact_4
- measure_temperature
- measure_luminance
- measure_humidity

Keep in mind that since homey needs to have received a signal containing the capability's state before the capability is added, several minutes can go by before you have a device with all it's capabilites in Homey.

### Exclusions
Sometimes the signal from a device will contain state for a capability that is not supported for it. [hdl_devicelist.js](https://github.com/alydersen/hdl-smartbus-homey/blob/master/hdl/hdl_devicelist.js) contains a "exclude" option for these per device type, so that it will be disregarded. If you want more added here - follow the [Contribution guidelines](CONTRIBUTING.md)

## Making motion stable
The different multisensor types handles motion a bit different, making trusting the signal received a bit difficult. If you want this to be stable, configure your sensor to send an Universal Switch (UVS) with the value set to "ON" to the device ID of your Homey app. The UVS number that the app will expect is 212, but you can change this in the settings. The ID of your Homey App is configured in your settings. You should also add a similar action for "OFF" sent to the same ID.

## Using timeouts to turn lights off after X amount of time
Homey has built in support for flows to be triggered when zones become active or have been inactive for some time. You can use this to trigger actions like turning on/off lights in Homey, so that it is easier to have lights on for a period of time after motion have been detected. With advanced flow, you can also make this react differently based on the time of day, having e.g. the lights on your bathroom be dimmed low when motion is detected at night.

## Humidity readings
We have found that some units reports humidity values even though they don't have the sensors. This normally results in a reading of 255%. Any reading outside the 0 to 100 scope will be disregarded.

## Lux readings (8in1)
There are two 8in1 models, and they handle light levels completely differently (per the official [HDL-BUS Pro operation codes document](https://github.com/alydersen/hdl-smartbus-homey/blob/master/assets/HDL-BUS%20Pro%20operation%20codes(Eng)%20Jan%2008%202013.pdf)):
- **Type 314** reports a brightness value (0-5000 lux) in its Read Status feedback, which the app shows as `measure_luminance`.
- **Type 315** does not measure brightness at all. Its Read Status feedback only carries an "In LUX range" flag (0 = no, 1 = yes), which tells whether the light level is inside the range configured for the sensor in the HDL Setup Tool. A numeric lux value can therefore never be shown in Homey for this model. The app does not surface the range flag yet; smart-bus [PR #25](https://github.com/caligo-mentis/smart-bus/pull/25) parses it, so it can be added as a capability later.

Note that the type 315 does not broadcast its status on its own; it only responds to the app's periodic status requests. With the default poll interval this means its readings refresh about once a minute. The interval is configurable in the app settings, down to 10 seconds.

## Relay outputs (12in1)
The 12-in-1 multisensor (device types **321**, HDL-MS12.2C / SB-CMS-12in1, and the older **308**, HDL-MS12) has two relay outputs that can be wired to equipment such as a garage door opener. Both are controllable from Homey as the capabilities `relay_1` and `relay_2` (on/off toggles, also available as quick actions).

On the HDL bus the relay outputs are controlled like any relay, with the standard Single Channel Control command (0x0031) on channel 1 or 2 — the same command the [Relay driver](DEVICES_RELAYS.md) uses, which is why DLP panels and wall switches can also trigger them. Turning `relay_1` or `relay_2` on or off in Homey sends that command directly to the sensor.

Homey keeps the relay state in sync from bus feedback in two ways:
- **Broadcast answerbacks**: when the relay is switched (from Homey, a DLP or a wall switch), the sensor broadcasts the standard response (0x0032), which the app picks up and turns into a state update and the `relay_1`/`relay_2` *turned on/off* flow triggers.
- **Periodic polling**: for sensors whose relays are known to the app, the poll also reads the channel statuses (0x0033/0x0034).

One caveat from the official [operation codes document](https://github.com/alydersen/hdl-smartbus-homey/blob/master/assets/HDL-BUS%20Pro%20operation%20codes(Eng)%20Jan%2008%202013.pdf): the 12-in-1's Read Status feedback (0x1646) contains only temperature, brightness, PIR, sonic and two dry contacts — no relay state. Relay state therefore comes only from the single-channel answerbacks and the channel status responses described above. If a 12in1 unit does not report its relay state back on the bus, control still works, but a toggle made from a DLP or wall switch will only sync when feedback or the next poll arrives — a bus capture from a real installation (see the `hdl-device-development` skill) can confirm what a given model sends. This is tracked as item C1 in [WISHLIST.md](WISHLIST.md).

If your 12in1 was paired before this feature arrived, the relay capabilities are added automatically the first time the sensor reports a relay state to the app — switch one of its relays once from the HDL side (e.g. from a DLP or wall switch, which triggers the broadcast answerback) to activate them. Afterwards the app also polls the relay statuses with the rest of the device.

## Temperature on MSP07M.4C

The HDL-MSP07M.4C (device type **328**) reports temperature as well as motion and
brightness. Homey adds the temperature capability when it receives a valid reading,
including for devices that were paired before temperature support was enabled.
Humidity is not enabled for this model. You do not need to remove and pair the
sensor again; allow it to report its status or wait for the next status request.

## Dry Contacts
Some multisensors have one or more dry contacts. These are "sensors" allowing you to connect different equipment and react if the equipment closes the circuit (e.g. with a magnetic contact sensor). These types of sensors are either "NO" or "NC", meaning that they are either Normally Open or Normally Closed, and you can configure this in the HDL configuration of the multisensor for some sensor types (e.g. 8-in-1). A NO sensor will trigger if the circuit is closed, and visa-versa for NC.

Because special flow cards are added for these dry contacts, you can trigger flows based on their state. Be aware that not all sensor types (models) sends out a signal when the state of a dry contact changes, so for them the state won't be updated before a state update request is sent from the App (every 60 seconds). If you want this to be fast, set up your multisensor by logic to activate an Universal Switch when the Dry Contact is triggered, and deactivate it when it is not triggered. You can then base your flow on the Universal Switch.

The dedicated **Dry Contact** driver covers standalone HDL-MSD modules (4/6/8 inputs) and exposes up to eight capabilities (`dry_contact_1` ... `dry_contact_8`) together with an optional temperature reading for the T/A variants.

