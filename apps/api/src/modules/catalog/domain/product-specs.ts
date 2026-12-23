export type Layout = '60' | '65' | '75' | 'tkl';
export type SwitchPins = 3 | 5;

export interface KeyboardKitSpecs {
  kind: 'keyboard-kit';
  layout: Layout;
  mount: 'gasket' | 'top' | 'tray';
  caseMaterial: 'aluminium' | 'polycarbonate' | 'abs';
  /** Pins the PCB accepts. A 5-pin PCB also takes 3-pin switches. */
  switchPins: SwitchPins;
  wireless: boolean;
}

export interface SwitchSpecs {
  kind: 'switch';
  feel: 'linear' | 'tactile' | 'clicky';
  pins: SwitchPins;
  actuationGrams: number;
  travelMm: number;
  /** Damped at both ends of the travel. */
  silent: boolean;
}

export interface KeycapSetSpecs {
  kind: 'keycap-set';
  profile: 'cherry' | 'oem' | 'sa' | 'xda';
  material: 'pbt' | 'abs';
  layouts: Layout[];
}

/** Building a keyboard. Sold only together with a kit. */
export interface ServiceSpecs {
  kind: 'service';
}

/**
 * Holds, among others, everything the Keyboard Builder needs to decide whether
 * parts fit together.
 */
export type ProductSpecs =
  KeyboardKitSpecs | SwitchSpecs | KeycapSetSpecs | ServiceSpecs;
export type ProductKind = ProductSpecs['kind'];
