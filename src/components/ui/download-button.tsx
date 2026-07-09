"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DownloadButtonProps {
  /** Function to call when download is clicked */
  onClick: () => void;
  /** Whether the download is currently in progress */
  isDownloading: boolean;
  /** Whether the button should be disabled */
  disabled?: boolean;
  /** Additional CSS classes to apply */
  className?: string;
}

/**
 * Reusable download button component for text message images
 * Displays consistent styling and behavior across different locations
 */
export function DownloadButton({
  onClick,
  isDownloading,
  disabled = false,
  className = "",
}: DownloadButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={isDownloading || disabled}
      className={`w-full px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-colors transition-shadow duration-200 leading-none ${className}`}
    >
      <Download className="w-4 h-4 mr-2" />
      {isDownloading ? "Downloading..." : "Download Image"}
    </Button>
  );
}
