"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface EditableItemProps {
  children: React.ReactNode;
  isEditMode: boolean;
  onClick?: () => void;
  className?: string;
  isDownloading?: boolean;
}

/**
 * EditableItem Component
 * Wraps content with an editable border when in edit mode
 * Hides the border during download to ensure clean captures
 */
export function EditableItem({
  children,
  isEditMode,
  onClick,
  className,
  isDownloading = false,
}: EditableItemProps) {
  const handleClick = () => {
    if (isEditMode && !isDownloading && onClick) {
      onClick();
    }
  };

  return (
    <div
      className={cn(
        "relative transition-all duration-200",
        // Show border and hover effects only in edit mode and not downloading
        isEditMode &&
          !isDownloading && [
            "border-2 border-dashed border-blue-400 rounded-md",
            "hover:border-blue-600 hover:bg-blue-50/20",
            "cursor-pointer",
            "group",
          ],
        className,
      )}
      onClick={handleClick}
      data-editable-item="true"
    >
      {children}

      {/* Edit indicator - only visible in edit mode and not downloading */}
      {isEditMode && !isDownloading && (
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <svg
            className="w-2.5 h-2.5 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
