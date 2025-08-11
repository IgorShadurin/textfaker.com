/**
 * iMessage sizing configurations for different iPhone models
 * All dimensions are based on actual device specifications and iMessage interface measurements
 */

export interface IMessageHeaderConfig {
  /** Header height in pixels */
  height: number;
  /** Background color for the header */
  backgroundColor: string;
  /** Bottom border width in pixels */
  borderWidth: number;
  /** Bottom border color */
  borderColor: string;
}

export interface IMessageSizing {
  /** Overall device dimensions */
  device: {
    /** Total preview width for a 384x835 preview */
    width: number;
    /** Total preview height for a 384x835 preview */
    height: number;
  };
  /** Header configuration including time, network, battery, contact - TOTAL HEIGHT 135px */
  header: IMessageHeaderConfig & {
    /** Status bar height (time, battery, signal) within total header */
    statusBarHeight: number;
    /** Chat header height (contact info) within total header */
    chatHeaderHeight: number;
  };
  /** Message area configuration */
  messageArea: {
    /** Calculated height (total - header - inputArea) */
    height: number;
    backgroundColor: string;
  };
  /** Input area at bottom */
  inputArea: {
    height: number;
    backgroundColor: string;
    borderWidth: number;
    borderColor: string;
  };
}

/**
 * iPhone 16 Pro iMessage sizing configuration
 * Based on 384x835 preview dimensions
 */
const iPhone16ProSizing: IMessageSizing = {
  device: {
    width: 384,
    height: 835,
  },
  header: {
    height: 135, // TOTAL header height including status bar AND contact info
    backgroundColor: "#f7f6f7",
    borderWidth: 1,
    borderColor: "#dcdcdc",
    statusBarHeight: 65, // Status bar (time, battery, signal)
    chatHeaderHeight: 70, // Contact info section
  },
  messageArea: {
    // Calculated: 835 - 135 (total header) - 54 (inputArea) = 646px
    height: 646,
    backgroundColor: "#ffffff",
  },
  inputArea: {
    height: 54,
    backgroundColor: "#f7f6f7",
    borderWidth: 1,
    borderColor: "#dcdcdc",
  },
};

/**
 * All available iMessage sizing configurations
 */
export const iMessageSizes = {
  "iphone-16-pro": iPhone16ProSizing,
} as const;

/**
 * Type for available device keys
 */
export type DeviceKey = keyof typeof iMessageSizes;

/**
 * Get sizing configuration for a specific device
 * @param deviceKey - The device configuration key
 * @returns The sizing configuration for the specified device
 */
export function getIMessageSizing(deviceKey: DeviceKey): IMessageSizing {
  return iMessageSizes[deviceKey];
}

/**
 * Get all available device keys
 * @returns Array of available device configuration keys
 */
export function getAvailableDevices(): DeviceKey[] {
  return Object.keys(iMessageSizes) as DeviceKey[];
}
