const TypingIndicator = ({ name }) => (
  <div className="flex items-end gap-2 justify-start message-pop">
    <div className="max-w-[76%] 3xl:max-w-[70%] 4xl:max-w-[65%]">
      <div className="flex justify-start">
        <div className="chat-bubble chat-bubble--received flex items-center gap-1.5 px-4 py-3.5">
          <span className="typing-dot" style={{ animationDelay: '0ms' }} />
          <span className="typing-dot" style={{ animationDelay: '150ms' }} />
          <span className="typing-dot" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
      {name && (
        <p className="mt-1 text-left text-[10px] text-[rgb(var(--text-muted))]">
          {name} is typing...
        </p>
      )}
    </div>
  </div>
)

export default TypingIndicator
