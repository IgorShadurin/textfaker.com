"use client";

import { cn } from "@/lib/utils";
import {
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useState,
} from "react";

type ToolUploadDropZoneProps = {
  accept: string;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  multiple?: boolean;
  onFiles: (files: FileList | null) => void;
};

const ignoredClickSelector = [
  "a",
  "button",
  "input",
  "label",
  "select",
  "summary",
  "textarea",
  "[contenteditable='true']",
  "[data-upload-no-click]",
  "[role='button']",
].join(",");

export function ToolUploadDropZone({
  accept,
  ariaLabel,
  children,
  className,
  disabled = false,
  inputRef,
  multiple = false,
  onFiles,
}: ToolUploadDropZoneProps) {
  const [dragActive, setDragActive] = useState(false);

  const openFilePicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (shouldIgnoreUploadClick(event.target, event.currentTarget)) return;
    openFilePicker();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (shouldIgnoreUploadClick(event.target, event.currentTarget)) return;

    event.preventDefault();
    openFilePicker();
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragActive(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    const nextTarget = event.relatedTarget;
    if (
      nextTarget instanceof Node &&
      event.currentTarget.contains(nextTarget)
    ) {
      return;
    }

    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);

    if (!disabled) onFiles(event.dataTransfer.files);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      className={cn(
        "relative flex min-h-80 cursor-pointer flex-col items-center justify-center self-start rounded-lg border border-dashed bg-muted/30 p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        dragActive
          ? "border-foreground bg-muted/60"
          : "border-border hover:border-foreground/50 hover:bg-muted/40",
        disabled && "cursor-not-allowed opacity-60",
        className
      )}
      onClick={handleClick}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onKeyDown={handleKeyDown}
    >
      <input
        ref={inputRef}
        type="file"
        name="tool-upload-file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        multiple={multiple}
        onChange={(event) => onFiles(event.target.files)}
      />
      {children}
    </div>
  );
}

function shouldIgnoreUploadClick(target: EventTarget, root: Element) {
  if (!(target instanceof Element)) return false;

  const ignoredElement = target.closest(ignoredClickSelector);
  return (
    ignoredElement instanceof Element &&
    ignoredElement !== root &&
    root.contains(ignoredElement)
  );
}
