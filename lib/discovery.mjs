/**
 * Shared, dependency-free discovery logic for the Problem Finder and site search.
 * The browser components and Node regression tests use the same implementation.
 */

const locationDefinitions = [
  { value: "bathroom", label: "Bathroom", locations: ["bathroom"], systems: ["plumbing", "bathroom", "moisture-and-mold"], symptoms: [
    { value: "leaking", label: "Water, dripping, or dampness", articleSymptoms: ["leaking", "moisture"] },
    { value: "bath-water-sediment", label: "Sediment or particles in bath water", articleSymptoms: ["discoloration", "plumbing-behavior"], preferredSlugs: ["sediment-in-bath-water"] },
    { value: "water-sediment", label: "Particles are coming from a faucet", articleSymptoms: ["discoloration", "plumbing-behavior"], preferredSlugs: ["sediment-in-water"] },
    { value: "one-faucet-low-flow", label: "One faucet has weak water flow", articleSymptoms: ["water-pressure", "plumbing-behavior"], requiredSymptoms: ["water-pressure", "plumbing-behavior"], preferredSlugs: ["low-water-pressure-one-faucet"] },
    { value: "window-condensation", label: "Window glass is wet or foggy inside", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-inside-windows"] },
    { value: "window-between-panes", label: "Fog or moisture is trapped between window panes", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-between-window-panes"] },
    { value: "window-rain", label: "Window leaks during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["window-leaking-when-it-rains"] },
    { value: "window-mold", label: "Mold-like growth around a window", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-around-windows"] },
    { value: "ceiling-mold", label: "Mold-like growth on the ceiling", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-on-ceiling"] },
    { value: "ceiling-stain", label: "Brown or yellow water stain on the ceiling", articleSymptoms: ["moisture", "discoloration", "leaking"], preferredSlugs: ["water-stain-on-ceiling"] },
    { value: "ceiling-rain", label: "Ceiling gets wet after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["ceiling-wet-after-rain"] },
    { value: "bathroom-fan-water", label: "Water drips from the bathroom exhaust fan", articleSymptoms: ["leaking", "moisture"], requiredSymptoms: ["leaking", "moisture"], preferredSlugs: ["water-dripping-from-bathroom-exhaust-fan"] },
    { value: "walls-sweating", label: "Walls are wet or sweating", articleSymptoms: ["moisture"], preferredSlugs: ["walls-sweating"] },
    { value: "wall-wet-spot", label: "One localized wet or damp spot on a wall", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wet-spot-on-wall"] },
    { value: "wall-rain", label: "Wall gets wet during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wall-wet-after-rain"] },
    { value: "sink-drain-leak", label: "Sink drain assembly is leaking", articleSymptoms: ["leaking", "drainage"], preferredSlugs: ["sink-leaking-from-drain"] },
    { value: "drainage", label: "Slow drain, backup, or clogging", articleSymptoms: ["drainage", "clogging"], preferredSlugs: ["toilet-bubbles-when-washer-drains"] },
    { value: "toilet-gurgling", label: "Toilet gurgling or bubbling without a clear trigger", articleSymptoms: ["noise", "drainage", "clogging"], preferredSlugs: ["toilet-gurgles-randomly"] },
    { value: "toilet-water-level", label: "Toilet water rises when another toilet flushes", articleSymptoms: ["drainage", "clogging", "noise"], preferredSlugs: ["toilet-water-rises-when-another-toilet-flushes"] },
    { value: "toilet-running", label: "Toilet keeps running or refilling", articleSymptoms: ["plumbing-behavior", "leaking"], requiredSymptoms: ["plumbing-behavior", "leaking"], preferredSlugs: ["toilet-keeps-running-after-flushing"] },
    { value: "shower-gurgling", label: "Shower or tub drain gurgles when the toilet flushes", articleSymptoms: ["noise", "drainage", "clogging"], preferredSlugs: ["shower-drain-gurgles-when-toilet-flushes"] },
    { value: "shower-pressure-pulsing", label: "Shower pressure goes up and down", articleSymptoms: ["water-pressure"], requiredSymptoms: ["water-pressure"], preferredSlugs: ["shower-water-pulsing"] },
    { value: "sink-toilet-gurgling", label: "Sink gurgles when the toilet flushes", articleSymptoms: ["noise", "drainage", "clogging"], preferredSlugs: ["sink-gurgles-when-toilet-flushes"] },
    { value: "noise", label: "Gurgling, whistling, or another noise", articleSymptoms: ["noise", "plumbing-behavior"] },
    { value: "sewer-odor", label: "Sewer or rotten-egg odor", articleSymptoms: ["smell"], requiredSymptoms: ["smell"], preferredSlugs: ["house-smells-like-sewer-gas"] },
    { value: "smell", label: "Sewer, musty, or another smell", articleSymptoms: ["smell"] },
    { value: "electrical-behavior", label: "Outlet, switch, light, or fan behavior", articleSymptoms: ["electrical-behavior", "vibration"] },
  ] },
  { value: "kitchen", label: "Kitchen", locations: ["kitchen"], systems: ["plumbing", "appliances", "electrical", "kitchen"], symptoms: [
    { value: "leaking", label: "Water or leaking", articleSymptoms: ["leaking", "moisture"] },
    { value: "water-sediment", label: "Sediment, grit, or particles in water", articleSymptoms: ["discoloration", "plumbing-behavior"], preferredSlugs: ["sediment-in-water"] },
    { value: "one-faucet-low-flow", label: "One faucet has weak water flow", articleSymptoms: ["water-pressure", "plumbing-behavior"], requiredSymptoms: ["water-pressure", "plumbing-behavior"], preferredSlugs: ["low-water-pressure-one-faucet"] },
    { value: "wall-wet-spot", label: "One localized wet or damp spot on a wall", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wet-spot-on-wall"] },
    { value: "wall-rain", label: "Wall gets wet during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wall-wet-after-rain"] },
    { value: "window-condensation", label: "Window glass is wet or foggy inside", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-inside-windows"] },
    { value: "window-between-panes", label: "Fog or moisture is trapped between window panes", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-between-window-panes"] },
    { value: "window-rain", label: "Window leaks during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["window-leaking-when-it-rains"] },
    { value: "window-mold", label: "Mold-like growth around a window", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-around-windows"] },
    { value: "sink-drain-leak", label: "Sink drain assembly is leaking", articleSymptoms: ["leaking", "drainage"], preferredSlugs: ["sink-leaking-from-drain"] },
    { value: "sink-toilet-gurgling", label: "Sink gurgles when the toilet flushes", articleSymptoms: ["noise", "drainage", "clogging"], preferredSlugs: ["sink-gurgles-when-toilet-flushes"] },
    { value: "drainage", label: "Drainage or clogging", articleSymptoms: ["drainage", "clogging"] },
    { value: "appliance-behavior", label: "Appliance behavior", articleSymptoms: ["appliance-behavior"] },
    { value: "dishwasher-draining", label: "Dishwasher has standing water or will not drain", articleSymptoms: ["appliance-behavior", "drainage"], requiredSymptoms: ["appliance-behavior", "drainage"], preferredSlugs: ["dishwasher-not-draining"] },
    { value: "dishwasher-drying", label: "Dishwasher leaves dishes or plastics wet", articleSymptoms: ["appliance-behavior"], preferredSlugs: ["dishwasher-not-drying-dishes"] },
    { value: "dishwasher-cleaning", label: "Dishwasher leaves food or dishes dirty", articleSymptoms: ["appliance-behavior"], preferredSlugs: ["dishwasher-not-cleaning-dishes"] },
    { value: "disposal-humming", label: "Garbage disposal hums but will not grind", articleSymptoms: ["noise", "appliance-behavior"], requiredSymptoms: ["noise", "appliance-behavior"], preferredSlugs: ["garbage-disposal-hums-but-wont-spin"] },
    { value: "refrigerator-running", label: "Refrigerator runs or hums almost constantly", articleSymptoms: ["appliance-behavior", "heat"], requiredSymptoms: ["appliance-behavior", "heat"], preferredSlugs: ["refrigerator-running-constantly"] },
    { value: "freezer-frost", label: "Freezer is frosting or icing up", articleSymptoms: ["appliance-behavior", "moisture"], requiredSymptoms: ["appliance-behavior", "moisture"], preferredSlugs: ["freezer-frost-buildup"] },
    { value: "sewer-odor", label: "Sewer or rotten-egg odor", articleSymptoms: ["smell"], requiredSymptoms: ["smell"], preferredSlugs: ["house-smells-like-sewer-gas"] },
    { value: "smell", label: "Bad or unusual smell", articleSymptoms: ["smell"] },
    { value: "electrical-behavior", label: "Outlet, light, or electrical behavior", articleSymptoms: ["electrical-behavior"] },
    { value: "appliance-light-flicker", label: "Lights flicker or dim when an appliance runs", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["lights-flicker-when-appliance-turns-on"] },
    { value: "noise", label: "Buzzing, knocking, or another noise", articleSymptoms: ["noise", "vibration"] },
  ] },
  { value: "bedroom", label: "Bedroom", locations: ["bedroom", "living-area"], systems: ["hvac", "electrical", "windows-and-doors"], symptoms: [
    { value: "heat", label: "Too warm, cold, or humid", articleSymptoms: ["heat", "cold", "moisture"] },
    { value: "one-vent-weak-airflow", label: "One vent barely blows air", articleSymptoms: ["airflow"], preferredSlugs: ["weak-airflow-from-one-vent"] },
    { value: "window-condensation", label: "Window glass is wet or foggy inside", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-inside-windows"] },
    { value: "window-between-panes", label: "Fog or moisture is trapped between window panes", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-between-window-panes"] },
    { value: "window-rain", label: "Window leaks during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["window-leaking-when-it-rains"] },
    { value: "window-mold", label: "Mold-like growth around a window", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-around-windows"] },
    { value: "ceiling-mold", label: "Mold-like growth on the ceiling", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-on-ceiling"] },
    { value: "ceiling-stain", label: "Brown or yellow water stain on the ceiling", articleSymptoms: ["moisture", "discoloration", "leaking"], preferredSlugs: ["water-stain-on-ceiling"] },
    { value: "ceiling-rain", label: "Ceiling gets wet after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["ceiling-wet-after-rain"] },
    { value: "walls-sweating", label: "Walls are wet or sweating", articleSymptoms: ["moisture"], preferredSlugs: ["walls-sweating"] },
    { value: "wall-wet-spot", label: "One localized wet or damp spot on a wall", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wet-spot-on-wall"] },
    { value: "wall-rain", label: "Wall gets wet during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wall-wet-after-rain"] },
    { value: "noise", label: "Noise or vibration", articleSymptoms: ["noise", "vibration"] },
    { value: "leaking", label: "Water, dripping, or a stain", articleSymptoms: ["leaking", "moisture", "discoloration"] },
    { value: "smoke-alarm-chirping", label: "Smoke alarm chirps after a battery change (not a full alarm)", articleSymptoms: ["noise", "electrical-behavior"], requiredSymptoms: ["noise", "electrical-behavior"], preferredSlugs: ["smoke-alarm-chirping-after-battery-change"] },
    { value: "electrical-behavior", label: "Outlet, light, or fan behavior", articleSymptoms: ["electrical-behavior", "vibration"] },
    { value: "bedroom-musty-smell", label: "Bedroom smells musty or damp", articleSymptoms: ["smell", "moisture"], preferredSlugs: ["bedroom-smells-musty"] },
    { value: "smell", label: "Musty or another smell", articleSymptoms: ["smell"] },
  ] },
  { value: "living-area", label: "Living area", locations: ["living-area", "bedroom"], systems: ["hvac", "electrical", "windows-and-doors"], symptoms: [
    { value: "front-door-rain", label: "Front door leaks when it rains", articleSymptoms: ["moisture", "leaking"], preferredSlugs: ["front-door-leaking-when-it-rains"] },
    { value: "furnace-cold-air", label: "Heat is on but the vents blow cold air", articleSymptoms: ["heat", "airflow"], requiredSymptoms: ["heat", "airflow"], preferredSlugs: ["furnace-blowing-cold-air"] },
    { value: "furnace-burning-smell", label: "Heat smells burned, dusty, or electrical", articleSymptoms: ["smell", "heat"], requiredSymptoms: ["smell", "heat"], preferredSlugs: ["furnace-smells-like-burning"] },
    { value: "heat", label: "Too warm, cold, or humid", articleSymptoms: ["heat", "cold", "moisture"] },
    { value: "one-vent-weak-airflow", label: "One vent barely blows air", articleSymptoms: ["airflow"], preferredSlugs: ["weak-airflow-from-one-vent"] },
    { value: "window-condensation", label: "Window glass is wet or foggy inside", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-inside-windows"] },
    { value: "window-between-panes", label: "Fog or moisture is trapped between window panes", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-between-window-panes"] },
    { value: "window-rain", label: "Window leaks during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["window-leaking-when-it-rains"] },
    { value: "window-mold", label: "Mold-like growth around a window", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-around-windows"] },
    { value: "ceiling-mold", label: "Mold-like growth on the ceiling", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-on-ceiling"] },
    { value: "ceiling-stain", label: "Brown or yellow water stain on the ceiling", articleSymptoms: ["moisture", "discoloration", "leaking"], preferredSlugs: ["water-stain-on-ceiling"] },
    { value: "ceiling-rain", label: "Ceiling gets wet after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["ceiling-wet-after-rain"] },
    { value: "walls-sweating", label: "Walls are wet or sweating", articleSymptoms: ["moisture"], preferredSlugs: ["walls-sweating"] },
    { value: "wall-wet-spot", label: "One localized wet or damp spot on a wall", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wet-spot-on-wall"] },
    { value: "wall-rain", label: "Wall gets wet during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wall-wet-after-rain"] },
    { value: "noise", label: "Noise or vibration", articleSymptoms: ["noise", "vibration"] },
    { value: "leaking", label: "Water, dripping, or a stain", articleSymptoms: ["leaking", "moisture", "discoloration"] },
    { value: "smoke-alarm-chirping", label: "Smoke alarm chirps after a battery change (not a full alarm)", articleSymptoms: ["noise", "electrical-behavior"], requiredSymptoms: ["noise", "electrical-behavior"], preferredSlugs: ["smoke-alarm-chirping-after-battery-change"] },
    { value: "electrical-behavior", label: "Outlet, light, or fan behavior", articleSymptoms: ["electrical-behavior", "vibration"] },
    { value: "smell", label: "Musty or another smell", articleSymptoms: ["smell"] },
  ] },
  { value: "garage", label: "Garage", locations: ["garage"], systems: ["garage", "plumbing", "moisture-and-mold", "appliances"], symptoms: [
    { value: "leaking", label: "Water, a puddle, or leaking", articleSymptoms: ["leaking", "moisture"] },
    { value: "smell", label: "Musty, burning, or another smell", articleSymptoms: ["smell"] },
    { value: "appliance-behavior", label: "Water heater or appliance behavior", articleSymptoms: ["appliance-behavior", "heat"] },
    { value: "water-heater-noise", label: "Water heater pops, rumbles, or crackles", articleSymptoms: ["noise", "heat", "appliance-behavior"], requiredSymptoms: ["noise", "heat"], preferredSlugs: ["water-heater-popping-rumbling-noise"] },
    { value: "refrigerator-running", label: "Refrigerator runs or hums almost constantly", articleSymptoms: ["appliance-behavior", "heat"], requiredSymptoms: ["appliance-behavior", "heat"], preferredSlugs: ["refrigerator-running-constantly"] },
    { value: "freezer-frost", label: "Freezer is frosting or icing up", articleSymptoms: ["appliance-behavior", "moisture"], requiredSymptoms: ["appliance-behavior", "moisture"], preferredSlugs: ["freezer-frost-buildup"] },
    { value: "electrical-behavior", label: "Door, outlet, or electrical behavior", articleSymptoms: ["electrical-behavior"] },
    { value: "noise", label: "Noise or vibration", articleSymptoms: ["noise", "vibration"] },
  ] },
  { value: "laundry", label: "Laundry area", locations: ["laundry"], systems: ["appliances", "plumbing", "electrical"], symptoms: [
    { value: "appliance-behavior", label: "Washer or dryer behavior", articleSymptoms: ["appliance-behavior", "heat"], preferredSlugs: ["dryer-taking-two-cycles"] },
    { value: "water-heater-noise", label: "Water heater pops, rumbles, or crackles", articleSymptoms: ["noise", "heat", "appliance-behavior"], requiredSymptoms: ["noise", "heat"], preferredSlugs: ["water-heater-popping-rumbling-noise"] },
    { value: "dryer-shuts-off", label: "Dryer stops before the cycle finishes", articleSymptoms: ["appliance-behavior", "heat", "electrical-behavior"], preferredSlugs: ["dryer-keeps-shutting-off"] },
    { value: "dryer-burning-smell", label: "Dryer smells burned, electrical, or unusually hot", articleSymptoms: ["smell", "heat", "appliance-behavior", "electrical-behavior"], preferredSlugs: ["dryer-smells-like-burning"] },
    { value: "drainage", label: "Drainage, backup, or clogging", articleSymptoms: ["drainage", "clogging"] },
    { value: "leaking", label: "Water or leaking", articleSymptoms: ["leaking", "moisture"] },
    { value: "wall-wet-spot", label: "One localized wet or damp spot on a wall", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wet-spot-on-wall"] },
    { value: "wall-rain", label: "Wall gets wet during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["wall-wet-after-rain"] },
    { value: "noise", label: "Noise or vibration", articleSymptoms: ["noise", "vibration"] },
    { value: "sewer-odor", label: "Sewer or rotten-egg odor", articleSymptoms: ["smell"], requiredSymptoms: ["smell"], preferredSlugs: ["house-smells-like-sewer-gas"] },
    { value: "smell", label: "Musty, burning, or another smell", articleSymptoms: ["smell"] },
  ] },
  { value: "attic", label: "Attic", locations: ["attic"], systems: ["attic-and-insulation", "hvac", "roofing", "pests"], symptoms: [
    { value: "moisture", label: "Moisture, condensation, or staining", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["ac-ductwork-sweating-in-attic"] },
    { value: "attic-mold", label: "Mold-like growth on attic wood", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-in-attic"] },
    { value: "air-handler-sweating", label: "Air-handler cabinet is sweating", articleSymptoms: ["moisture", "leaking"], preferredSlugs: ["air-handler-sweating"] },
    { value: "heat", label: "Heat, cold, or insulation concern", articleSymptoms: ["heat", "cold"] },
    { value: "smell", label: "Musty or another smell", articleSymptoms: ["smell"] },
    { value: "noise", label: "Scratching or another noise", articleSymptoms: ["noise", "pest-activity"] },
    { value: "pest-activity", label: "Pest signs or damage", articleSymptoms: ["pest-activity"] },
  ] },
  { value: "basement", label: "Basement", locations: ["basement"], systems: ["plumbing", "moisture-and-mold", "electrical"], symptoms: [
    { value: "leaking", label: "Water, leaking, or dampness", articleSymptoms: ["leaking", "moisture"] },
    { value: "water-heater-noise", label: "Water heater pops, rumbles, or crackles", articleSymptoms: ["noise", "heat", "appliance-behavior"], requiredSymptoms: ["noise", "heat"], preferredSlugs: ["water-heater-popping-rumbling-noise"] },
    { value: "sewer-odor", label: "Sewer or rotten-egg odor", articleSymptoms: ["smell"], requiredSymptoms: ["smell"], preferredSlugs: ["house-smells-like-sewer-gas"] },
    { value: "smell", label: "Musty, sewer, or another smell", articleSymptoms: ["smell"] },
    { value: "drainage", label: "Drainage or backup", articleSymptoms: ["drainage", "clogging"] },
    { value: "electrical-behavior", label: "Electrical behavior", articleSymptoms: ["electrical-behavior"] },
    { value: "crack", label: "Crack or structural movement", articleSymptoms: ["crack"] },
  ] },
  { value: "exterior", label: "Outside the house", locations: ["exterior", "yard"], systems: ["roofing", "yard-and-drainage", "windows-and-doors", "pests"], symptoms: [
    { value: "front-door-rain", label: "Front door leaks when it rains", articleSymptoms: ["moisture", "leaking"], preferredSlugs: ["front-door-leaking-when-it-rains"] },
    { value: "leaking", label: "Water entry or an exterior leak", articleSymptoms: ["leaking", "moisture"] },
    { value: "drainage", label: "Drainage, gutters, or standing water", articleSymptoms: ["drainage", "moisture"] },
    { value: "crack", label: "Crack, gap, or movement", articleSymptoms: ["crack"] },
    { value: "pest-activity", label: "Pest signs or damage", articleSymptoms: ["pest-activity"] },
    { value: "smell", label: "Unusual smell", articleSymptoms: ["smell"] },
  ] },
  { value: "yard", label: "Yard", locations: ["yard", "exterior"], systems: ["yard-and-drainage", "pests", "plumbing"], symptoms: [
    { value: "drainage", label: "Standing water, soggy ground, or drainage", articleSymptoms: ["drainage", "moisture"], requiredSymptoms: ["drainage"] },
    { value: "leaking", label: "Exterior pipe or water leak", articleSymptoms: ["leaking", "moisture"] },
    { value: "pest-activity", label: "Pests, holes, or animal activity", articleSymptoms: ["pest-activity"] },
    { value: "smell", label: "Bad or unusual smell", articleSymptoms: ["smell"] },
    { value: "crack", label: "Erosion, cracking, or movement", articleSymptoms: ["crack", "drainage"] },
  ] },
  { value: "whole-house", label: "Whole house", locations: ["whole-house"], systems: ["hvac", "electrical", "plumbing", "moisture-and-mold"], symptoms: [
    { value: "multiple-drains", label: "Several drains are slow, gurgling, or backing up", articleSymptoms: ["drainage", "clogging", "noise"], preferredSlugs: ["multiple-drains-back-up-at-same-time"] },
    { value: "high-water-bill", label: "Water bill or water use suddenly increased", articleSymptoms: ["plumbing-behavior", "leaking"], requiredSymptoms: ["plumbing-behavior", "leaking"], preferredSlugs: ["water-bill-suddenly-high"] },
    { value: "furnace-cold-air", label: "Heat is on but the vents blow cold air", articleSymptoms: ["heat", "airflow"], requiredSymptoms: ["heat", "airflow"], preferredSlugs: ["furnace-blowing-cold-air"] },
    { value: "furnace-burning-smell", label: "Furnace or heat smells burned, dusty, or electrical", articleSymptoms: ["smell", "heat"], requiredSymptoms: ["smell", "heat"], preferredSlugs: ["furnace-smells-like-burning"] },
    { value: "water-sediment", label: "Sediment, dirt, or grit appears in the water", articleSymptoms: ["discoloration", "plumbing-behavior"], preferredSlugs: ["sediment-in-water"] },
    { value: "one-vent-weak-airflow", label: "One vent barely blows air", articleSymptoms: ["airflow"], preferredSlugs: ["weak-airflow-from-one-vent"] },
    { value: "window-condensation", label: "Windows are wet or foggy inside", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-inside-windows"] },
    { value: "window-between-panes", label: "Fog or moisture is trapped between window panes", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["condensation-between-window-panes"] },
    { value: "window-rain", label: "A window leaks during or after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["window-leaking-when-it-rains"] },
    { value: "window-mold", label: "Mold-like growth appears around windows", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-around-windows"] },
    { value: "ceiling-mold", label: "Mold-like growth appears on ceilings", articleSymptoms: ["moisture", "discoloration"], preferredSlugs: ["mold-growing-on-ceiling"] },
    { value: "ceiling-stain", label: "Brown or yellow water stain on the ceiling", articleSymptoms: ["moisture", "discoloration", "leaking"], preferredSlugs: ["water-stain-on-ceiling"] },
    { value: "ceiling-rain", label: "Ceiling gets wet after rain", articleSymptoms: ["moisture", "leaking", "discoloration"], preferredSlugs: ["ceiling-wet-after-rain"] },
    { value: "walls-sweating", label: "Walls are wet or sweating", articleSymptoms: ["moisture"], preferredSlugs: ["walls-sweating"] },
    { value: "moisture", label: "Humidity, dampness, or condensation", articleSymptoms: ["moisture"], preferredSlugs: ["house-humid-with-ac-running"] },
    { value: "air-handler-sweating", label: "Air-handler or indoor unit cabinet is sweating", articleSymptoms: ["moisture", "leaking"], preferredSlugs: ["air-handler-sweating"] },
    { value: "hvac-filter", label: "Wet or damaged HVAC filter", articleSymptoms: ["moisture", "leaking"], preferredSlugs: ["ac-filter-wet"] },
    { value: "ac-cycling", label: "AC keeps turning on and off", articleSymptoms: ["appliance-behavior", "heat"], requiredSymptoms: ["appliance-behavior", "heat"], preferredSlugs: ["ac-keeps-turning-on-and-off"] },
    { value: "ac-not-cooling", label: "AC is running but not cooling", articleSymptoms: ["appliance-behavior", "heat", "airflow"], requiredSymptoms: ["appliance-behavior", "heat"], preferredSlugs: ["ac-running-but-not-cooling"] },
    { value: "heat", label: "Temperature or comfort problem", articleSymptoms: ["heat", "cold"] },
    { value: "smoke-alarm-chirping", label: "Smoke alarm chirps after a battery change (not a full alarm)", articleSymptoms: ["noise", "electrical-behavior"], requiredSymptoms: ["noise", "electrical-behavior"], preferredSlugs: ["smoke-alarm-chirping-after-battery-change"] },
    { value: "electrical-behavior", label: "Electrical behavior", articleSymptoms: ["electrical-behavior"] },
    { value: "one-outlet-no-power", label: "One outlet has no power", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["one-outlet-has-no-power"] },
    { value: "gfci-wont-reset", label: "GFCI outlet won’t reset", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["gfci-outlet-wont-reset"] },
    { value: "gfci-keeps-tripping", label: "GFCI outlet keeps tripping", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["gfci-outlet-keeps-tripping"] },
    { value: "one-room-no-power", label: "One room or area has no power", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["no-power-in-one-room"] },
    { value: "half-house-no-power", label: "Half or large parts of the house have no power", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["half-house-has-no-power"] },
    { value: "whole-house-no-power", label: "Entire house has no power", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["whole-house-without-power"] },
    { value: "breaker-tripping", label: "Circuit breaker keeps tripping", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["circuit-breaker-keeps-tripping"] },
    { value: "breaker-wont-reset", label: "Circuit breaker won’t reset", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["circuit-breaker-wont-reset"] },
    { value: "outlet-buzzing", label: "Outlet buzzes, hums, or sizzles", articleSymptoms: ["noise", "electrical-behavior"], preferredSlugs: ["outlet-buzzing"] },
    { value: "panel-buzzing", label: "Electrical panel is buzzing or making noise", articleSymptoms: ["noise", "electrical-behavior"], preferredSlugs: ["electrical-panel-buzzing"] },
    { value: "appliance-light-flicker", label: "Lights flicker or dim when equipment starts", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["lights-flicker-when-appliance-turns-on"] },
    { value: "random-light-flicker", label: "Lights flicker without an obvious trigger", articleSymptoms: ["electrical-behavior"], preferredSlugs: ["lights-flicker-randomly"] },
    { value: "sewer-odor", label: "Sewer or rotten-egg odor", articleSymptoms: ["smell"], requiredSymptoms: ["smell"], preferredSlugs: ["house-smells-like-sewer-gas"] },
    { value: "smell", label: "Musty, burning, or another smell", articleSymptoms: ["smell"] },
    { value: "noise", label: "Noise or vibration", articleSymptoms: ["noise", "vibration"] },
    { value: "leaking", label: "Water or leaking", articleSymptoms: ["leaking", "moisture"], preferredSlugs: ["water-around-indoor-ac-unit"] },
  ] },
];

export const finderLocations = locationDefinitions.map(({ value, label }) => ({ value, label }));

export function getFinderLocation(value) {
  return locationDefinitions.find((location) => location.value === value);
}

export function getFinderSymptomOptions(location) {
  return getFinderLocation(location)?.symptoms ?? [];
}

export function getFinderFallbackHref(locationValue, symptomValue) {
  const location = getFinderLocation(locationValue);
  const symptom = location?.symptoms.find((item) => item.value === symptomValue);
  const query = [location?.label, symptom?.label].filter(Boolean).join(" ");
  return `/search/?q=${encodeURIComponent(query)}`;
}

export function rankFinderArticles(articles, locationValue, symptomValue) {
  const location = getFinderLocation(locationValue);
  const symptom = location?.symptoms.find((item) => item.value === symptomValue);
  if (!location || !symptom) return [];

  return articles
    .map((article) => {
      if (article.slug === "can-replacing-registers-improve-airflow") return null;
      if (symptom.value === "smoke-alarm-chirping" && article.slug !== "smoke-alarm-chirping-after-battery-change") return null;
      if (symptom.value === "high-water-bill" && article.slug !== "water-bill-suddenly-high") return null;
      if (symptom.value === "furnace-cold-air" && article.slug !== "furnace-blowing-cold-air") return null;
      if (symptom.value === "shower-pressure-pulsing" && article.slug !== "shower-water-pulsing") return null;
      if (symptom.value === "one-faucet-low-flow" && article.slug !== "low-water-pressure-one-faucet") return null;
      const exactLocation = article.room_or_location.includes(location.value);
      const relatedLocation = article.room_or_location.some((item) => location.locations.includes(item));
      const symptomMatches = article.symptoms.filter((item) => symptom.articleSymptoms.includes(item)).length;
      const requiredSymptomsMatch = symptom.requiredSymptoms?.every((item) => article.symptoms.includes(item)) ?? true;
      if (!relatedLocation || !symptomMatches || !requiredSymptomsMatch) return null;
      const systemMatch = location.systems.includes(article.system) || location.systems.includes(article.primary_category) || article.secondary_categories.some((item) => location.systems.includes(item));
      const score = (exactLocation ? 60 : 45) + symptomMatches * 35 + (systemMatch ? 15 : 0) + (symptom.preferredSlugs?.includes(article.slug) ? 30 : 0) + (article.content_type.includes("safety") ? 4 : 0) + (article.featured_status ? 1 : 0);
      return { article, score, exactLocation, symptomLabel: symptom.label, locationLabel: location.label };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || right.article.updated_date.localeCompare(left.article.updated_date) || left.article.title.localeCompare(right.article.title))
    .slice(0, 6);
}

const stopWords = new Set(["a", "an", "and", "does", "from", "is", "my", "of", "the", "to", "when", "why", "with"]);
const queryAliases = {
  ac: ["hvac", "air conditioner", "cooling"],
  damp: ["moisture", "humid", "musty"],
  dripping: ["drip", "leaking", "water"],
  gurgling: ["bubbling", "noise", "clogging"],
  humid: ["humidity", "moisture", "clammy", "damp"],
  humidity: ["humid", "moisture", "clammy", "damp"],
  leak: ["leaking", "water", "puddle"],
  leaking: ["leak", "water", "puddle"],
  slow: ["taking two cycles", "slow drying", "clogging"],
  warm: ["heat", "hot"],
};

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function editDistance(left, right) {
  if (Math.abs(left.length - right.length) > 1) return 2;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(current[rightIndex - 1] + 1, previous[rightIndex] + 1, previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1));
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length];
}

export function searchArticles(articles, query) {
  const normalizedQuery = normalize(query);
  const terms = normalizedQuery.split(" ").filter((term) => term && !stopWords.has(term));
  if (!terms.length) return articles;

  return articles
    .map((article) => {
      if (article.slug === "ac-keeps-turning-on-and-off" && (!/\b(?:ac|air conditioner|air conditioning|cooling|compressor|outdoor unit)\b/.test(normalizedQuery) || !/\b(?:short cycl\w*|cycl\w* too frequently|turn(?:s|ing)? on and off|starts? and stops?|keeps? restarting|runs? for (?:a few )?minutes? then (?:shuts?|turns?) off|stops? before reaching|shuts? off too soon)\b/.test(normalizedQuery) || /\b(?:not cooling|running but not cooling|leak(?:ing|s)? water|not turning on|won t turn on|will not turn on|fan runs? constantly|running constantly|lights? flicker|filter (?:is )?wet|wet filter|house humid|humid with (?:the )?ac)\b/.test(normalizedQuery))) return null;
      if (article.slug === "ac-running-but-not-cooling" && (!/\b(?:ac|air conditioner|air conditioning|central air|cooling|ac fan)\b/.test(normalizedQuery) || !/\b(?:not cooling|won t cool|will not cool|isn t cooling|is not cooling|runs? but (?:the )?house stays? hot|blowing but not cold|blows? (?:warm|room temperature) air|temperature (?:doesn t|does not|won t|will not) drop|fan running but no cold air|not keeping (?:the )?(?:house|home) cool|running all day (?:and )?not cooling)\b/.test(normalizedQuery) || /\b(?:short cycl\w*|turn(?:s|ing)? on and off|starts? and stops?|keeps? restarting|runs? constantly(?!.*not cooling)|house humid|humid with (?:the )?ac|filter (?:is )?wet|wet filter|leak(?:ing|s)? water|water (?:around|dripping)|vent sweating|ductwork sweating|not turning on|won t turn on|outside (?:ac )?unit not (?:running|turning on)|frozen (?:ac|coil)|ac frozen|ice on (?:the )?ac)\b/.test(normalizedQuery))) return null;
      if (article.slug === "dishwasher-not-draining" && (!/\b(?:dishwasher|dish washer)\b/.test(normalizedQuery) || !/\b(?:drain|drains|draining|standing water|water in (?:the )?bottom|full of water|water (?:left|remains|remaining)|backs? up|backing up)\b/.test(normalizedQuery) || /\b(?:not cleaning|not washing|leaves? (?:food|dishes dirty)|dishes? (?:still )?dirty|not drying|dishes? (?:still )?wet|leaking|leaks?|smells?|odor)\b/.test(normalizedQuery))) return null;
      if (article.slug === "garbage-disposal-hums-but-wont-spin" && (!/\b(?:garbage disposal|waste disposal|disposal)\b/.test(normalizedQuery) || !/\b(?:hum|hums|humming|buzz|buzzes|buzzing|jam|jammed|stuck|not spinning|won t spin|will not spin|won t turn|will not turn|doesn t turn|does not turn|makes? noise but (?:doesn t|does not|won t|will not) grind|motor (?:is )?humming)\b/.test(normalizedQuery) || /\b(?:completely silent|no sound|nothing happens|not working at all|leak|leaking|drains? slowly|not draining|gurgles?|dishwasher)\b/.test(normalizedQuery))) return null;
      if (article.slug === "refrigerator-running-constantly" && (!/\b(?:refrigerator|fridge)\b/.test(normalizedQuery) || !/\b(?:running constantly|runs? constantly|running all the time|runs? all the time|never shuts? off|keeps? running|runs? continuously|running continuously|compressor (?:is )?running constantly|never stops? humming|keeps? humming|rarely cycles? off|runs? all day|running all day|running but (?:still )?cold|won t stop running|will not stop running|running longer than (?:normal|usual)|runs? longer than (?:normal|usual))\b/.test(normalizedQuery) || /\b(?:not cooling|isn t cooling|is not cooling|not cold|warm but (?:the )?freezer (?:is )?cold|freezer (?:is )?cold (?:but|and) (?:the )?(?:refrigerator|fridge) (?:is )?warm|buzzing|clicking|leak|leaking|water|icing|ice buildup|frost buildup|door (?:is )?not (?:closing|sealing)|temperature fluctuating|starts? and stops?|cycling on and off|short cycling|compressor (?:is )?not (?:starting|running))\b/.test(normalizedQuery))) return null;
      if (article.slug === "freezer-frost-buildup" && (!/\b(?:freezer|freezer compartment|refrigerator freezer|fridge freezer|upright freezer|chest freezer)\b/.test(normalizedQuery) || !/\b(?:frost|frosts|frosting|frosted|ice buildup|ice accumulation|icing up|freezing up|freezes? over|freezing over|covered in (?:frost|ice)|ice (?:forming|forms|building|builds|keeps coming back|keeps returning)|ice on (?:the )?(?:bottom|floor|walls?|back wall)|automatic defrost problem)\b/.test(normalizedQuery) || /\b(?:not freezing|won t freeze|will not freeze|not cold|not cooling|freezer burn|ice maker|water dispenser|freezing fresh food)\b/.test(normalizedQuery))) return null;
      if (article.slug === "smoke-alarm-chirping-after-battery-change" && (!/\b(?:smoke alarm|smoke detector|fire alarm)\b/.test(normalizedQuery) || !/\b(?:chirp|chirps|chirping|keeps? beeping|still beeping|beeps? every (?:30 seconds|minute)|low battery warning won t stop|end of life chirp|won t stop chirping|will not stop chirping)\b/.test(normalizedQuery) || /\b(?:carbon monoxide alarm|co alarm|detecting smoke|smoke detected|fire detected|alarm going off|sounding continuously|outlet buzz|electrical panel buzz|breaker (?:trip|trips|tripping)|one room (?:has )?no power|appliance (?:alarm|beeping))\b/.test(normalizedQuery))) return null;
      if (article.slug === "furnace-smells-like-burning" && (!/\b(?:furnace|heater|heating|heat|hvac|heating vents?|supply vents?|heat pump|auxiliary heat)\b/.test(normalizedQuery) || !/\b(?:burn\w*|burnt|dusty|plastic|electrical|hot insulation)\b/.test(normalizedQuery) || /\b(?:dryer|water heater|hot water|garbage disposal|refrigerator|fridge|dishwasher|outlet|receptacle|electrical panel|breaker box|space heater|baseboard heater|fireplace|wood stove)\b/.test(normalizedQuery))) return null;
      if (article.slug === "furnace-blowing-cold-air" && (!/\b(?:furnace|heater|heating|heat|heating vents?|supply vents?)\b/.test(normalizedQuery) || !/\b(?:blow\w* (?:cold|cool|room temperature) air|cold air (?:coming )?from (?:the )?vents?|vents? (?:are )?blowing (?:cold|cool) air|fan (?:is )?running but (?:there is )?no heat|starts? then blows? cold|thermostat says? heat (?:is )?on but (?:there is )?(?:cold|cool) air|blows? cold air before warm air|not heating (?:the )?(?:house|home)|no warm air|heat (?:is )?on but (?:the )?air (?:is )?(?:cold|cool))\b/.test(normalizedQuery) || /\b(?:ac|air conditioner|cooling mode|heat pump|burning smell|smells? like burning|won t turn on|will not turn on|not turning on|keeps? running|runs? constantly|short cycl\w*|turn(?:s|ing)? on and off|one vent|single vent|weak airflow|low airflow|register replacement)\b/.test(normalizedQuery))) return null;
      if (article.slug === "water-dripping-from-bathroom-exhaust-fan" && (!/\b(?:bathroom|bath)\b/.test(normalizedQuery) || !/\b(?:bathroom exhaust fan|bathroom fan|bath fan|bathroom vent|bathroom ceiling fan|bath fan grille|exhaust fan|exhaust duct)\b/.test(normalizedQuery) || !/\b(?:drip|drips|dripping|leak|leaks|leaking|water|condensation|holding water)\b/.test(normalizedQuery) || /\b(?:ac|air conditioner|hvac|supply vent|supply register|light fixture|fan noise|fan noisy|fan loud|fan humming|not removing moisture|won t turn on|will not turn on)\b/.test(normalizedQuery))) return null;
      if (article.slug === "house-smells-like-sewer-gas" && (!/\b(?:sewer|sewage|septic|rotten eggs?)\b/.test(normalizedQuery) || !/\b(?:smell|smells|smelling|odor|odors|gas)\b/.test(normalizedQuery) || /\b(?:natural gas|propane|fuel gas|gas leak|hot water|water heater|well water|tap water|faucet water|musty|mildew|burning|electrical|garbage disposal|refrigerator|fridge|outdoors?|outside|yard|drainfield|one (?:specific )?(?:sink |shower |floor )?drain)\b/.test(normalizedQuery))) return null;
      if (article.slug === "water-heater-popping-rumbling-noise" && (!/\b(?:water heater|hot water heater|hot water tank)\b/.test(normalizedQuery) || !/\b(?:pop|pops|popping|rumble|rumbles|rumbling|crackle|crackles|crackling|bubbl\w*|sounds? like boil\w*|making (?:a )?(?:loud )?noise|sediment noise)\b/.test(normalizedQuery) || /\b(?:leak|leaking|water under|no hot water|not heating|not producing|smells? like (?:sulfur|rotten eggs?)|relief valve (?:is )?leaking|pressure relief valve (?:is )?leaking|pipes? (?:are )?knock|water hammer|sediment (?:coming )?from (?:the )?(?:faucet|tap)|sewer gas)\b/.test(normalizedQuery))) return null;
      if (article.slug === "water-bill-suddenly-high" && (!/\b(?:water bill|water usage|water use|water consumption|water meter)\b/.test(normalizedQuery) || !/\b(?:high|higher|increase|increased|increasing|spike|spiked|sudden|suddenly|double|doubled|unusual|unusually|unexplained|moving|running|no water on|no visible leak|no leaks?|estimated read|estimated reading|meter replacement)\b/.test(normalizedQuery) || /\b(?:toilet keeps? running|toilet running after flushing|water under (?:my |the )?water heater|water stain on (?:my |the )?ceiling|wet spot on (?:my |the )?wall|shower (?:water |pressure )?puls(?:e|es|ing)|multiple drains? (?:are )?backing up|water heater (?:is )?(?:popping|rumbling)|sewer gas|sink drain (?:is )?leaking)\b/.test(normalizedQuery))) return null;
      if (article.slug === "shower-water-pulsing" && (!/\bshower\b/.test(normalizedQuery) || !/\b(?:puls\w*|surg\w*|fluctuat\w*|(?:goes?|going) up and down|stronger and weaker|keeps? changing|pressure changes?|water flickers?)\b/.test(normalizedQuery) || /\b(?:low|always weak|constant(?:ly)? weak|temperature|hot and cold|cold and hot|sputter\w*|air in|water hammer|pipes? bang|drain|gurgl\w*|whole house)\b/.test(normalizedQuery))) return null;
      if (article.slug === "sink-leaking-from-drain" && /\b(supply line|faucet|drains slowly|slow drain|gurgles?|dishwasher|garbage disposal)\b/.test(normalizedQuery)) return null;
      if (article.slug === "sink-gurgles-when-toilet-flushes" && (!/\bsinks?\b/.test(normalizedQuery) || !/\b(?:toilet|flush|flushing)\b/.test(normalizedQuery))) return null;
      if (article.slug === "sediment-in-bath-water" && (!/\b(?:bath|bathtub|tub)\b/.test(normalizedQuery) || /\b(?:coming|backing|rising)\b.*\b(?:from|up)\b.*\b(?:tub|bathtub) drain\b|\b(?:tub|bathtub) drain\b.*\b(?:clogged?|debris|dirt|sediment)\b/.test(normalizedQuery))) return null;
      if (article.slug === "sediment-in-water" && /\b(?:bath|bathtub|tub)\b|\b(?:black specks?|white flakes?)\b|\b(?:brown|rusty|orange|yellow) water\b|\bcloudy water\b|\bwater heater sediment\b|\b(?:sand|sediment) in (?:my )?well water\b|\b(?:faucet )?aerator (?:is )?(?:full of|has) debris\b/.test(normalizedQuery)) return null;
      if (article.slug === "low-water-pressure-one-faucet" && (!/\b(?:faucets?|sink|tap|aerator|pull[ -]?down|pull[ -]?out)\b/.test(normalizedQuery) || !/\b(?:low|weak|reduced|barely|slow|dropped|drop|not much|little)\b/.test(normalizedQuery) || /\b(?:shower|whole house|entire house|all faucets?|every faucet|several fixtures?|multiple fixtures?|puls\w*|fluctuat\w*|surg\w*|leak\w*|drain|sediment|particles?|grit|water bill)\b/.test(normalizedQuery))) return null;
      if (article.slug === "dryer-keeps-shutting-off" && (!/\bdryers?\b/.test(normalizedQuery) || /\b(dryer not heat(?:ing)?|dryer (?:will not|won.t) start|dryer trips? (?:the )?breaker)\b/.test(normalizedQuery))) return null;
      if (article.slug === "lights-flicker-randomly" && /\bwhen\b.*\b(appliance|ac|air conditioner|compressor|dryer|washer|microwave|refrigerator|heater|motor|pump)\b/.test(normalizedQuery)) return null;
      if (article.slug === "condensation-inside-windows" && /\bbetween (?:the )?(?:window )?panes?\b|\bwindow.*\b(?:leak(?:ing|s)?|rain)\b|\bmold\b|\bhouse humid\b|\bhumid with (?:the )?ac\b|\bac vent\b/.test(normalizedQuery)) return null;
      if (article.slug === "condensation-between-window-panes" && !/\b(?:between (?:(?:the|my) )?(?:window )?panes?|double pane|dual pane|insulated glass|window seal|inside (?:the )?window glass|inside (?:a )?double pane|cloudy between|haze between|water between)\b/.test(normalizedQuery)) return null;
      if (article.slug === "bedroom-smells-musty" && /\bgarage\b|\b(?:closet|carpet|house)\b.*\b(?:musty|mildew)\b|\bwhen\b.*\b(?:ac|air conditioner|hvac|heat)\b/.test(normalizedQuery) && !/\bbedroom\b/.test(normalizedQuery)) return null;
      if (article.slug === "mold-growing-around-windows" && !/\b(?:mold|moldy|growth|black stuff)\b/.test(normalizedQuery)) return null;
      if (article.slug === "mold-growing-on-ceiling" && /\b(?:water stain on (?:the )?ceiling|ceiling (?:is )?wet after rain|mold around windows?|condensation inside windows?|water dripping from (?:the )?ac vent|house humid with (?:the )?ac running)\b/.test(normalizedQuery)) return null;
      if (article.slug === "mold-in-attic" && /\b(?:mold (?:growing )?on (?:the )?ceiling|ceiling mold|water stain on (?:the )?ceiling|ceiling (?:is )?wet after rain|attic (?:is )?damp|condensation in (?:the )?attic|frost in (?:the )?attic|ductwork sweating in (?:the )?attic|water around (?:the )?air handler|why is my roof leaking)\b/.test(normalizedQuery)) return null;
      if (article.slug === "water-stain-on-ceiling" && /\b(?:mold (?:growing )?on (?:the )?ceiling|ceiling mold|ceiling (?:stain|is wet) after rain|water dripping from (?:the )?ceiling|ceiling (?:is )?(?:sagging|bulging)|mold in (?:the )?attic|water dripping from (?:the )?ac vent|water around (?:the )?indoor ac unit)\b/.test(normalizedQuery)) return null;
      if (article.slug === "ceiling-wet-after-rain" && !/\b(?:rain|rains|raining|rainfall|storm|wind driven)\b/.test(normalizedQuery)) return null;
      if (article.slug === "walls-sweating" && /\b(?:wet spot on (?:the )?wall|wall (?:is )?wet after rain|mold (?:growing )?on (?:the )?wall|mold around windows?|condensation inside windows?|ceiling mold|mold (?:growing )?on (?:the )?ceiling|water dripping from (?:the )?ac vent|house humid with (?:the )?ac running)\b/.test(normalizedQuery)) return null;
      if (article.slug === "wet-spot-on-wall" && /\b(?:walls? sweating|condensation on walls?|walls? wet from condensation|walls? wet after rain|mold (?:growing )?on (?:the )?wall|moldy wall|paint (?:is )?(?:bubbling|blistering|peeling)|bubbling paint|soft drywall|drywall (?:is )?soft|window (?:is )?leaking when it rains|mold around windows?|condensation inside windows?|water stain on (?:the )?ceiling|ceiling (?:is )?wet after rain)\b/.test(normalizedQuery)) return null;
      if (article.slug === "wall-wet-after-rain" && (!/\b(?:rain|rains|raining|rainfall|storm|wind driven)\b/.test(normalizedQuery) || /\b(?:window|ceiling)\b/.test(normalizedQuery) && !/\bwall\b/.test(normalizedQuery))) return null;
      if (article.slug === "window-leaking-when-it-rains" && (!/\b(?:rain|rains|raining|rainfall|storm|wind driven)\b/.test(normalizedQuery) || !/\b(?:window|frame)\b/.test(normalizedQuery))) return null;
      if (article.slug === "front-door-leaking-when-it-rains" && (!/\b(?:rain|rains|raining|rainfall|storm|wind driven|water|leak|leaks|leaking|wet|pooling)\b/.test(normalizedQuery) || !/\b(?:(?:front|exterior|entry) door|door frame|door jamb|door threshold|under (?:the )?door|inside (?:near|by) (?:the )?door|door\b.*\b(?:rain|rains|raining|rainfall|storm|wind driven))\b/.test(normalizedQuery) || /\b(?:sliding|patio|garage) door\b/.test(normalizedQuery))) return null;
      if (article.slug === "circuit-breaker-keeps-tripping" && (!/\bbreaker\b/.test(normalizedQuery) || !/\b(?:trip|trips|tripped|tripping|flipping|shutting off)\b/.test(normalizedQuery) || /\b(?:gfci outlet|outlet gfci|won t reset|will not reset|won t stay|will not stay|immediately when reset|immediately after reset|won t turn back on|stuck in (?:the )?(?:middle|tripped)|lights? flicker|outlet warm|warm outlet|outlet buzz|buzzing outlet|power keeps going out|one outlet (?:has )?no power|(?:no|lost) power (?:in|to) (?:one|a) room|one room (?:has )?no power)\b/.test(normalizedQuery))) return null;
      if (article.slug === "circuit-breaker-wont-reset" && (!/\bbreaker\b/.test(normalizedQuery) || !/\b(?:won t (?:(?:my )?circuit breaker )?reset|will not (?:(?:my )?circuit breaker )?reset|won t stay on|will not stay on|won t stay reset|will not stay reset|flips? back off|keeps? flipping off|trips? immediately (?:when|after) reset|won t turn back on|will not turn back on|handle won t stay|stuck in (?:the )?(?:middle|tripped))\b/.test(normalizedQuery) || /\b(?:gfci outlet|outlet gfci|trips? when (?:an? )?(?:appliance|ac|microwave|space heater)|outlet warm|warm outlet|outlet buzz|buzzing outlet|lights? flicker|power out in one room|one room (?:has )?no power)\b/.test(normalizedQuery))) return null;
      if (article.slug === "no-power-in-one-room" && (!/\b(?:no power|no electricity|power (?:is )?out|power outage|lost power|without power|stopped working|not working|dead)\b/.test(normalizedQuery) || !/\b(?:one room|a room|bedroom|living room|family room|dining room|office|room|part of (?:a|the) room)\b/.test(normalizedQuery) || /\b(?:one outlet|single outlet|gfci outlet (?:won t|will not) reset|half (?:the )?house|whole (?:house|home)|entire (?:house|home)|breaker (?:keeps )?tripping|breaker (?:won t|will not) reset|lights? flicker|outlet warm|warm outlet|outlet buzz|buzzing outlet|panel buzz)\b/.test(normalizedQuery))) return null;
      if (article.slug === "one-outlet-has-no-power" && (!/\b(?:outlet|receptacle|plug)\b/.test(normalizedQuery) || !/\b(?:no power|not working|stopped working|dead|has no electricity|doesn t work|does not work|half|top|bottom|controlled by switch)\b/.test(normalizedQuery) || /\b(?:one room|a room|half (?:the )?house|whole (?:house|home)|entire (?:house|home)|gfci outlet (?:won t|will not) reset|breaker (?:keeps )?tripping|breaker (?:won t|will not) reset|outlet warm|warm outlet|outlet buzz|buzzing outlet|panel buzz)\b/.test(normalizedQuery))) return null;
      if (article.slug === "half-house-has-no-power" && (!/\b(?:half (?:my |the )?house|half (?:my |the )?home|half house|partial (?:power|outage|electricity)|some rooms? (?:have|has) power|some rooms? (?:do not|don t) have power|some outlets? work|power out in half|one side of (?:my |the )?house|lost power to multiple rooms?|only part of (?:my |the )?house|240 volt appliances? (?:stopped|not working)|dryer and stove (?:stopped|not working)|lost one leg|half (?:my |the )?breakers? (?:have )?no power)\b/.test(normalizedQuery) || /\b(?:one outlet|single outlet|one room|a room|gfci|breaker (?:keeps )?tripping|breaker (?:won t|will not) reset|whole (?:house|home)|entire (?:house|home)|panel buzz|outlet buzz)\b/.test(normalizedQuery))) return null;
      if (article.slug === "whole-house-without-power" && (!/\b(?:whole (?:house|home) (?:has )?(?:no power|no electricity|without power|power outage)|entire (?:house|home) (?:has )?(?:no power|no electricity|without power)|house (?:lost power|has no electricity)|no electricity in (?:the )?house|power out in (?:the )?whole house|nothing in (?:the )?house has power|no power but neighbors have power|neighbors have power but (?:my |the )?house (?:doesn t|does not)|main breaker not tripped but no power|whole house power outage)\b/.test(normalizedQuery) || /\b(?:half (?:my |the )?house|partial (?:power|outage)|some rooms?|one room|a room|one outlet|single outlet|gfci|breaker (?:keeps )?tripping|breaker (?:won t|will not) reset|panel buzz|outlet buzz|lights? flicker|dimming and brightening)\b/.test(normalizedQuery))) return null;
      if (article.slug === "gfci-outlet-wont-reset" && (!/\bgfci\b/.test(normalizedQuery) || !/\b(?:won t (?:my )?gfci (?:outlet )?reset|won t reset|will not reset|won t stay reset|will not stay reset|reset button (?:won t|will not) (?:stay in|latch|work)|immediately (?:trips?|releases?) (?:after|when) reset|has no power and won t reset|doesn t reset|does not reset|won t latch|will not latch)\b/.test(normalizedQuery) || /\b(?:gfci breaker|keeps tripping (?:later|after|during)|trips? (?:again )?(?:after a while|after minutes|hours later)|one outlet (?:has )?no power|no power in one room|breaker (?:won t|will not) reset|outlet warm|warm outlet|outlet buzz|buzzing outlet)\b/.test(normalizedQuery))) return null;
      if (article.slug === "gfci-outlet-keeps-tripping" && (!/\bgfci\b/.test(normalizedQuery) || !/\b(?:keeps? (?:tripping|popping|shutting off)|trips? (?:again|repeatedly|randomly|intermittently|overnight|after (?:a while|minutes|hours|rain)|during rain|when (?:it rains|an appliance|appliance|plugged in|nothing is plugged in)|under load)|random (?:gfci )?trips?)\b/.test(normalizedQuery) || /\b(?:won t (?:my )?gfci (?:outlet )?reset|won t reset|will not reset|won t stay reset|immediately (?:trips?|releases?) (?:after|when) reset|gfci breaker|one outlet (?:has )?no power|no power in one room|breaker (?:keeps )?tripping|breaker (?:won t|will not) reset|outlet warm|warm outlet|outlet buzz|buzzing outlet)\b/.test(normalizedQuery))) return null;
      if (article.slug === "electrical-panel-buzzing" && (!/\b(?:electrical panel|breaker box|breaker panel|panel|breaker)\b/.test(normalizedQuery) || !/\b(?:buzz|buzzes|buzzing|hum|hums|humming|noise|noisy|crackle|crackles|crackling|sizzle|sizzles|sizzling|pop|pops|popping)\b/.test(normalizedQuery))) return null;
      if (article.slug === "weak-airflow-from-one-vent" && (!/\b(?:one|single)\b/.test(normalizedQuery) || !/\b(?:vents?|air vents?|ac vents?|hvac vents?|registers?|supply outlets?)\b/.test(normalizedQuery) || /\b(?:all|many|multiple|several|throughout|whole house)\b/.test(normalizedQuery) || /\b(?:one room not (?:getting|receiving) enough air|room stays? (?:hot|cold)|replac(?:e|ing|ement) (?:hvac )?registers?|register sizing|register size|close vents?|return (?:vent|air)|duct leakage|dirty filter)\b/.test(normalizedQuery))) return null;
      if (article.slug === "can-replacing-registers-improve-airflow" && (!/\b(?:registers?|air vents?|vent covers?|grilles?|diffusers?)\b/.test(normalizedQuery) || !/\b(?:replac(?:e|ing|ement)|new|old|bigger|larger|restrict(?:ive|ing|ion)?|decorative|size|improve|increase)\b/.test(normalizedQuery) || /\b(?:weak airflow from (?:my )?vents?|one room not (?:getting|receiving) enough air|close vents? in unused rooms?|return air problems?|filter restriction|duct restriction|duct leakage|hvac balancing)\b/.test(normalizedQuery))) return null;
      const title = normalize(article.title);
      const description = normalize(article.description);
      const directAnswer = normalize(article.direct_answer);
      const keywords = article.search_keywords.map(normalize);
      const taxonomy = normalize([article.primary_category, ...article.secondary_categories, article.system, ...article.symptoms, ...article.room_or_location].join(" "));
      const vocabulary = new Set(`${title} ${description} ${directAnswer} ${keywords.join(" ")} ${taxonomy}`.split(" "));
      let score = title.includes(normalizedQuery) ? 50 : 0;
      if (keywords.some((keyword) => keyword.includes(normalizedQuery))) score += 30;
      if (description.includes(normalizedQuery)) score += 10;
      let matchedTerms = 0;

      for (const term of terms) {
        const variants = [term, ...(queryAliases[term] ?? [])].map(normalize);
        const aliases = variants.slice(1);
        const exactTitleMatch = title.includes(term);
        const titleMatch = variants.some((variant) => title.includes(variant));
        const exactKeywordMatch = keywords.some((keyword) => keyword.includes(term));
        const keywordMatch = variants.some((variant) => keywords.some((keyword) => keyword.includes(variant)));
        const taxonomyMatch = variants.some((variant) => taxonomy.includes(variant));
        const bodyMatch = variants.some((variant) => description.includes(variant) || directAnswer.includes(variant));
        const fuzzyMatch = term.length >= 5 && [...vocabulary].some((word) => word.length >= 5 && editDistance(term, word) <= 1);
        if (titleMatch || keywordMatch || taxonomyMatch || bodyMatch || fuzzyMatch) matchedTerms += 1;
        score += exactTitleMatch ? 14 : aliases.some((alias) => title.includes(alias)) ? 10 : exactKeywordMatch ? 11 : keywordMatch ? 8 : taxonomyMatch ? 7 : bodyMatch ? 3 : fuzzyMatch ? 2 : 0;
      }

      const requiredMatches = terms.length === 1 ? 1 : terms.includes("not") ? terms.length : Math.ceil(terms.length * 0.75);
      if (matchedTerms < requiredMatches) return null;
      if (article.content_type.includes("safety")) score += 2;
      return { article, score };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || right.article.updated_date.localeCompare(left.article.updated_date) || left.article.title.localeCompare(right.article.title))
    .map(({ article }) => article);
}
