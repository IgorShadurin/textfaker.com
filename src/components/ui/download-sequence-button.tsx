"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DownloadSequenceButtonProps {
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
 * Reusable download button component for downloading a sequence of text message images
 */
export function DownloadSequenceButton({
  onClick,
  isDownloading,
  disabled = false,
  className = "",
}: DownloadSequenceButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={isDownloading || disabled}
      className={`w-full px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 ${className}`}
    >
      <Download className="w-4 h-4 mr-2" />
      {isDownloading ? "Downloading..." : "Download Sequence"}
    </Button>
  );
}
