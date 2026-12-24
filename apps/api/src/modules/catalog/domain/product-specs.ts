export type Layout = '60' | '65' | '75' | 'tkl' | '96';
export type SwitchPlastic = 'pc' | 'nylon' | 'pom' | 'pok' | 'pe' | 'blend';
export type SwitchPins = 3 | 5;
export type Mount =
  | 'integrated-plate'
  | 'tray'
  | 'top'
  | 'sandwich'
  | 'bottom'
  | 'isolated-top'
  | 'gasket'
  | 'pcb-gasket'
  | 'leaf-spring'
  | 'o-ring'
  | 'spring';

export interface KeyboardKitSpecs {
  kind: 'keyboard-kit';
  layout: Layout;
  /** How the plate is held in the case when it comes. */
  mount: Mount;
  /** Other ways that everything is in the box for. */
  otherMounts?: Mount[] | undefined;
  caseMaterial: 'aluminium' | 'polycarbonate' | 'abs';
  /** The one in the box. Missing where the maker does not say. */
  plate?:
    | 'aluminium'
    | 'brass'
    | 'steel'
    | 'carbon-fibre'
    | 'fr4'
    | 'polycarbonate'
    | 'pom'
    | 'pp'
    | undefined;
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
  /** What the housing and the stem are made of, if known. */
  top?: SwitchPlastic | undefined;
  bottom?: SwitchPlastic | undefined;
  stem?: SwitchPlastic | undefined;
}

export interface KeycapSetSpecs {
  kind: 'keycap-set';
  profile: 'cherry' | 'oem' | 'osa' | 'ksa' | 'mtnu' | 'sa' | 'xda';
  material: 'pbt' | 'abs' | 'pc' | 'ceramic';
  /** Of the walls, if the maker says so. */
  thicknessMm?: number | undefined;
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
