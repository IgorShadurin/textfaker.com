# Analytics Tracking Implementation

This document outlines all the Google Analytics tracking events that have been implemented in the TextFaker application.

## Tracking Events Summary

### 1. Download Tracking
**Event:** `download_image`
**Location:** `src/components/text-message-generator.tsx` - `handleDownload()`
**Triggered:** When user successfully downloads a fake text message image
**Data Tracked:**
- `file_name`: Name of the downloaded file (with timestamp)
- `user_agent`: Browser/device information
- `event_category`: "engagement"
- `event_label`: "text_message_image"

### 2. Message Management
**Event:** `add_message`
**Location:** `src/components/text-message-generator.tsx` - `handleSaveNewMessage()`
**Triggered:** When user adds a new message via the modal
**Data Tracked:**
- `feature_name`: "add_message"
- `action_taken`: "sent" or "received" (message type)
- `event_category`: "interaction"

**Event:** `add_message_settings`
**Location:** `src/components/text-message-settings.tsx` - `addMessage()`
**Triggered:** When user adds a new message via the settings panel
**Data Tracked:**
- `feature_name`: "add_message_settings"
- `action_taken`: "sent" or "received" (message type)
- `event_category`: "interaction"

**Event:** `delete_message`
**Location:** `src/components/text-message-settings.tsx` - `removeMessage()`
**Triggered:** When user deletes a message
**Data Tracked:**
- `feature_name`: "delete_message"
- `action_taken`: "user_action"
- `event_category`: "interaction"

### 3. Field Editing
**Event:** `edit_field`
**Location:** `src/components/text-message-generator.tsx` - `handleSaveEdit()`
**Triggered:** When user edits any field (recipient name, device time, carrier, message text, etc.)
**Data Tracked:**
- `feature_name`: "edit_field"
- `action_taken`: Field type ("recipientName", "deviceTime", "carrier", "messageText", "messageTimestamp")
- `event_category`: "interaction"

### 4. Avatar Management
**Event:** `upload_avatar`
**Location:** `src/components/text-message-settings.tsx` - `handleAvatarUpload()`
**Triggered:** When user uploads an avatar image
**Data Tracked:**
- `feature_name`: "upload_avatar"
- `action_taken`: "user_action"
- `event_category`: "interaction"

**Event:** `remove_avatar`
**Location:** `src/components/text-message-settings.tsx` - `removeAvatar()`
**Triggered:** When user removes the current avatar
**Data Tracked:**
- `feature_name`: "remove_avatar"
- `action_taken`: "user_action"
- `event_category`: "interaction"

### 5. Settings Management
**Event:** `reset_settings`
**Location:** `src/components/text-message-generator.tsx` - `resetToDefaults()`
**Triggered:** When user resets all settings to default values
**Data Tracked:**
- `feature_name`: "reset_settings"
- `action_taken`: "all"
- `event_category`: "interaction"

## Analytics Utilities

The following utility functions are available in `src/lib/analytics.ts`:

- `trackDownload(filename, userAgent)` - Track image downloads
- `trackFeatureUsage(feature, action)` - Track feature interactions
- `trackEvent(eventName, parameters)` - Generic event tracking
- `trackPageView(pageTitle, pagePath)` - Manual page view tracking

## Google Analytics Configuration

**Tracking ID:** `G-0C0D4M6Z74`
**Implementation:** Next.js Script component with `strategy="afterInteractive"`
**Location:** `src/app/layout.tsx`

## Testing

To verify tracking events are working:

1. Open browser developer tools
2. Navigate to Network tab
3. Filter by "google-analytics" or "gtag"
4. Perform tracked actions (download, add message, edit fields, etc.)
5. Verify that POST requests are sent to Google Analytics endpoints

You can also use Google Analytics Real-time reports or Google Tag Assistant to verify events are being received.
