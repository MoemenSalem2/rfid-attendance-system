/*
  Parametric two-part enclosure for ESP32 DevKit V1, RC522, indicators,
  buzzer, LiPo battery, and TP4056 USB-C charger.

  Print orientation:
    - Base prints with its outside bottom on the build plate.
    - Lid is rotated so its flat outside top is on the build plate.
    - With both render toggles enabled, the parts are spaced side by side.

  Export one STL at a time by setting the corresponding render_* toggle.
  All dimensions are millimetres. Designed around a 0.4 mm nozzle and
  0.2 mm layers. The model uses vertical walls and self-supporting features.
*/

// ---------------------------------------------------------------------------
// Render / printer settings
// ---------------------------------------------------------------------------
render_base = true;
render_lid  = true;
layout_gap  = 8;
$fn = 48;

// General clearance added to slip-fit dimensions (diameters/widths below).
// Explicit hardware openings such as the 5.2 mm LED holes and M3 bores retain
// their specified finished size; adjust those direct dimensions if needed.
tolerance = 0.25;

// ---------------------------------------------------------------------------
// Enclosure and print-fit dimensions
// ---------------------------------------------------------------------------
wall_thickness       = 2.4;
bottom_thickness     = 2.4;
lid_top_thickness    = 1.2;   // Also the wall over the RC522 antenna.
vertical_corner_r    = 3.0;
lid_skirt_height     = 8.0;
lid_skirt_thickness  = 1.6;
lid_skirt_clearance  = tolerance; // Per-side clearance to the base cavity.
overall_height       = 42.0;
base_height          = overall_height - lid_top_thickness;

// The X dimension is sized around the centered battery bay and side margins.
battery_side_margin_x = 22.35;

// ---------------------------------------------------------------------------
// Component dimensions / fit details
// ---------------------------------------------------------------------------
esp32_x = 51.5;
esp32_y = 28.5;
esp32_z = 14.0;
esp32_usb_nominal_x = 10.0;
esp32_usb_nominal_z = 6.0;
esp32_usb_edge_gap   = 8.0;   // USB reach channel from wall to board edge.
esp32_hole_pitch_x   = 45.5;  // Tune to the exact DevKit V1 board revision.
esp32_hole_pitch_y   = 22.5;
esp32_post_d          = 6.0;
esp32_post_h          = 3.0;
esp32_post_hole_d     = 2.2;  // Blind M2.5 self-tapping pilot.
esp32_usb_port_center_above_board = 3.1;
esp32_usb_cutout_z = bottom_thickness + esp32_post_h
                   + esp32_usb_port_center_above_board;

rc522_x = 60.0;
rc522_y = 40.0;
rc522_z = 5.0;
rc522_mount_inset_x = 3.0;    // Tune to the actual module hole pattern.
rc522_mount_inset_y = 3.0;
rc522_right_margin  = 20.0;
rc522_post_d         = 5.6;
rc522_post_hole_d    = 2.2;   // Blind pilot for M2.5 self-tapping screws.
rc522_post_cap       = 0.7;   // Plastic left over above the blind pilot.

led_diameter        = 5.2;    // Finished snug-fit opening for 5 mm LEDs.
led_spacing         = 10.0;
led_first_x         = 42.0;
led_row_y           = 10.0;

buzzer_diameter     = 12.0;
buzzer_height       = 9.5;
buzzer_ring_id      = buzzer_diameter + 0.4; // 12.4 mm for the 12 mm buzzer.
buzzer_ring_wall    = 1.2;
buzzer_center_x     = 18.5;
buzzer_center_y     = 20.0;
buzzer_vent_width   = 1.5;
buzzer_vent_length  = 6.0;
buzzer_vent_spacing = 2.5;

battery_x = 65.0;
battery_y = 40.0;
battery_z = 10.0;
battery_clearance = tolerance;
battery_rail_t     = 1.2;
battery_rail_h     = 2.0;
divider_thickness  = 1.6;     // Solid wall between battery and PCB solder pins.
divider_above_esp32 = 3.0;
divider_height     = esp32_post_h + esp32_z + divider_above_esp32;
electronics_edge_clearance = tolerance;

tp4056_x = 28.0;
tp4056_y = 17.5;
tp4056_board_z = 1.6;         // Approximate PCB thickness for cradle placement.
tp4056_usb_inset = 8.0;       // USB-C reach channel from wall to board edge.
tp4056_usb_nominal_y = 10.0;
tp4056_usb_nominal_z = 4.5;
tp4056_usb_center_above_board = 1.5;
tp4056_switch_nominal_y = 8.0;
tp4056_switch_nominal_z = 4.0;
tp4056_switch_cutout_z = 10.0;
tp4056_cradle_rail_t = 1.2;
tp4056_cradle_rail_h = 3.0;
tp4056_lower_edge_clearance = 1.0;
tp4056_usb_cutout_z = bottom_thickness + tp4056_cradle_rail_h
                    + tp4056_board_z + tp4056_usb_center_above_board;
tp4056_switch_offset_from_far_edge = 1.5;

// M3 corner screw positions. The USB ports use short internal reach channels
// so their connectors can stay clear of the corner boss columns.
screw_inset_x       = 6.0;
screw_inset_y       = 7.1;
base_screw_boss_d   = 8.0;
base_screw_pilot_d  = 2.8;    // Specified self-tapping pilot for M3.
screw_engagement    = 16.0;
lid_screw_clear_d   = 3.2;
lid_screw_cbore_d   = 6.0;
lid_screw_cbore_h   = 1.0;    // Shallow counterbore suits the 1.2 mm lid plate.

// ---------------------------------------------------------------------------
// Derived layout dimensions
// ---------------------------------------------------------------------------
battery_pocket_x = battery_x + 2 * battery_clearance;
battery_pocket_y = battery_y + 2 * battery_clearance;
outer_x = 2 * wall_thickness + battery_pocket_x + 2 * battery_side_margin_x;

// Fit the battery bay, 1.6 mm divider and ESP32 bay, including a small edge
// allowance. This yields an outer Y dimension close to the requested 75 mm.
outer_y = 2 * wall_thickness
        + battery_rail_t
        + battery_pocket_y
        + divider_thickness
        + esp32_y
        + 2 * electronics_edge_clearance;

inside_x = outer_x - 2 * wall_thickness;
inside_y = outer_y - 2 * wall_thickness;
inside_corner_r = max(0.2, vertical_corner_r - wall_thickness);
lid_skirt_outer_x = inside_x - 2 * lid_skirt_clearance;
lid_skirt_outer_y = inside_y - 2 * lid_skirt_clearance;
lid_skirt_inner_x = lid_skirt_outer_x - 2 * lid_skirt_thickness;
lid_skirt_inner_y = lid_skirt_outer_y - 2 * lid_skirt_thickness;

battery_pos_x = wall_thickness + (inside_x - battery_pocket_x) / 2;
battery_pos_y = wall_thickness + battery_rail_t;
divider_pos_y = battery_pos_y + battery_pocket_y;
electronics_min_y = divider_pos_y + divider_thickness;
electronics_max_y = outer_y - wall_thickness;
electronics_height_y = electronics_max_y - electronics_min_y;

esp32_pos_x = wall_thickness + esp32_usb_edge_gap;
esp32_pos_y = electronics_min_y + (electronics_height_y - esp32_y) / 2;
esp32_post_cx = esp32_pos_x + esp32_x / 2;
esp32_post_cy = esp32_pos_y + esp32_y / 2;

tp4056_pos_x = outer_x - wall_thickness - tp4056_usb_inset - tp4056_x;
tp4056_pos_y = electronics_min_y + tp4056_lower_edge_clearance;
tp4056_usb_center_y = tp4056_pos_y + tp4056_y / 2;
tp4056_switch_center_y = tp4056_pos_y + tp4056_y
                       - tp4056_switch_offset_from_far_edge;

rc522_pos_x = outer_x - wall_thickness - rc522_right_margin - rc522_x;
rc522_pos_y = (outer_y - rc522_y) / 2;
rc522_post_cx_1 = rc522_pos_x + rc522_mount_inset_x;
rc522_post_cx_2 = rc522_pos_x + rc522_x - rc522_mount_inset_x;
rc522_post_cy_1 = rc522_pos_y + rc522_mount_inset_y;
rc522_post_cy_2 = rc522_pos_y + rc522_y - rc522_mount_inset_y;

screw_x_positions = [screw_inset_x, outer_x - screw_inset_x];
screw_y_positions = [screw_inset_y, outer_y - screw_inset_y];

// ---------------------------------------------------------------------------
// Reusable geometry
// ---------------------------------------------------------------------------
module rounded_profile_2d(w, d, r) {
    if (r <= 0)
        square([w, d]);
    else
        translate([r, r])
            offset(r = r)
                square([w - 2 * r, d - 2 * r]);
}

module rounded_prism(w, d, r, z0, h) {
    translate([0, 0, z0])
        linear_extrude(height = h)
            rounded_profile_2d(w, d, min(r, min(w, d) / 2 - 0.01));
}

module base_screw_bosses() {
    for (sx = screw_x_positions)
        for (sy = screw_y_positions)
            translate([sx, sy, bottom_thickness])
                cylinder(d = base_screw_boss_d, h = base_height - bottom_thickness);
}

module esp32_standoffs() {
    for (sx = [-esp32_hole_pitch_x / 2, esp32_hole_pitch_x / 2])
        for (sy = [-esp32_hole_pitch_y / 2, esp32_hole_pitch_y / 2])
            translate([esp32_post_cx + sx, esp32_post_cy + sy, bottom_thickness])
                cylinder(d = esp32_post_d, h = esp32_post_h);
}

module battery_pocket_rails() {
    // Low retaining rails sit outside the tolerant pocket footprint.
    translate([battery_pos_x - battery_rail_t, wall_thickness, bottom_thickness])
        cube([battery_pocket_x + 2 * battery_rail_t, battery_rail_t, battery_rail_h]);
    translate([battery_pos_x - battery_rail_t,
               battery_pos_y + battery_pocket_y,
               bottom_thickness])
        cube([battery_pocket_x + 2 * battery_rail_t, battery_rail_t, battery_rail_h]);
    translate([battery_pos_x - battery_rail_t, battery_pos_y, bottom_thickness])
        cube([battery_rail_t, battery_pocket_y, battery_rail_h]);
    translate([battery_pos_x + battery_pocket_x, battery_pos_y, bottom_thickness])
        cube([battery_rail_t, battery_pocket_y, battery_rail_h]);
}

module tp4056_cradle() {
    // Two straight rails support and locate the charger PCB from below.
    translate([tp4056_pos_x,
               tp4056_pos_y - tp4056_cradle_rail_t,
               bottom_thickness])
        cube([tp4056_x, tp4056_cradle_rail_t, tp4056_cradle_rail_h]);
    translate([tp4056_pos_x,
               tp4056_pos_y + tp4056_y,
               bottom_thickness])
        cube([tp4056_x, tp4056_cradle_rail_t, tp4056_cradle_rail_h]);
}

module base_internals() {
    // 1.6 mm vertical divider separates battery pouch from PCB solder pins.
    translate([wall_thickness, divider_pos_y, bottom_thickness])
        cube([inside_x, divider_thickness, divider_height]);
    battery_pocket_rails();
    base_screw_bosses();
    esp32_standoffs();
    tp4056_cradle();
}

module base_shell() {
    difference() {
        rounded_prism(outer_x, outer_y, vertical_corner_r, 0, base_height);
        translate([wall_thickness, wall_thickness, 0])
            rounded_prism(inside_x, inside_y, inside_corner_r,
                          bottom_thickness, base_height - bottom_thickness + 0.1);
    }
}

module base_part() {
    difference() {
        union() {
            base_shell();
            base_internals();
        }

        // Blind M3 self-tapping pilots leave the bottom floor intact.
        for (sx = screw_x_positions)
            for (sy = screw_y_positions)
                translate([sx, sy, base_height - screw_engagement])
                    cylinder(d = base_screw_pilot_d,
                             h = screw_engagement + 0.1);

        // Blind M2.5 self-tapping pilots in the ESP32 stand-offs.
        for (sx = [-esp32_hole_pitch_x / 2, esp32_hole_pitch_x / 2])
            for (sy = [-esp32_hole_pitch_y / 2, esp32_hole_pitch_y / 2])
                translate([esp32_post_cx + sx,
                           esp32_post_cy + sy,
                           bottom_thickness + 0.6])
                    cylinder(d = esp32_post_hole_d,
                             h = esp32_post_h - 0.5);

        // ESP32 USB opening plus a short internal reach channel to the port.
        translate([-0.1,
                   esp32_post_cy - (esp32_usb_nominal_x + tolerance) / 2,
                   esp32_usb_cutout_z - (esp32_usb_nominal_z + tolerance) / 2])
            cube([wall_thickness + esp32_usb_edge_gap + 0.2,
                  esp32_usb_nominal_x + tolerance,
                  esp32_usb_nominal_z + tolerance]);

        // TP4056 USB-C opening plus reach channel; switch remains a side slot.
        translate([outer_x - wall_thickness - tp4056_usb_inset - 0.1,
                   tp4056_usb_center_y - (tp4056_usb_nominal_y + tolerance) / 2,
                   tp4056_usb_cutout_z - (tp4056_usb_nominal_z + tolerance) / 2])
            cube([wall_thickness + tp4056_usb_inset + 0.2,
                  tp4056_usb_nominal_y + tolerance,
                  tp4056_usb_nominal_z + tolerance]);
        translate([outer_x - wall_thickness - 0.1,
                   tp4056_switch_center_y - (tp4056_switch_nominal_y + tolerance) / 2,
                   tp4056_switch_cutout_z - (tp4056_switch_nominal_z + tolerance) / 2])
            cube([wall_thickness + 0.2,
                  tp4056_switch_nominal_y + tolerance,
                  tp4056_switch_nominal_z + tolerance]);
    }
}

module lid_skirt() {
    difference() {
        difference() {
            translate([wall_thickness + lid_skirt_clearance,
                       wall_thickness + lid_skirt_clearance, 0])
                rounded_prism(lid_skirt_outer_x, lid_skirt_outer_y,
                              max(0.2, inside_corner_r - lid_skirt_clearance),
                              base_height - lid_skirt_height, lid_skirt_height);
            translate([wall_thickness + lid_skirt_clearance,
                       wall_thickness + lid_skirt_clearance, 0])
                rounded_prism(lid_skirt_inner_x, lid_skirt_inner_y,
                              max(0.1, inside_corner_r - lid_skirt_clearance - lid_skirt_thickness),
                              base_height - lid_skirt_height - 0.01,
                              lid_skirt_height + 0.02);
        }

        // Relief notches let the skirt pass the four internal screw bosses.
        for (sx = screw_x_positions)
            for (sy = screw_y_positions)
                translate([sx, sy, base_height - lid_skirt_height - 0.1])
                    cylinder(d = base_screw_boss_d + 2 * tolerance,
                             h = lid_skirt_height + 0.2);
    }
}

module rc522_standoffs() {
    for (sx = [rc522_post_cx_1, rc522_post_cx_2])
        for (sy = [rc522_post_cy_1, rc522_post_cy_2])
            translate([sx, sy, base_height - rc522_z])
                cylinder(d = rc522_post_d, h = rc522_z);
}

module buzzer_retainer() {
    difference() {
        translate([buzzer_center_x, buzzer_center_y, base_height - buzzer_height])
            cylinder(d = buzzer_ring_id + 2 * buzzer_ring_wall,
                     h = buzzer_height);
        translate([buzzer_center_x, buzzer_center_y,
                   base_height - buzzer_height - 0.01])
            cylinder(d = buzzer_ring_id, h = buzzer_height + 0.02);
    }
}

module lid_part_assembled() {
    difference() {
        union() {
            rounded_prism(outer_x, outer_y, vertical_corner_r,
                          base_height, lid_top_thickness);
            lid_skirt();
            rc522_standoffs();
            buzzer_retainer();
        }

        // Three finished 5.2 mm LED holes, 10 mm centre-to-centre.
        for (i = [0:2])
            translate([led_first_x + i * led_spacing, led_row_y,
                       base_height - 0.1])
                cylinder(d = led_diameter, h = lid_top_thickness + 0.2);

        // Three 1.5 mm sound slots through the top, contained by the ring.
        for (i = [-1:1])
            translate([buzzer_center_x + i * buzzer_vent_spacing
                           - buzzer_vent_width / 2,
                       buzzer_center_y - buzzer_vent_length / 2,
                       base_height - 0.1])
                cube([buzzer_vent_width, buzzer_vent_length,
                      lid_top_thickness + 0.2]);

        // M3 clearance bores and shallow 6 mm counterbores in lid corners.
        for (sx = screw_x_positions)
            for (sy = screw_y_positions) {
                translate([sx, sy, base_height - 0.1])
                    cylinder(d = lid_screw_clear_d,
                             h = lid_top_thickness + 0.2);
                translate([sx, sy, overall_height - lid_screw_cbore_h])
                    cylinder(d = lid_screw_cbore_d,
                             h = lid_screw_cbore_h + 0.1);
            }

        // Blind pilots enter from the RC522 side and preserve the 1.2 mm roof.
        for (sx = [rc522_post_cx_1, rc522_post_cx_2])
            for (sy = [rc522_post_cy_1, rc522_post_cy_2])
                translate([sx, sy, base_height - rc522_z - 0.01])
                    cylinder(d = rc522_post_hole_d,
                             h = rc522_z - rc522_post_cap + 0.02);
    }
}

// ---------------------------------------------------------------------------
// Build-plate layout
// ---------------------------------------------------------------------------
if (render_base)
    base_part();

if (render_lid) {
    // Rotate about X, then translate: the outer lid face rests at Z=0 and
    // the skirt, RC522 posts and buzzer ring grow upward without supports.
    translate([render_base ? outer_x + layout_gap : 0,
               outer_y, overall_height])
        rotate([180, 0, 0])
            lid_part_assembled();
}

echo("Enclosure outer size (mm):", outer_x, outer_y, overall_height);
echo("Battery pocket (mm):", battery_pocket_x, battery_pocket_y);
echo("Battery headroom to lid (mm):", base_height - bottom_thickness - battery_z);
echo("ESP32 bay Y clearance (mm):", (electronics_height_y - esp32_y) / 2);
