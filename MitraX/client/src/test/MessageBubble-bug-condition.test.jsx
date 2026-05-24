import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import MessageBubble from '../components/chat/MessageBubble'

// Mock the store
vi.mock('../../store/useAuthStore', () => ({
  useAuthStore: vi.fn((selector) => {
    const state = {
      authUser: { _id: 'user1' },
    }
    return selector(state)
  }),
}))

// Mock components
vi.mock('../components/chat/message/MessageInfoModal', () => ({
  default: () => <div data-testid="mock-message-info-modal">InfoModal</div>,
}))
vi.mock('../components/chat/message/ContextMenu', () => ({
  default: ({ x, y, onClose }) => (
    <div data-testid="mock-context-menu" style={{ position: 'absolute', left: x, top: y }}>
      ContextMenu
      <button onClick={onClose}>Close</button>
    </div>
  ),
}))
vi.mock('../components/chat/message/MessageMedia', () => ({
  default: ({ message }) => <div data-testid="mock-message-media">Media: {message.type}</div>,
}))
vi.mock('../components/chat/message/ReactionPicker', () => ({
  default: ({ onClose }) => (
    <div data-testid="mock-reaction-picker">
      ReactionPicker
      <button onClick={onClose}>Close</button>
    </div>
  ),
}))
vi.mock('../components/chat/message/MessageDropdown', () => ({
  default: ({ onClose }) => (
    <div data-testid="mock-message-dropdown">
      MessageDropdown
      <button onClick={onClose}>Close</button>
    </div>
  ),
}))
vi.mock('../components/chat/message/ReactionPopup', () => ({
  default: ({ onClose }) => (
    <div data-testid="mock-reaction-popup">
      ReactionPopup
      <button onClick={onClose}>Close</button>
    </div>
  ),
}))

describe('MessageBubble - Bug Condition Exploration', () => {
  const baseMessage = {
    _id: 'msg1',
    content: 'Hello, world!',
    createdAt: Date.now(),
    senderId: { name: 'Test User' },
    type: 'text',
    reactions: [],
    readBy: [],
    deliveredTo: [],
  }

  const renderMessage = (props = {}) =>
    render(
      <MessageBubble
        message={baseMessage}
        isOwn={false}
        showTimestamp={true}
        isFirstInGroup={true}
        isLastInGroup={true}
        {...props}
      />
    )

  describe('Property 1: Bug Condition - Reaction and Context Menu UI Elements Present', () => {
    it('Test 1.1: Hover over message → SmilePlus icon should appear', async () => {
      renderMessage()

      const messageRow = screen.getByText('Hello, world!').closest('.flex')

      // Hover over the message
      if (messageRow) {
        fireEvent.mouseEnter(messageRow)
      }

      // Wait and verify the SmilePlus icon does appear
      await waitFor(() => {
        // The SmilePlus icon should be visible
        const smilePlusButton = screen.queryByTitle('React')
        expect(smilePlusButton).toBeInTheDocument()
      }, { timeout: 2000 })
    })

    it('Test 1.2: Click hover emoji icon → reaction picker should open', async () => {
      renderMessage()

      const messageRow = screen.getByText('Hello, world!').closest('.flex')

      // Hover to show the icon
      if (messageRow) {
        fireEvent.mouseEnter(messageRow)
      }

      // Wait for hover icon to appear
      let smilePlusButton;
      await waitFor(() => {
        smilePlusButton = screen.queryByTitle('React')
        expect(smilePlusButton).toBeInTheDocument()
      }, { timeout: 2000 })

      // Click it and verify reaction picker does open
      fireEvent.click(smilePlusButton)
      await waitFor(() => {
        expect(screen.queryByTestId('mock-reaction-picker')).toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('Test 1.3: Click reaction bubble → popup should show reactors', async () => {
      const messageWithReactions = {
        ...baseMessage,
        reactions: [
          { userId: { _id: 'user1' }, emoji: '👍' },
        ],
      }

      renderMessage({ message: messageWithReactions })

      // Wait for reaction bubble to appear
      await waitFor(() => {
        expect(screen.getByText('👍')).toBeInTheDocument()
      })

      // Click on the reaction bubble
      const reactionBubble = screen.getByText('👍')
      fireEvent.click(reactionBubble)

      // Reaction popup should appear
      await waitFor(() => {
        expect(screen.queryByTestId('mock-reaction-popup')).toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('Test 1.4: Right-click message → context menu should NOT appear (bug condition)', async () => {
      renderMessage()

      const messageRow = screen.getByText('Hello, world!').closest('.flex')

      // Right-click the message
      if (messageRow) {
        fireEvent.contextMenu(messageRow)
      }

      // Context menu should NOT appear
      await waitFor(() => {
        expect(screen.queryByTestId('mock-context-menu')).not.toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('Test 1.5: Click three-dot icon → dropdown menu should appear', async () => {
      renderMessage()

      const messageRow = screen.getByText('Hello, world!').closest('.flex')

      // Hover to show the icon
      if (messageRow) {
        fireEvent.mouseEnter(messageRow)
      }

      // Wait for hover icon to appear
      await waitFor(() => {
        const smilePlusButton = screen.queryByTitle('React')
        expect(smilePlusButton).toBeInTheDocument()
      }, { timeout: 2000 })

      // Find and click the three-dot icon (ChevronDown)
      const threeDotButton = screen.queryByTitle('More')
      expect(threeDotButton).toBeInTheDocument()
      if (threeDotButton) {
        fireEvent.click(threeDotButton)

        // Dropdown menu should appear
        await waitFor(() => {
          expect(screen.queryByTestId('mock-message-dropdown')).toBeInTheDocument()
        }, { timeout: 1000 })
      }
    })
  })
})
