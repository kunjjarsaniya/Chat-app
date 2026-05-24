import ConversationsSidebar from '../components/chat/ConversationsSidebar';
import WelcomePlaceholder from '../components/chat/WelcomePlaceholder';

const Home = () => {
  return (
    <div className="flex h-full w-full overflow-hidden bg-background-primary">
      {/* Sidebar - takes full width on mobile, and standard width on desktop */}
      <ConversationsSidebar />

      {/* Welcome screen on desktop, hidden on mobile */}
      <div className="hidden md:block flex-1 h-full">
        <WelcomePlaceholder />
      </div>
    </div>
  );
};

export default Home;
