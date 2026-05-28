# Bugfix Requirements Document

## Introduction

Remove the Reaction System and context menu items that appear when hovering over or right-clicking on messages in the chat interface. This includes removing all reaction-related functionality (hover emoji icon, reaction picker, reaction popup, and displayed reactions) as well as both context menu implementations (right-click context menu and dropdown menu).

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN hovering over a message THEN the system displays a hover emoji icon (SmilePlus) that allows users to add reactions

1.2 WHEN clicking the hover emoji icon OR the dropdown three-dot menu icon THEN the system opens a reaction picker popup with quick emojis and a full emoji picker

1.3 WHEN clicking on a displayed reaction bubble below a message THEN the system opens a reaction popup showing who reacted with that emoji

1.4 WHEN right-clicking on a message THEN the system displays a context menu with options including Reply, Forward, React, Edit, Info, Delete for me, and Delete for everyone

1.5 WHEN clicking the dropdown three-dot menu icon beside the timestamp THEN the system displays a dropdown menu with the same options as the context menu

### Expected Behavior (Correct)

2.1 WHEN hovering over a message THEN the system SHALL NOT display any hover emoji icon or reaction-related UI elements

2.2 WHEN clicking anywhere on a message THEN the system SHALL NOT open any reaction picker or popup

2.3 WHEN right-clicking on a message THEN the system SHALL NOT display any context menu

2.4 WHEN clicking the dropdown menu icon beside the timestamp THEN the system SHALL NOT display any dropdown menu

2.5 WHEN messages are displayed THEN the system SHALL NOT show reaction bubbles below messages showing who reacted with which emoji

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a message is received THEN the system SHALL CONTINUE TO display the message content, timestamp, and delivery status normally

3.2 WHEN a message is forwarded THEN the system SHALL CONTINUE TO show the "Forwarded" badge

3.3 WHEN a message is edited THEN the system SHALL CONTINUE TO show the "(edited)" indicator

3.4 WHEN a message is deleted for everyone THEN the system SHALL CONTINUE TO show the "This message was deleted" message

3.5 WHEN replying to a message THEN the system SHALL CONTINUE TO show the reply preview above the message content

3.6 WHEN a message contains media THEN the system SHALL CONTINUE TO display the media (image, video, audio, file)

3.7 WHEN selecting messages in selection mode THEN the system SHALL CONTINUE TO show the selection checkbox and handle message selection

3.8 WHEN swiping a message THEN the system SHALL CONTINUE TO show the swipe reply indicator and allow replying via swipe

3.9 WHEN displaying message bubbles THEN the system SHALL CONTINUE TO apply proper styling (brand color for own messages, surface color for others) and rounded corners based on group position