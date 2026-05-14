// ============================================================
// constants/events.js — Socket.io event name constants
// Single source of truth for all socket events (backend + frontend mirror)
// ============================================================

module.exports = {
    // --- Message events ---
    NEW_MESSAGE:        'message:new',
    MESSAGE_EDITED:     'message:edited',
    MESSAGE_DELETED:    'message:deleted',
    MESSAGE_SEEN:       'message:seen',
    MESSAGE_DELIVERED:  'message:delivered',
    MESSAGE_REACTION:   'message:reaction',

    // --- Typing events ---
    TYPING_START:       'typing:start',
    TYPING_STOP:        'typing:stop',

    // --- Conversation events ---
    JOIN_CONVERSATION:  'conversation:join',
    LEAVE_CONVERSATION: 'conversation:leave',
    CONVERSATION_UPDATE:'conversation:update',

    // --- Presence events ---
    USER_ONLINE:        'user:online',
    USER_OFFLINE:       'user:offline',
    GET_ONLINE_USERS:   'user:onlineList',

    // --- Follow events ---
    FOLLOW_REQUEST:     'follow:request',
    FOLLOW_ACCEPTED:    'follow:accepted',
    FOLLOW_DECLINED:    'follow:declined',

    // --- Call events ---
    CALL_OFFER:         'call:offer',
    CALL_ANSWER:        'call:answer',
    CALL_ICE:           'call:ice',
    CALL_END:           'call:end',
    CALL_DECLINE:       'call:decline',
    CALL_ERROR:         'call:error',

    // --- Notification events ---
    NOTIFICATION_NEW:   'notification:new',
};
