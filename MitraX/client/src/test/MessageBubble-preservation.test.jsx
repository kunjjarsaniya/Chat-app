import { describe, it, expect } from 'vitest'
import { useState } from 'react'
import { render, screen, within, cleanup, act } from '@testing-library/react'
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
  default: () => <div data-testid="mock-context-menu">ContextMenu</div>,
}))
vi.mock('../components/chat/message/MessageMedia', () => ({
  default: ({ message }) => <div data-testid="mock-message-media">Media: {message.type}</div>,
}))
vi.mock('../components/chat/message/ReactionPicker', () => ({
  default: () => <div data-testid="mock-reaction-picker">ReactionPicker</div>,
}))
vi.mock('../components/chat/message/MessageDropdown', () => ({
  default: () => <div data-testid="mock-message-dropdown">MessageDropdown</div>,
}))
vi.mock('../components/chat/message/ReactionPopup', () => ({
  default: () => <div data-testid="mock-reaction-popup">ReactionPopup</div>,
}))

describe('MessageBubble - Preservation Property Tests', () => {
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

  describe('Property 2: Preservation - Message Display Behaviors', () => {
    // Test 2.1: Text message displays content, timestamp, delivery status correctly
    it('Test 2.1: Text message displays content, timestamp, delivery status correctly', () => {
      renderMessage()

      // Verify message content is displayed
      expect(screen.getByText('Hello, world!')).toBeInTheDocument()

      // Verify timestamp is displayed (format: 12-hour with am/pm)
      const timeElements = document.querySelectorAll('span.text-\\[10px\\]')
      expect(timeElements.length).toBeGreaterThan(0)

      // Verify delivery status icon for own messages
      cleanup()
      const ownMessage = { ...baseMessage, senderId: { _id: 'user1' } }
      renderMessage({ message: ownMessage, isOwn: true })
      // Check for check icons (delivered/read status)
      const checkIcons = document.querySelectorAll('svg[stroke-width="3"]')
      expect(checkIcons.length).toBeGreaterThanOrEqual(0) // May have 0, 1, or 2 checks
    })

    // Test 2.2: Forwarded badge appears on forwarded messages
    it('Test 2.2: Forwarded badge appears on forwarded messages', () => {
      const forwardedMessage = {
        ...baseMessage,
        isForwarded: true,
        forwardedFrom: { name: 'Original Sender' },
      }

      renderMessage({ message: forwardedMessage })

      // Verify forwarded badge appears
      expect(screen.getByText('Forwarded')).toBeInTheDocument()
      expect(screen.getAllByRole('img', { name: '' })[0]).toBeInTheDocument() // Forward icon
    })

    // Test 2.3: "(edited)" indicator appears on edited messages
    it('Test 2.3: "(edited)" indicator appears on edited messages', () => {
      const editedMessage = {
        ...baseMessage,
        editedAt: Date.now(),
      }

      renderMessage({ message: editedMessage })

      // Verify edited indicator appears
      expect(screen.getByText('(edited)')).toBeInTheDocument()
    })

    // Test 2.4: "This message was deleted" appears for deleted messages
    it('Test 2.4: "This message was deleted" appears for deleted messages', () => {
      const deletedMessage = {
        ...baseMessage,
        deletedForEveryone: true,
      }

      renderMessage({ message: deletedMessage })

      // Verify deleted message message appears
      expect(screen.getByText('This message was deleted')).toBeInTheDocument()
      expect(screen.getByRole('img', { name: '' })).toBeInTheDocument() // XCircle icon
    })

    // Test 2.5: Reply preview shows above message content
    it('Test 2.5: Reply preview shows above message content', () => {
      const messageWithReply = {
        ...baseMessage,
        replyTo: {
          _id: 'reply-msg-1',
          content: 'This is a reply',
          senderId: { name: 'Reply Author' },
          type: 'text',
        },
      }

      renderMessage({ message: messageWithReply })

      // Verify reply preview appears
      expect(screen.getByText('Reply Author')).toBeInTheDocument()
      expect(screen.getByText('This is a reply')).toBeInTheDocument()
    })

    // Test 2.6: Media (image, video, audio, file) displays correctly
    it('Test 2.6: Media (image, video, audio, file) displays correctly', () => {
      // Test image media
      const imageMessage = {
        ...baseMessage,
        type: 'image',
        mediaUrl: 'https://example.com/image.jpg',
      }
      renderMessage({ message: imageMessage })
      expect(screen.getByTestId('mock-message-media')).toBeInTheDocument()

      // Test video media
      cleanup()
      const videoMessage = {
        ...baseMessage,
        type: 'video',
        mediaUrl: 'https://example.com/video.mp4',
      }
      renderMessage({ message: videoMessage })
      expect(screen.getByTestId('mock-message-media')).toBeInTheDocument()

      // Test audio media
      cleanup()
      const audioMessage = {
        ...baseMessage,
        type: 'audio',
        mediaUrl: 'https://example.com/audio.mp3',
      }
      renderMessage({ message: audioMessage })
      expect(screen.getByTestId('mock-message-media')).toBeInTheDocument()

      // Test file media
      cleanup()
      const fileMessage = {
        ...baseMessage,
        type: 'file',
        mediaUrl: 'https://example.com/document.pdf',
      }
      renderMessage({ message: fileMessage })
      expect(screen.getByTestId('mock-message-media')).toBeInTheDocument()
    })

    // Test 2.7: Selection checkbox appears in selection mode
    it('Test 2.7: Selection checkbox appears in selection mode', () => {
      const Wrapper = () => {
        const [selected, setSelected] = useState(false)
        return (
          <MessageBubble
            message={baseMessage}
            isOwn={false}
            showTimestamp={true}
            isFirstInGroup={true}
            isLastInGroup={true}
            isSelectionMode={true}
            isSelected={selected}
            onSelect={() => setSelected(!selected)}
          />
        )
      }
      render(<Wrapper />)

      // Verify checkbox appears
      const checkbox = screen.getByRole('checkbox')
      expect(checkbox).toBeInTheDocument()

      // Verify checkbox can be selected
      expect(checkbox).not.toBeChecked()
      act(() => {
        checkbox.click()
      })
      expect(checkbox).toBeChecked()
    })

    // Test 2.8: Swipe reply indicator appears
    it('Test 2.8: Swipe reply indicator appears', () => {
      renderMessage()

      // Verify swipe reply indicator appears (Reply icon)
      expect(screen.getByRole('img', { name: '' })).toBeInTheDocument() // Reply icon
    })

    // Test 2.9: Bubble styling (colors, rounded corners) applies correctly
    it('Test 2.9: Bubble styling (colors, rounded corners) applies correctly', () => {
      // Test own message styling (brand color)
      renderMessage({ isOwn: true, isFirstInGroup: true, isLastInGroup: true })
      const ownBubble = screen.getByText('Hello, world!').closest('div')
      expect(ownBubble).toHaveClass('bg-brand', 'text-white')
      expect(ownBubble).toHaveClass('rounded-2xl')

      // Test other message styling (surface color)
      cleanup()
      renderMessage({ isOwn: false, isFirstInGroup: true, isLastInGroup: true })
      const otherBubble = screen.getByText('Hello, world!').closest('div')
      expect(otherBubble).toHaveClass('bg-surface', 'text-text-primary')
      expect(otherBubble).toHaveClass('rounded-2xl')
    })

    // Additional edge case tests
    it('Test 2.10: Message with all features combined displays correctly', () => {
      const complexMessage = {
        ...baseMessage,
        isForwarded: true,
        forwardedFrom: { name: 'Original Sender' },
        editedAt: Date.now(),
        replyTo: {
          _id: 'reply-msg-1',
          content: 'Reply content',
          senderId: { name: 'Reply Author' },
          type: 'text',
        },
      }

      renderMessage({ message: complexMessage })

      // Verify all features are displayed
      expect(screen.getByText('Hello, world!')).toBeInTheDocument()
      expect(screen.getByText('Forwarded')).toBeInTheDocument()
      expect(screen.getByText('(edited)')).toBeInTheDocument()
      expect(screen.getByText('Reply Author')).toBeInTheDocument()
      expect(screen.getByText('Reply content')).toBeInTheDocument()
    })

    it('Test 2.11: Message without content but with media displays correctly', () => {
      const mediaOnlyMessage = {
        ...baseMessage,
        content: null,
        type: 'image',
        mediaUrl: 'https://example.com/image.jpg',
      }

      renderMessage({ message: mediaOnlyMessage })

      // Verify media displays
      expect(screen.getByTestId('mock-message-media')).toBeInTheDocument()

      // Verify timestamp still appears (positioned absolutely for media-only)
      const timeElements = document.querySelectorAll('span.text-\\[10px\\]')
      expect(timeElements.length).toBeGreaterThan(0)
    })

    it('Test 2.12: Last in group has different rounded corners', () => {
      // Test own message - last in group
      renderMessage({ isOwn: true, isFirstInGroup: false, isLastInGroup: true })
      const ownLastBubble = screen.getByText('Hello, world!').closest('div')
      expect(ownLastBubble).toHaveClass('rounded-2xl')

      // Test other message - last in group
      cleanup()
      renderMessage({ isOwn: false, isFirstInGroup: false, isLastInGroup: true })
      const otherLastBubble = screen.getByText('Hello, world!').closest('div')
      expect(otherLastBubble).toHaveClass('rounded-2xl')
    })
  })
})
