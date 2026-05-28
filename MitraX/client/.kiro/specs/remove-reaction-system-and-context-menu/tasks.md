# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Reaction and Context Menu UI Elements Present
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Confirm the current implementation has all reaction and context menu UI elements before implementing the fix
  - **Exploratory Test Plan**:
    - Test 1.1: Hover over message → verify SmilePlus icon appears (will pass on current code)
    - Test 1.2: Click hover emoji icon → verify reaction picker opens (will pass on current code)
    - Test 1.3: Click reaction bubble → verify popup shows reactors (will pass on current code)
    - Test 1.4: Right-click message → verify context menu appears (will pass on current code)
    - Test 1.5: Click three-dot icon → verify dropdown menu appears (will pass on current code)
  - **Expected Counterexamples**: After fix, none of these UI elements should appear
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Message Display Behaviors
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for all preserved features
  - Write property-based tests capturing observed behavior patterns
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - **Preservation Test Plan**:
    - Test 2.1: Text message displays content, timestamp, delivery status correctly
    - Test 2.2: Forwarded badge appears on forwarded messages
    - Test 2.3: "(edited)" indicator appears on edited messages
    - Test 2.4: "This message was deleted" appears for deleted messages
    - Test 2.5: Reply preview shows above message content
    - Test 2.6: Media (image, video, audio, file) displays correctly
    - Test 2.7: Selection checkbox appears in selection mode
    - Test 2.8: Swipe reply indicator appears
    - Test 2.9: Bubble styling (colors, rounded corners) applies correctly
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 3. Remove Reaction System and Context Menu Components

  - [ ] 3.1 Delete MessageDropdown.jsx file
    - Delete: `/Users/kunjjarsaniya/Dev/05_Deployed/Chat-app/MitraX/client/src/components/chat/message/MessageDropdown.jsx`
    - _Bug_Condition: isBugCondition(message) where message has dropdown menu UI_
    - _Expected_Behavior: No dropdown menu appears when clicking three-dot icon beside timestamp_
    - _Preservation: All other message display behaviors remain unchanged_
    - _Requirements: 1.5, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ] 3.2 Delete ContextMenu.jsx file
    - Delete: `/Users/kunjjarsaniya/Dev/05_Deployed/Chat-app/MitraX/client/src/components/chat/message/ContextMenu.jsx`
    - _Bug_Condition: isBugCondition(message) where message has context menu UI_
    - _Expected_Behavior: No context menu appears on right-click or long-press_
    - _Preservation: All other message display behaviors remain unchanged_
    - _Requirements: 1.4, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ] 3.3 Delete ReactionPicker.jsx file
    - Delete: `/Users/kunjjarsaniya/Dev/05_Deployed/Chat-app/MitraX/client/src/components/chat/message/ReactionPicker.jsx`
    - _Bug_Condition: isBugCondition(message) where message has reaction picker UI_
    - _Expected_Behavior: No reaction picker opens when clicking any reaction-related UI_
    - _Preservation: All other message display behaviors remain unchanged_
    - _Requirements: 1.2, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ] 3.4 Delete ReactionPopup.jsx file
    - Delete: `/Users/kunjjarsaniya/Dev/05_Deployed/Chat-app/MitraX/client/src/components/chat/message/ReactionPopup.jsx`
    - _Bug_Condition: isBugCondition(message) where message has reaction popup UI_
    - _Expected_Behavior: No reaction popup appears when clicking reaction bubbles_
    - _Preservation: All other message display behaviors remain unchanged_
    - _Requirements: 1.3, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ] 3.5 Update MessageBubble.jsx to remove reaction and context menu functionality
    - File: `/Users/kunjjarsaniya/Dev/05_Deployed/Chat-app/MitraX/client/src/components/chat/MessageBubble.jsx`
    
    **Specific Changes Required**:
    
    1. **Remove imports**:
       - Remove `SmilePlus` from lucide-react imports
       - Remove `ContextMenu` import
       - Remove `ReactionPicker` import
       - Remove `MessageDropdown` import
       - Remove `ReactionPopup` import
    
    2. **Remove state variables**:
       - Remove `showReactionPicker` state
       - Remove `reactionPickerTrigger` state
       - Remove `showDropdown` state
       - Remove `dropdownTrigger` state
       - Remove `showReactionPopup` state
       - Remove `reactionPopupData` state
       - Remove `showInfoModal` state
       - Remove `contextMenu` state
    
    3. **Remove hover state**:
       - Remove `hoverIconsVisible` state and related logic
       - Remove `onMouseEnter` and `onMouseLeave` handlers (or modify to not set hoverIconsVisible)
       - Remove `hideTimer` ref
    
    4. **Remove touch handlers**:
       - Remove `onTouchStart` handler (long-press context menu)
       - Remove `onTouchEnd` handler
       - Remove `onTouchMove` handler
       - Remove `longPressTimer` ref
       - Remove `LONG_PRESS_MS` constant
    
    5. **Remove context menu handler**:
       - Remove `onContextMenu` handler
    
    6. **Remove hover emoji icon rendering**:
       - Remove entire `hoverEmojiIcon` variable and its conditional rendering
       - Remove `hoverIconsVisible` condition from message row onMouseEnter/onMouseLeave
    
    7. **Remove dropdown menu button**:
       - Remove the three-dot icon button beside timestamp
       - Remove `hoverIconsVisible` condition from this button
    
    8. **Remove reaction bubble rendering**:
       - Remove entire reaction bubble section below the bubble
       - Remove `groupedReactions` calculation
       - Remove `hasReactions` variable
    
    9. **Remove popup rendering**:
       - Remove `ReactionPicker` component rendering
       - Remove `MessageDropdown` component rendering
       - Remove `ReactionPopup` component rendering
       - Remove `ContextMenu` component rendering
    
    10. **Remove unused helper functions**:
        - Remove `closeAllPopups` function
        - Remove `hasUserReactedWith` function
        - Remove `userReaction` calculation
    
    _Bug_Condition: isBugCondition(message) where message has any reaction or context menu UI_
    _Expected_Behavior: No reaction or context menu UI elements appear on any message_
    _Preservation: Message content, timestamp, delivery status, forwarded badge, edited indicator, deleted message display, reply preview, media display, selection mode, swipe functionality, and bubble styling remain unchanged_
    _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ] 3.6 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - No Reaction or Context Menu UI Elements
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ] 3.7 Verify preservation tests still pass
    - **Property 2: Preservation** - Message Display Behaviors
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
