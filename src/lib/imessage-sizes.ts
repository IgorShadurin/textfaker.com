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
  /** Avatar styling specifications */
  avatar: {
    size: number; // Width and height in pixels
    gradientTop: string; // Top gradient color
    gradientBottom: string; // Bottom gradient color
  };
  /** Back arrow icon specifications */
  backArrow: {
    width: number;
    height: number;
    color: string;
  };
  /** Attach icon specifications */
  attachIcon: {
    size: number; // Width and height in pixels
    backgroundColor: string;
    plusColor: string;
    plusSize: number;
  };
  /** Absolute positions for header elements */
  positions: {
    /** Time position */
    time: {
      top: number;
      left: number;
    };
    /** Network info group (signal + carrier + connection + battery) position from right edge */
    networkGroup: {
      top: number;
      right: number; // Distance from right edge of container
    };
    /** Contact avatar position */
    contact: {
      top: number;
      left: number;
    };
    /** Contact name position */
    contactName: {
      top: number;
      left: number;
    };
    /** Back arrow position */
    backArrow: {
      top: number;
      left: number;
    };
  };
}

export interface IMessageColors {
  /** Message bubble colors */
  sentMessageBackground: string;
  sentMessageText: string;
  receivedMessageBackground: string;
  receivedMessageText: string;
  /** Timestamp color */
  timestamp: string;
  /** Contact name color */
  contactName: string;
  /** Microphone icon color */
  microphoneIcon: string;
  /** Text input background */
  textInputBackground: string;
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
  header: IMessageHeaderConfig;
  /** Color configuration */
  colors: IMessageColors;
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
    attachIcon: {
      top: number;
      left: number;
    };
    textInput: {
      top: number;
      left: number;
      width: number;
    };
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
    height: 135, // TOTAL header height
    backgroundColor: "#f7f6f7",
    borderWidth: 1,
    borderColor: "#dcdcdc",
    avatar: {
      size: 49, // 49x49 pixels
      gradientTop: "#a4aab7",
      gradientBottom: "#858a94",
    },
    backArrow: {
      width: 12,
      height: 21,
      color: "#007aff",
    },
    attachIcon: {
      size: 33, // 33x33 pixels
      backgroundColor: "#e8e9eb",
      plusColor: "#7d7f85",
      plusSize: 13, // 13x13 pixels
    },
    positions: {
      time: {
        top: 25,
        left: 49,
      },
      networkGroup: {
        top: 25,
        right: 34, // Distance from right edge
      },
      contact: {
        top: 62, // Avatar position
        left: 16, // This will be calculated to center horizontally
      },
      contactName: {
        top: 116, // Name position
        left: 16, // This will be calculated to center horizontally
      },
      backArrow: {
        top: 74,
        left: 16,
      },
    },
  },
  colors: {
    sentMessageBackground: "#34c859",
    sentMessageText: "#ffffff",
    receivedMessageBackground: "#e9e9eb",
    receivedMessageText: "#232324",
    timestamp: "#a5a5a8",
    contactName: "#323232",
    microphoneIcon: "#b4b8bf",
    textInputBackground: "#ffffff",
  },
  messageArea: {
    // Calculated: 835 - 135 (total header) - 41 (inputArea) = 659px
    height: 659,
    backgroundColor: "#ffffff",
  },
  inputArea: {
    height: 41, // Reduced by 5px more (was 46)
    backgroundColor: "#f7f6f7",
    borderWidth: 1,
    borderColor: "#dcdcdc",
    attachIcon: {
      top: 761, // Position from top of component
      left: 13,
    },
    textInput: {
      top: 755, // Position from top of component (moved up by 5px due to input height reduction)
      left: 57,
      width: 312,
    },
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

/**
 * Common color constants used across iMessage components
 */
export const IMESSAGE_COLORS = {
  MICROPHONE_ICON: "#b4b8bf",
} as const;
