import React from "react";

/**
 * iPhone status bar icons
 * Based on iOS design patterns
 */

interface BatteryIconProps {
  percentage: number;
  className?: string;
}

export function BatteryIcon({ percentage, className = "" }: BatteryIconProps) {
  const isLow = percentage <= 20;
  const fillColor = isLow ? "#ff3b30" : "#000000";
  const fillWidth = Math.max(2, (percentage / 100) * 19);

  return (
    <svg width="25" height="12" viewBox="0 0 25 12" className={className}>
      <rect
        x="0"
        y="2"
        width="21"
        height="8"
        rx="1.5"
        fill="none"
        stroke={fillColor}
        strokeWidth="1"
      />
      <rect
        x="2"
        y="3.5"
        width={fillWidth}
        height="5"
        rx="0.5"
        fill={fillColor}
      />
      <rect x="21.5" y="4.5" width="2" height="3" rx="0.5" fill={fillColor} />
    </svg>
  );
}

interface SignalIconProps {
  strength: number; // 0-4
  className?: string;
}

export function SignalIcon({ strength, className = "" }: SignalIconProps) {
  return (
    <svg width="17" height="11" viewBox="0 0 17 11" className={className}>
      {[0, 1, 2, 3].map((bar) => (
        <rect
          key={bar}
          x={bar * 4}
          y={10 - (bar + 1) * 2}
          width="3"
          height={(bar + 1) * 2}
          rx="0.5"
          fill={bar < strength ? "#000000" : "#c7c7cc"}
        />
      ))}
    </svg>
  );
}

export function WifiIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="15" height="11" viewBox="0 0 15 11" className={className}>
      <path
        d="M7.5 9.5c0.3 0 0.5 0.2 0.5 0.5s-0.2 0.5-0.5 0.5-0.5-0.2-0.5-0.5 0.2-0.5 0.5-0.5z"
        fill="#000000"
      />
      <path
        d="M7.5 7c0.8 0 1.5 0.3 2.1 0.9l0.7-0.7c-0.8-0.8-1.9-1.2-2.8-1.2s-2 0.4-2.8 1.2l0.7 0.7c0.6-0.6 1.3-0.9 2.1-0.9z"
        fill="#000000"
      />
      <path
        d="M7.5 4.5c1.5 0 2.8 0.6 3.8 1.6l0.7-0.7c-1.2-1.2-2.8-1.9-4.5-1.9s-3.3 0.7-4.5 1.9l0.7 0.7c1-1 2.3-1.6 3.8-1.6z"
        fill="#000000"
      />
      <path
        d="M7.5 2c2.1 0 4.1 0.8 5.6 2.3l0.7-0.7c-1.7-1.7-4-2.6-6.3-2.6s-4.6 0.9-6.3 2.6l0.7 0.7c1.5-1.5 3.5-2.3 5.6-2.3z"
        fill="#000000"
      />
    </svg>
  );
}

export function CameraIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="24" height="18" viewBox="0 0 24 18" className={className}>
      <rect
        x="2"
        y="4"
        width="20"
        height="12"
        rx="2"
        fill="none"
        stroke="#007AFF"
        strokeWidth="2"
      />
      <rect x="8" y="1" width="8" height="3" rx="1" fill="#007AFF" />
      <circle
        cx="12"
        cy="10"
        r="3"
        fill="none"
        stroke="#007AFF"
        strokeWidth="2"
      />
    </svg>
  );
}

export function BluetoothIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="8" height="12" viewBox="0 0 8 12" className={className}>
      <path
        d="M4 0l3 3-2 2 2 2-3 3v-4l-2 2-1-1 3-3-3-3 1-1 2 2V0z"
        fill="#000000"
      />
    </svg>
  );
}

export function DoNotDisturbIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" className={className}>
      <circle
        cx="5"
        cy="5"
        r="4"
        fill="none"
        stroke="#000000"
        strokeWidth="1"
      />
      <rect x="2.5" y="4.5" width="5" height="1" fill="#000000" />
    </svg>
  );
}
