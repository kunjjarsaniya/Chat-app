import AudioCallScreen from './AudioCallScreen.jsx'
import VideoCallScreen from './VideoCallScreen.jsx'
import IncomingCallModal from './IncomingCallModal.jsx'

const CallScreens = () => (
  <>
    <IncomingCallModal />
    <AudioCallScreen />
    <VideoCallScreen />
  </>
)

export default CallScreens
